import { iki } from '../../ortak/dil';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { Chain, doneLabel } from './chains';
import { keyOf } from './dispatch';
import { Day, ISODate } from './calendar';
import { Notify, planAll } from './reminders';

const CATEGORY = 'zincir';
const QUIT = 'zincir-birakma';
const DONE = 'done';
const supported = Platform.OS !== 'web';

if (supported) {
  Notifications.setNotificationHandler({
    // Uygulama açıkken bildirim göstermeye gerek yok
    handleNotification: async () => ({ shouldShowBanner: false, shouldShowList: false, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

export const askPermission = async (): Promise<boolean> => {
  if (!supported) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
};
export const hasPermission = async () => supported && (await Notifications.getPermissionsAsync()).granted;

let queue: Promise<void> = Promise.resolve();
/** Önümüzdeki iki haftanın hatırlatmalarını baştan kurar. Art arda çağrılar sıraya girer. */
export const syncReminders = (chains: Chain[], today: Day, enabled: boolean, notify: Notify): Promise<void> => {
  if (!supported) return Promise.resolve();
  queue = queue
    .then(async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (!enabled || !(await hasPermission())) return;
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('hatirlatma', { name: iki('Hatırlatmalar', 'Reminders'), importance: Notifications.AndroidImportance.DEFAULT });
      }
      for (const [name, quit] of [[CATEGORY, false], [QUIT, true]] as const)
        await Notifications.setNotificationCategoryAsync(name, [{ identifier: DONE, buttonTitle: doneLabel({ quit }), options: { opensAppToForeground: false } }]);
      for (const r of planAll(chains, new Date(), today, notify).slice(0, 60)) {
        await Notifications.scheduleNotificationAsync({
          identifier: `zincir.${keyOf(r)}`,
          content: { title: r.title, body: r.body, sound: true, ...(r.slot === 'daily' && r.chainId ? { categoryIdentifier: r.quit ? QUIT : CATEGORY } : null), data: { chainId: r.chainId, day: r.day } },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: 'hatirlatma' },
        });
      }
    })
    .catch((e) => console.warn('Hatırlatmalar kurulamadı', e));
  return queue;
};

export type ReminderTap = { chainId: string; day: ISODate; mark: 1 | null };
/** Bildirimdeki düğmeler ve bildirime dokunma. Uygulama kapalıyken basılan son düğme açılışta işlenir. */
export const onReminderTap = (handle: (tap: ReminderTap) => void): (() => void) => {
  if (!supported) return () => {};
  const read = (r: Notifications.NotificationResponse) => {
    const data = r.notification.request.content.data as { chainId?: string; day?: string } | undefined;
    if (!data?.day) return;
    handle({ chainId: data.chainId ?? '', day: data.day, mark: r.actionIdentifier === DONE ? 1 : null });
    Notifications.dismissNotificationAsync(r.notification.request.identifier).catch(() => {});
    Notifications.clearLastNotificationResponse();
  };
  const last = Notifications.getLastNotificationResponse();
  if (last) read(last);
  const sub = Notifications.addNotificationResponseReceivedListener(read);
  return () => sub.remove();
};
