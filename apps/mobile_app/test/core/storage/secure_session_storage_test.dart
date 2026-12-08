import 'package:flutter_test/flutter_test.dart';
import 'package:lebontemperament/core/storage/key_value_store.dart';
import 'package:lebontemperament/core/storage/migrating_secure_store.dart';
import 'package:lebontemperament/core/storage/secure_session_storage.dart';
import 'package:lebontemperament/features/delivery/data/delivery_pass.dart';

import '../../helpers/fake_delivery.dart';

/// An in-memory store that can be told to fail, like a phone whose
/// protected store is unavailable.
class FakeStore extends KeyValueStore {
  FakeStore([Map<String, String>? values]) : values = {...?values};

  final Map<String, String> values;
  bool failReads = false;
  bool failWrites = false;
  bool failDeletes = false;

  /// Writes are accepted but the value is not kept.
  bool dropWrites = false;

  void failAll() => failReads = failWrites = failDeletes = true;

  @override
  Future<String?> read(String key) async {
    if (failReads) throw StateError('read');
    return values[key];
  }

  @override
  Future<void> write(String key, String value) async {
    if (failWrites) throw StateError('write');
    if (!dropWrites) values[key] = value;
  }

  @override
  Future<void> delete(String key) async {
    if (failDeletes) throw StateError('delete');
    values.remove(key);
  }
}

const _key = 'sb-abcdefgh-auth-token';
const _session = '{"refresh_token":"fake-refresh","user":{"id":"u1"}}';
const _newer = '{"refresh_token":"fake-refresh-2","user":{"id":"u1"}}';
final _flag = MigratingSecureStore.checkedFlag(_key);

