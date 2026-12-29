/** Google'ın kitaplıkları. Yalnızca cloud.web.ts, ana ekran çizildikten sonra ister; başka yerden doğrudan alınmaz */
export { initializeApp } from 'firebase/app';
export * as auth from 'firebase/auth';
export * as fs from 'firebase/firestore';
export * as entry from '../../ortak/giris.mjs';
