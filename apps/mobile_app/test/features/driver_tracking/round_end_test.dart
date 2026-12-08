import 'package:flutter_test/flutter_test.dart';
import 'package:lebontemperament/data/models/delivery.dart';
import 'package:lebontemperament/data/models/delivery_recipient.dart';
import 'package:lebontemperament/data/services/delivery_service.dart';
import 'package:lebontemperament/features/auth/data/services/auth_service.dart';
import 'package:lebontemperament/features/driver_tracking/presentation/providers/driver_tracking_provider.dart';

/// A live round of two stops, the first already delivered or not.
class _FakeDeliveryService extends DeliveryService {
  _FakeDeliveryService({required bool firstDelivered})
    : _delivered = {if (firstDelivered) 'stop-1'};

  final Set<String> _delivered;
  bool live = true;
  final stopped = <String>[];

  Delivery get _delivery => Delivery(
    id: 'delivery-test',
    driverId: 'driver-test',
    publicToken: 'token-test',
    isTrackingActive: live,
    expiresAt: DateTime.utc(2099, 1, 1),
  );

  DeliveryRecipient _stop(String id) => DeliveryRecipient(
    id: id,
    deliveryId: 'delivery-test',
    label: 'Famille Test',
    latitude: 47.0,
    longitude: 6.0,
    deliveredAt: _delivered.contains(id) ? DateTime.utc(2099, 1, 1) : null,
  );

  @override
  Future<Delivery?> getOrCreateDelivery() async => _delivery;

  @override
  Future<Delivery?> getDelivery(String deliveryId) async => _delivery;

  @override
  Future<List<DeliveryRecipient>> getRecipients(String deliveryId) async => [
    _stop('stop-1'),
    _stop('stop-2'),
  ];

  @override
  Future<List<String>> getSaleTitles(List<String> recipientIds) async =>
      const [];

  @override
  Future<DeliveryRecipient?> markRecipientDelivered(String recipientId) async {
    _delivered.add(recipientId);
    return _stop(recipientId);
  }

  @override
  Future<void> stopTracking(String deliveryId) async {
    stopped.add(deliveryId);
    live = false;
  }
}

/// The position is shared for the round, not after it.
void main() {
  test('delivering the last stop ends the position sharing', () async {
    final service = _FakeDeliveryService(firstDelivered: true);
    final notifier = DriverTrackingNotifier(service);
    await notifier.loadDelivery();
    expect(notifier.state.isTrackingInterrupted, isTrue);

    await notifier.markRecipientDelivered('stop-2');

    expect(service.stopped, ['delivery-test']);
    expect(notifier.state.isTracking, isFalse);
    expect(notifier.state.isTrackingInterrupted, isFalse);
  });

  test('delivering a stop with others left keeps the round going', () async {
    final service = _FakeDeliveryService(firstDelivered: false);
    final notifier = DriverTrackingNotifier(service);
    await notifier.loadDelivery();

    await notifier.markRecipientDelivered('stop-1');

    expect(service.stopped, isEmpty);
    expect(notifier.state.isTrackingInterrupted, isTrue);
  });

  test(
    'nothing is written at sign-out when this phone shares nothing',
    () async {
      final service = _FakeDeliveryService(firstDelivered: false);
      final notifier = DriverTrackingNotifier(service);
      await notifier.loadDelivery();

      await notifier.stopBeforeSignOut();
      await notifier.stopSharingPosition();

      expect(service.stopped, isEmpty);
      expect(notifier.state.isTrackingInterrupted, isTrue);
    },
  );

  test('work registered for the sign-out runs, and a failure in one does '
      'not stop the others', () async {
    final ran = <String>[];
    final removeFirst = AuthService.addBeforeSignOut(() async {
      ran.add('first');
      throw StateError('offline');
    });
    final removeSecond = AuthService.addBeforeSignOut(
      () async => ran.add('second'),
    );
    addTearDown(removeFirst);
    addTearDown(removeSecond);

    await AuthService.runBeforeSignOut();
    expect(ran, ['first', 'second']);

    removeSecond();
    await AuthService.runBeforeSignOut();
    expect(ran, ['first', 'second', 'first']);
  });
}
