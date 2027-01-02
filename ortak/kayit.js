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

/** Yedek sayfasının bıraktığı, daha alınmamış dosyalar: [{ kime, kayit }]. Eski sürüm tek kaydı sarmadan bırakırdı, sahibi bilinmez */
export const bekleyenYedek = (ham) => {
  try {
    const v = JSON.parse(ham);
    if (Array.isArray(v)) return v.filter((x) => x && typeof x === 'object' && x.kayit);
    return v && typeof v === 'object' ? [{ kayit: v }] : [];
  } catch (e) {
    return [];
  }
};
/**
 * Günebakan'daki Yedek sayfasının bıraktığı kayıtlar, uygulamanın kendi birleştirme kuralıyla sırayla alınır: şimdiki kayıt silinmez, eksik olan eklenir.
 * Başka hesap için bırakılan, o hesap gelene kadar bekler. Okunamayan ya da yazılamayan yerinde bırakılır. Alındıysa true
 */
export const yedekAl = (anahtar, S, Kayit, depo = localStorage) => {
  const yer = `${anahtar}/yedek`;
  try {
    const hepsi = bekleyenYedek(depo.getItem(yer));
    const benim = (x) => x.kime === undefined || (x.kime || null) === (S.uid || null);
    const al = hepsi.filter(benim);
    if (!al.length) return false;
    for (const { kayit } of al) {
      const gelen = Kayit.onar(kayit);
      Object.assign(S, Kayit.birlestir(S, gelen), { girdi: S.girdi || gelen.girdi });
    }
    depo.setItem(anahtar, JSON.stringify(S));
    const kalan = hepsi.filter((x) => !benim(x));
    if (kalan.length) depo.setItem(yer, JSON.stringify(kalan));
    else depo.removeItem(yer);
    return true;
  } catch (e) {
    return false;
  }
};
