import 'package:flutter/widgets.dart';
import 'package:logger/logger.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

import 'migrating_secure_store.dart';

final Logger _log = Logger();

/// Where supabase_flutter keeps the member's session: the platform's
/// protected store instead of the plain preferences.
///
/// [persistSessionKey] is the key supabase_flutter used in the preferences
/// (`sb-<project ref>-auth-token`), so the session of an installed app is
/// found and moved at the first start: nobody is signed out by the update.
/// See [MigratingSecureStore] for the rules.
class SecureSessionStorage extends LocalStorage {
  SecureSessionStorage({
    required this.persistSessionKey,
    this.store = const MigratingSecureStore(),
  });

  /// The key supabase_flutter derives from the project URL.
  static String keyFor(String supabaseUrl) =>
      'sb-${Uri.parse(supabaseUrl).host.split('.').first}-auth-token';

  final String persistSessionKey;
  final MigratingSecureStore store;

  // The session as last read or written, so that reads after start-up never
  // depend on the platform store.
  String? _session;

  @override
  Future<void> initialize() async {
    WidgetsFlutterBinding.ensureInitialized();
    try {
      _session = await store.read(persistSessionKey);
    } catch (e) {
      // Start signed out rather than not start at all.
      _log.w('Session storage unreadable (${e.runtimeType})');
      _session = null;
    }
  }

  @override
  Future<bool> hasAccessToken() async => _session != null;

  @override
  Future<String?> accessToken() async => _session;

  @override
  Future<void> persistSession(String persistSessionString) async {
    _session = persistSessionString;
    try {
      await store.write(persistSessionKey, persistSessionString);
    } catch (e) {
      _log.w('Session not saved (${e.runtimeType})');
    }
  }

  @override
  Future<void> removePersistedSession() async {
    _session = null;
    try {
      await store.delete(persistSessionKey);
    } catch (e) {
      _log.w('Session not removed (${e.runtimeType})');
    }
  }
}

/// The one-time code verifier of a Google sign-in in progress, kept the same
/// way as the session.
class SecurePkceStorage extends GotrueAsyncStorage {
  const SecurePkceStorage({this.store = const MigratingSecureStore()});

  final MigratingSecureStore store;

  @override
  Future<String?> getItem({required String key}) => store.read(key);

  @override
  Future<void> setItem({required String key, required String value}) =>
      store.write(key, value);

  @override
  Future<void> removeItem({required String key}) => store.delete(key);
}
