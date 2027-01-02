import { dil, iki } from '../../ortak/dil';
import type { PushState } from './push';

const ID = 'zincir/cihaz';
export const deviceId = (): string => {
  try {
    let id = localStorage.getItem(ID);
    if (!id) localStorage.setItem(ID, (id = `c${Math.random().toString(36).slice(2, 12)}`));
    return id;
  } catch {
    return 'gecici';
  }
};
const able = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const registration = async () => (await navigator.serviceWorker.getRegistration('/gunebakan/')) ?? null;

export const pushState = async (): Promise<PushState> => {
  if (!able()) {
    const apple = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return apple && !matchMedia('(display-mode: standalone)').matches ? 'install' : 'none';
  }
  if (Notification.permission === 'denied') return 'denied';
  const sub = await (await registration())?.pushManager.getSubscription();
  return sub && Notification.permission === 'granted' ? 'on' : 'off';
};

const bytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

/** İzin ister, aboneliği döndürür. İzin verilmezse null. */
export const startPush = async (key: string): Promise<string | null> => {
  if ((await Notification.requestPermission()) !== 'granted') return null;
  const reg = await registration();
  if (!reg) throw new Error('service worker yok');
  await (await reg.pushManager.getSubscription())?.unsubscribe();
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
  // Kullanıcı nasıl görüneceğini hemen görsün
  await reg.showNotification(iki('Bildirimler açık', 'Notifications are on'), { lang: dil(), body: iki('Hatırlatmalar buradan gelecek.', 'Your reminders will arrive here.'), icon: '/gunebakan/icon-192.png?v=4', tag: 'acildi' });
  return JSON.stringify(sub);
};
export const stopPush = async (): Promise<void> => {
  await (await (await registration())?.pushManager.getSubscription())?.unsubscribe();
};
/** Yan uygulamalar aynı adresin altında durur: hesap silinince onların kopyası ve ses kayıtları da gider, sayfa baştan açılır */
export const clearDevice = (): void => {
  for (const k of ['gecer/v1', 'ingilizce/v1', 'kitap/v1', 'spor/v1', 'izle/v1', 'dock/v1', 'yan/v1', 'bag/v1', ID]) for (const x of [k, `${k}/yedek`]) localStorage.removeItem(x);
  for (const db of ['gecer', 'ingilizce']) indexedDB.deleteDatabase(db);
  setTimeout(() => window.location.replace('/gunebakan/'), 600);
};
