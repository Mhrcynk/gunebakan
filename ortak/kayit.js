/** Dört uygulamanın kayıt işlerinde ortak kuralları: gece payı, dosyadan gelen yedek ve giriş yapmayana söylenen. Testi yedek.test.ts içinde. */
import { iki } from './dil.js';

/** Gece yarısından dörde kadar "bugün" dünü de anlatabilir (src/lib/chains.ts, NIGHT_ENDS ile aynı) */
export const GECE_BITER = 4;
export const geceMi = (an = new Date()) => an.getHours() < GECE_BITER;

/** Safari, yedi gün dokunulmayan sitenin kaydını kendisi siler; ana ekrana eklenen sayfa bunun dışındadır (webkit.org/tracking-prevention) */
export const kayipYazi = (tarayici, anaEkranda) =>
  /safari/i.test(tarayici) && !/chrome|chromium|crios|fxios|edg|android/i.test(tarayici) && !anaEkranda
    ? iki('Safari, bir hafta açmadığın sitenin kaydını silebilir.', 'Safari can delete a site’s data if you don’t open it for a week.')
    : iki('Tarayıcının verileri silinirse kaydın da gider.', 'If your browser data is cleared, your data goes too.');
export const kayip = () => kayipYazi(navigator.userAgent, matchMedia('(display-mode: standalone)').matches);

/**
 * Günebakan'daki Yedek sayfasının bıraktığı kayıt, uygulamanın kendi birleştirme kuralıyla alınır: şimdiki kayıt silinmez, eksik olan eklenir.
 * Okunamıyorsa ya da yazılamıyorsa yerinde bırakılır. Alındıysa true
 */
export const yedekAl = (anahtar, S, Kayit, depo = localStorage) => {
  const yer = `${anahtar}/yedek`;
  try {
    const ham = depo.getItem(yer);
    if (!ham) return false;
    const gelen = Kayit.onar(JSON.parse(ham));
    Object.assign(S, Kayit.birlestir(S, gelen), { girdi: S.girdi || gelen.girdi });
    depo.setItem(anahtar, JSON.stringify(S));
    depo.removeItem(yer);
    return true;
  } catch (e) {
    return false;
  }
};
