import 'package:flutter_test/flutter_test.dart';
import 'package:lebontemperament/core/config/supabase_config.dart';

void main() {
  test('links that open the app are not read as a sign-in', () {
    // Delivery links (/l/<code>) are the only links the app handles; the
    // session only ever comes from the sign-in screen.
    expect(SupabaseConfig.authOptions.detectSessionInUri, isFalse);
  });
}
