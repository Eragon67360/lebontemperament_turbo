import 'package:supabase_flutter/supabase_flutter.dart' as supabase;
import 'package:flutter_dotenv/flutter_dotenv.dart';
import 'package:logger/logger.dart';

import '../storage/secure_session_storage.dart';

class SupabaseConfig {
  static String get supabaseUrl {
    return dotenv.env['SUPABASE_URL'] ??
        'https://fsklunxplbbtzgurwqmc.supabase.co';
  }

  static String get supabaseAnonKey {
    return dotenv.env['SUPABASE_ANON_KEY'] ?? '';
  }

  static supabase.SupabaseClient get client =>
      supabase.Supabase.instance.client;

  /// How the app's auth client is set up.
  ///
  /// Links that open the app are never read as a sign-in: the only links the
  /// app handles are delivery links (`/l/<code>`), which carry no session.
  /// Google sign-in gets its code back from the system sign-in sheet
  /// (`flutter_web_auth_2`) and exchanges it itself, Apple sign-in uses an
  /// ID token, and password reset happens on the website, so no flow needs
  /// the library to watch incoming links.
  ///
  /// The session (and the code verifier of a Google sign-in in progress) is
  /// kept in the platform's protected store; the session an installed app
  /// left in the preferences is moved there at the first start.
  static supabase.FlutterAuthClientOptions authOptions(String url) =>
      supabase.FlutterAuthClientOptions(
        detectSessionInUri: false,
        localStorage: SecureSessionStorage(
          persistSessionKey: SecureSessionStorage.keyFor(url),
        ),
        pkceAsyncStorage: const SecurePkceStorage(),
      );

  static Future<void> initialize() async {
    try {
      // Load environment variables
      await dotenv.load(fileName: ".env");
    } catch (e) {
      // If .env file doesn't exist or can't be loaded, continue with defaults
      Logger().w('Could not load .env file, using the defaults: $e');
    }

    final url = supabaseUrl;
    final anonKey = supabaseAnonKey;

    if (url.isEmpty || anonKey.isEmpty) {
      throw Exception(
        'Supabase configuration is incomplete. Please check your .env file or provide valid URL and anon key.',
      );
    }

    await supabase.Supabase.initialize(
      url: url,
      anonKey: anonKey,
      authOptions: authOptions(url),
    );
  }

  static bool get isInitialized =>
      supabaseUrl.isNotEmpty && supabaseAnonKey.isNotEmpty;
}
