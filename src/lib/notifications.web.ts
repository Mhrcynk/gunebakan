import type { ReminderTap } from './notifications';

/** Tarayıcıda hatırlatmaları sunucu gönderir (push.web.ts), telefonun bildirim kitaplığı hiç yüklenmez */
export type { ReminderTap };
export const askPermission = async (): Promise<boolean> => false;
export const hasPermission = async (): Promise<boolean> => false;
export const syncReminders = async (): Promise<void> => {};
export const onReminderTap = (): (() => void) => () => {};
