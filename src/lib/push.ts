/** off: açılabilir, install: önce ana ekrana eklenmeli (iPhone), denied: tarayıcı ayarından engellenmiş */
export type PushState = 'none' | 'install' | 'denied' | 'off' | 'on';
/** iPhone uygulamasında bildirimi telefonun kendisi kurar (notifications.ts) */
export const deviceId = () => '';
export const pushState = async (): Promise<PushState> => 'none';
export const startPush = async (_key: string): Promise<string | null> => null;
export const stopPush = async (): Promise<void> => {};
/** Hesap silinince bu cihazdaki kopyaları kaldırır (tarayıcı) */
export const clearDevice = (): void => {};
