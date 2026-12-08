import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:lebontemperament/data/models/concert.dart';
import 'package:lebontemperament/data/models/notification_settings.dart';
import 'package:lebontemperament/data/models/rehearsal.dart';
import 'package:lebontemperament/data/services/notification_service.dart';
import 'package:lebontemperament/features/notifications/presentation/providers/notification_scheduler_provider.dart';
import 'package:lebontemperament/features/notifications/presentation/providers/notification_settings_provider.dart';

class _FakeNotificationService implements NotificationService {
  int cancelled = 0;
  int scheduled = 0;

  @override
  Future<void> cancelPendingNotifications() async => cancelled++;

  @override
  Future<void> scheduleEventNotifications(
    List<Concert> concerts,
    List<Rehearsal> rehearsals,
    NotificationSettings settings,
  ) async => scheduled++;

  @override
  dynamic noSuchMethod(Invocation invocation) => super.noSuchMethod(invocation);
}

/// Rehearsal reminders belong to the member's session: coming back to the
/// app signed out schedules nothing and removes what was scheduled.
void main() {
  testWidgets('signed out: reminders are cancelled, none is scheduled', (
    tester,
  ) async {
    final service = _FakeNotificationService();
    final container = ProviderContainer(
      overrides: [
        remindersAllowedProvider.overrideWithValue(false),
        notificationServiceProvider.overrideWithValue(service),
      ],
    );
    addTearDown(container.dispose);

    await container
        .read(notificationSchedulerProvider.notifier)
        .scheduleNotifications();
    await tester.pump();

    expect(service.cancelled, 1);
    expect(service.scheduled, 0);

    // Let the scheduler's debounce window close.
    await tester.pump(const Duration(seconds: 6));
    expect(service.cancelled, 1);
  });
}
