
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

export type ReminderPlan = {
  id: string;
  medicineName: string;
  doseLabel: string;
  times: string[];
};

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function requestPermission(): Promise<boolean> {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('medications', {
      name: 'Medication reminders',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
    });
  }

  const current = await Notifications.getPermissionsAsync();

  if (current.granted) {
    return true;
  }

  const requested = await Notifications.requestPermissionsAsync();
  return requested.granted;
}

export async function getScheduledMedicationReminderPlanIds(): Promise<
  string[]
> {
  const scheduled =
    await Notifications.getAllScheduledNotificationsAsync();

  return [
    ...new Set(
      scheduled
        .map((item) => item.content.data?.medifindPlanId)
        .filter(
          (id): id is string => typeof id === 'string'
        )
    ),
  ];
}

export async function cancelMedicationReminders(
  planId: string
): Promise<void> {
  const scheduled =
    await Notifications.getAllScheduledNotificationsAsync();

  for (const item of scheduled) {
    if (item.content.data?.medifindPlanId === planId) {
      await Notifications.cancelScheduledNotificationAsync(
        item.identifier
      );
    }
  }
}

export async function scheduleMedicationReminders(
  plan: ReminderPlan
): Promise<boolean> {
  const allowed = await requestPermission();

  if (!allowed) {
    return false;
  }

  const schedule = plan.times.map((value) => {
    const match =
      /^([01]\d|2[0-3]):([0-5]\d)$/.exec(
        value.slice(0, 5)
      );

    if (!match) {
      throw new Error(`Invalid reminder time: ${value}`);
    }

    return {
      hour: Number(match[1]),
      minute: Number(match[2]),
      time: value.slice(0, 5),
    };
  });

  await cancelMedicationReminders(plan.id);

  try {
    for (const { hour, minute, time } of schedule) {
      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'MediFind - Medication Reminder',
          body: `Reminder for ${plan.medicineName}: ${plan.doseLabel}`,
          sound: 'default',
          data: {
            medifindPlanId: plan.id,
            scheduledTime: time,
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
          ...(Platform.OS === 'android'
            ? { channelId: 'medications' }
            : {}),
        },
      });
    }
  } catch (error) {
    await cancelMedicationReminders(plan.id);
    throw error;
  }

  return true;
}
