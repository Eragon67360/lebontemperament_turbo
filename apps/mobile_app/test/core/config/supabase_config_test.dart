import 'package:flutter_test/flutter_test.dart';
import 'package:lebontemperament/core/config/supabase_config.dart';
import 'package:lebontemperament/core/storage/secure_session_storage.dart';

final _options = SupabaseConfig.authOptions('https://abcdefgh.supabase.co');

void main() {
  test('links that open the app are not read as a sign-in', () {
    // Delivery links (/l/<code>) are the only links the app handles; the
    // session only ever comes from the sign-in screen.
    expect(_options.detectSessionInUri, isFalse);
  });

  test('the session is kept in the protected store, under the same key', () {
    final storage = _options.localStorage;
    expect(storage, isA<SecureSessionStorage>());
    // The key supabase_flutter used in the preferences: the session of an
    // installed app is found there and moved.
    expect(
      (storage! as SecureSessionStorage).persistSessionKey,
      'sb-abcdefgh-auth-token',
    );
    expect(_options.pkceAsyncStorage, isA<SecurePkceStorage>());
  });
}
