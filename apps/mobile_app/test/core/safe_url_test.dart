import 'package:flutter_test/flutter_test.dart';
import 'package:lebontemperament/core/utils/safe_url.dart';

/// Links that come from the data open only as web pages, e-mails or calls.
void main() {
  group('safeUri', () {
    test('web pages, e-mail addresses and phone numbers pass', () {
      expect(
        safeUri('https://www.example.com/billets?id=1').toString(),
        'https://www.example.com/billets?id=1',
      );
      expect(safeUri('http://example.com'), isNotNull);
      expect(safeUri('  https://example.com/a  ')?.path, '/a');
      expect(safeUri('HTTPS://example.com'), isNotNull);
      expect(safeUri('mailto:member@example.com'), isNotNull);
      expect(safeUri('tel:+33100000000'), isNotNull);
    });

    test('anything else is refused', () {
      for (final url in [
        null,
        '',
        '   ',
        'www.example.com',
        '/documents/file.pdf',
        'sms:+33100000000',
        'market://details?id=com.example',
        'intent://example#Intent;end',
        'file:///data/user/0/file',
        'javascript:void(0)',
        'data:text/html,hello',
        'com.example.app://open',
        'https://',
        'https:///path-without-host',
        'not a link',
      ]) {
        expect(safeUri(url), isNull, reason: '$url');
      }
    });

    test('the allowed kinds can be narrowed', () {
      expect(safeUri('mailto:member@example.com', schemes: {'https'}), isNull);
    });
  });

  group('safeDownloadUri', () {
    test('https only in a release build', () {
      expect(
        safeDownloadUri('https://example.com/a.pdf', release: true),
        isNotNull,
      );
      expect(
        safeDownloadUri('http://example.com/a.pdf', release: true),
        isNull,
      );
      expect(
        safeDownloadUri('http://10.0.2.2:3000/a.pdf', release: false),
        isNotNull,
      );
      expect(safeDownloadUri('file:///a.pdf', release: false), isNull);
      expect(safeDownloadUri('mailto:member@example.com'), isNull);
    });
  });

  test('safeLaunchUrl opens nothing for a refused link', () async {
    // No platform call is made: the answer comes before the launcher.
    expect(await safeLaunchUrl('market://details?id=com.example'), isFalse);
    expect(await safeLaunchUrl(null), isFalse);
  });
}