void main() {
  late FakeStore secure;
  late FakeStore prefs;

  SecureSessionStorage storage() => SecureSessionStorage(
    persistSessionKey: _key,
    store: MigratingSecureStore(secure: secure, legacy: prefs),
  );

  setUp(() {
    secure = FakeStore();
    prefs = FakeStore();
  });

  test('the key is the one supabase_flutter used in the preferences', () {
    expect(SecureSessionStorage.keyFor('https://abcdefgh.supabase.co'), _key);
  });

  group('first start after the update', () {
    test('a signed-in member stays signed in and the session moves', () async {
      prefs.values[_key] = _session;
      final s = storage();
      await s.initialize();

      expect(await s.hasAccessToken(), isTrue);
      expect(await s.accessToken(), _session);
      expect(secure.values[_key], _session);
      expect(prefs.values.containsKey(_key), isFalse);
    });

    test('nobody signed in: stays signed out', () async {
      final s = storage();
      await s.initialize();

      expect(await s.hasAccessToken(), isFalse);
      expect(await s.accessToken(), isNull);
      expect(secure.values, isEmpty);
    });

    test('protected store refuses the copy: the session is kept where it '
        'was, and moved at a later start', () async {
      prefs.values[_key] = _session;
      secure.failAll();
      final s = storage();
      await s.initialize();

      expect(await s.accessToken(), _session);
      expect(prefs.values[_key], _session);

      secure
        ..failReads = false
        ..failWrites = false
        ..failDeletes = false;
      final next = storage();
      await next.initialize();
      expect(await next.accessToken(), _session);
      expect(secure.values[_key], _session);
      expect(prefs.values.containsKey(_key), isFalse);
    });

    test('a copy that does not read back leaves the preference', () async {
      prefs.values[_key] = _session;
      secure.dropWrites = true;
      final s = storage();
      await s.initialize();

      expect(await s.accessToken(), _session);
      expect(prefs.values[_key], _session);
    });
  });

  group('afterwards', () {
    test('sessions are written to the protected store only', () async {
      final s = storage();
      await s.initialize();
      await s.persistSession(_session);

      expect(secure.values[_key], _session);
      expect(prefs.values.containsKey(_key), isFalse);

      final next = storage();
      await next.initialize();
      expect(await next.accessToken(), _session);
    });

    test('sign-out removes the session everywhere', () async {
      secure.values[_key] = _session;
      prefs.values[_flag] = '1';
      final s = storage();
      await s.initialize();
      expect(await s.hasAccessToken(), isTrue);

      await s.removePersistedSession();
      expect(await s.hasAccessToken(), isFalse);
      expect(secure.values.containsKey(_key), isFalse);
      expect(prefs.values.containsKey(_key), isFalse);
    });

    test('a phone whose protected store fails keeps working from the '
        'preferences', () async {
      secure.failAll();
      final s = storage();
      await s.initialize();
      expect(await s.hasAccessToken(), isFalse);

      // Signing in works and survives a restart.
      await s.persistSession(_session);
      expect(await s.accessToken(), _session);
      expect(prefs.values[_key], _session);

      final next = storage();
      await next.initialize();
      expect(await next.accessToken(), _session);

      // And signing out too.
      await next.removePersistedSession();
      expect(prefs.values.containsKey(_key), isFalse);
      final last = storage();
      await last.initialize();
      expect(await last.hasAccessToken(), isFalse);
    });

    test('a session written to the preferences while the protected store '
        'failed wins over the older protected one', () async {
      secure.values[_key] = _session;
      prefs.values[_flag] = '1';
      final s = storage();
      await s.initialize();

      secure.failWrites = true;
      await s.persistSession(_newer);
      expect(prefs.values[_key], _newer);

      secure.failWrites = false;
      final next = storage();
      await next.initialize();
      expect(await next.accessToken(), _newer);
      expect(secure.values[_key], _newer);
      expect(prefs.values.containsKey(_key), isFalse);
    });

    test('an unreadable protected store starts signed out without removing '
        'anything', () async {
      secure.values[_key] = _session;
      prefs.values[_flag] = '1';
      secure.failReads = true;
      final s = storage();
      await s.initialize();

      expect(await s.hasAccessToken(), isFalse);
      expect(secure.values[_key], _session);
    });
  });

  group('reinstall (the iOS Keychain outlives the app)', () {
    test('a value from a previous installation is dropped', () async {
      secure.values[_key] = _session;
      final s = storage();
      await s.initialize();

      expect(await s.hasAccessToken(), isFalse);
      expect(secure.values.containsKey(_key), isFalse);
      expect(prefs.values[_flag], isNotNull);
    });

    test('only once: the session written after that is kept', () async {
      final s = storage();
      await s.initialize();
      await s.persistSession(_session);

      final next = storage();
      await next.initialize();
      expect(await next.accessToken(), _session);
    });

    test('a first session written before any read is kept', () async {
      final store = MigratingSecureStore(secure: secure, legacy: prefs);
      await store.write(_key, _session);
      expect(await store.read(_key), _session);
    });
  });

  test('the sign-in code verifier follows the same rules', () async {
    final pkce = SecurePkceStorage(
      store: MigratingSecureStore(secure: secure, legacy: prefs),
    );
    const key = '$_key-code-verifier';
    // One left in the preferences by a sign-in started before the update.
    prefs.values[key] = 'verifier-1';
    expect(await pkce.getItem(key: key), 'verifier-1');

    await pkce.setItem(key: key, value: 'verifier-2');
    expect(secure.values[key], 'verifier-2');
    expect(prefs.values.containsKey(key), isFalse);

    await pkce.removeItem(key: key);
    expect(await pkce.getItem(key: key), isNull);
  });

  group('delivery passes', () {
    DeliveryPassStore passes() => DeliveryPassStore(
      store: MigratingSecureStore(secure: secure, legacy: prefs),
    );

    test('are written to the protected store', () async {
      await passes().save(kTestPass);

      expect(secure.values.containsKey(DeliveryPassStore.key), isTrue);
      expect(prefs.values.containsKey(DeliveryPassStore.key), isFalse);
      expect(await passes().all(), [kTestPass]);
    });

    test('the list an earlier version left in the preferences is kept and '
        'moved', () async {
      await DeliveryPassStore(
        store: MigratingSecureStore(
          secure: FakeStore()..failAll(),
          legacy: prefs,
        ),
      ).save(kTestPass);
      expect(prefs.values.containsKey(DeliveryPassStore.key), isTrue);

      expect(await passes().all(), [kTestPass]);
      expect(secure.values.containsKey(DeliveryPassStore.key), isTrue);
      expect(prefs.values.containsKey(DeliveryPassStore.key), isFalse);
    });
  });
}
