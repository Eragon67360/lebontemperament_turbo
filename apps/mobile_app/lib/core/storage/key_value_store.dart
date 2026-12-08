import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// The three operations the app needs from a string store, so the secure
/// store and the preferences can be swapped for fakes in tests.
abstract class KeyValueStore {
  const KeyValueStore();

  Future<String?> read(String key);

  Future<void> write(String key, String value);

  Future<void> delete(String key);
}

/// Plain app preferences (`SharedPreferences`).
class PrefsKeyValueStore extends KeyValueStore {
  const PrefsKeyValueStore();

  @override
  Future<String?> read(String key) async =>
      (await SharedPreferences.getInstance()).getString(key);

  @override
  Future<void> write(String key, String value) async {
    await (await SharedPreferences.getInstance()).setString(key, value);
  }

  @override
  Future<void> delete(String key) async {
    await (await SharedPreferences.getInstance()).remove(key);
  }
}

/// The platform's protected store: the Keychain on iOS, a file encrypted
/// with an Android Keystore key on Android.
class SecureKeyValueStore extends KeyValueStore {
  const SecureKeyValueStore();

  // Readable once the phone has been unlocked after a restart (a push can
  // wake the app while it is locked), kept on this device only: not part of
  // backups, not copied to a new phone.
  static const FlutterSecureStorage _storage = FlutterSecureStorage(
    iOptions: IOSOptions(
      accessibility: KeychainAccessibility.first_unlock_this_device,
    ),
  );

  @override
  Future<String?> read(String key) => _storage.read(key: key);

  @override
  Future<void> write(String key, String value) =>
      _storage.write(key: key, value: value);

  @override
  Future<void> delete(String key) => _storage.delete(key: key);
}
