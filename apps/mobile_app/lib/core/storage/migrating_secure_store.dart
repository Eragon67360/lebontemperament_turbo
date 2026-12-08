import 'package:logger/logger.dart';

import 'key_value_store.dart';

final Logger _log = Logger();

/// Keeps a value in the protected store, taking over what an earlier version
/// of the app left in the preferences.
///
/// The rule that makes it safe: **a value found in the preferences is always
/// the most recent one**. Whenever the protected store accepts a value, the
/// preference is removed; the preference is only written when the protected
/// store refuses. So:
///
/// - first start after the update: the preference is copied to the protected
///   store, read back, and only then removed (the member stays signed in);
/// - a phone whose protected store fails (it happens on a few Android
///   devices): everything keeps working from the preferences, as before, and
///   the copy is tried again at the next read.
///
/// Nothing here throws for a failing protected store.
class MigratingSecureStore {
  const MigratingSecureStore({
    this.secure = const SecureKeyValueStore(),
    this.legacy = const PrefsKeyValueStore(),
  });

  final KeyValueStore secure;
  final KeyValueStore legacy;

  /// Preference set once a key has been looked at by this version of the app.
  static String checkedFlag(String key) => 'secure_store_checked.$key';

  Future<String?> read(String key) async {
    final old = await _legacyRead(key);
    await _firstUse(key, hasLegacy: old != null);
    if (old != null) {
      await _moveToSecure(key, old);
      return old;
    }
    try {
      return await secure.read(key);
    } catch (e) {
      _log.w('Protected store unreadable (${e.runtimeType})');
      return null;
    }
  }

  Future<void> write(String key, String value) async {
    await _firstUse(key, hasLegacy: true);
    try {
      await secure.write(key, value);
    } catch (e) {
      _log.w('Protected store refused a write (${e.runtimeType})');
      await legacy.write(key, value);
      return;
    }
    if (await _legacyRead(key) != null) await legacy.delete(key);
  }

  Future<void> delete(String key) async {
    await _firstUse(key, hasLegacy: true);
    if (await _legacyRead(key) != null) await legacy.delete(key);
    try {
      await secure.delete(key);
    } catch (e) {
      _log.w('Protected store refused a delete (${e.runtimeType})');
    }
  }

  Future<String?> _legacyRead(String key) async {
    try {
      return await legacy.read(key);
    } catch (_) {
      return null;
    }
  }

  /// The iOS Keychain outlives the app: after a reinstall it would hand back
  /// the value of the previous installation. The first time this
  /// installation looks at [key] with nothing in the preferences, whatever
  /// the protected store holds is from before, and is dropped.
  Future<void> _firstUse(String key, {required bool hasLegacy}) async {
    final flag = checkedFlag(key);
    try {
      if (await legacy.read(flag) != null) return;
      if (!hasLegacy) await secure.delete(key);
      await legacy.write(flag, '1');
    } catch (e) {
      // Not marked: tried again next time.
      _log.w('Protected store first check failed (${e.runtimeType})');
    }
  }

  /// Copy, read back, then remove the preference. Any failure leaves the
  /// preference in place.
  Future<void> _moveToSecure(String key, String value) async {
    try {
      await secure.write(key, value);
      if (await secure.read(key) != value) {
        throw StateError('value not read back');
      }
    } catch (e) {
      _log.w(
        'Protected store unavailable, keeping preferences '
        '(${e.runtimeType})',
      );
      return;
    }
    try {
      await legacy.delete(key);
    } catch (_) {}
  }
}
