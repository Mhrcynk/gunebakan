/**
 * Firebase konsolundaki web uygulamasının ayarı. Gizli değildir, tarayıcıya zaten iner:
 * kaydı koruyan şey firestore.rules dosyasındaki kurallardır.
 * null iken uygulama yalnızca bu cihaza kaydeder ve giriş düğmesi görünmez.
 */
export type CloudConfig = { apiKey: string; authDomain: string; projectId: string; appId: string; storageBucket?: string; messagingSenderId?: string };
export const cloudConfig: CloudConfig | null = {
  apiKey: 'AIzaSyCijF7qSRfKFULzc628xD9l1PNht4d2yiI',
  authDomain: 'zincir-a4911.firebaseapp.com',
  projectId: 'zincir-a4911',
  storageBucket: 'zincir-a4911.firebasestorage.app',
  messagingSenderId: '899617575595',
  appId: '1:899617575595:web:5fa570f04a4c5764f11dee',
};
