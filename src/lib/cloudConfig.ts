/**
 * Firebase konsolundaki web uygulamasının ayarı. Gizli değildir, tarayıcıya zaten iner:
 * kaydı koruyan şey firestore.rules dosyasındaki kurallardır.
 * null iken uygulama yalnızca bu cihaza kaydeder ve giriş düğmesi görünmez.
 */
export type CloudConfig = { apiKey: string; authDomain: string; projectId: string; appId: string; storageBucket?: string; messagingSenderId?: string };
export const cloudConfig: CloudConfig | null = null;
