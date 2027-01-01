/**
 * Boş günün (31 Aralık 2026): bu haftanın halkası kaçmadan önce haber verir. Kalan gün sayısının yerinde durur, yanına yeni satır eklenmez.
 * Söz Bugün kutusunda, zincir ekranında, gün sayfasında, bildirimde ve yan uygulamalarda aynıdır. Testi bosgun.test.ts.
 */
import { cogul, iki } from './dil.js';

/** Bugün boş geçerse halka bu hafta kapanamaz. Bugün'deki kutuda koyu turuncu yazar */
export const bugunSart = () => iki('Bugün şart', 'Needed today');

/**
 * kaldi: halkanın kapanması için gereken gün. bos: bu hafta boş geçebilecek gün, 0 ya da 1 değilse söz yoktur.
 * bugun: bugün daha yapılmadı. yarin: yarın da istenen bir gün. birakma: bırakma zinciri. kisa: dar yer.
 * @param {{ kaldi: number, bos: number, bugun?: boolean, yarin?: boolean, birakma?: boolean, kisa?: boolean }} o
 * @returns {string}
 */
export const bosGun = ({ kaldi, bos, bugun = false, yarin = false, birakma = false, kisa = false }) => {
  if (kaldi < 1) return '';
  const gun = iki(`${kaldi} gün kaldı`, `${cogul(kaldi, 'day')} to go`);
  if (bos === 1) return kisa ? iki('1 boş günün var', '1 day to spare') : iki(`${gun}, 1 boş günün var`, `${gun}, 1 to spare`);
  if (bos !== 0) return '';
  if (kaldi === 1) {
    if (bugun) return iki(`Bugün ${birakma ? 'direnirsen' : 'yaparsan'} kapanır`, `${birakma ? 'Resist' : 'Do it'} today to close it`);
    return yarin ? iki(`Yarın ${birakma ? 'direnirsen' : 'yaparsan'} kapanır`, `${birakma ? 'Resist' : 'Do it'} tomorrow to close it`) : '';
  }
  if (bugun) return kisa ? bugunSart() : `${bugunSart()}, ${gun}`;
  if (kisa) return kaldi === 2 ? iki('İki gün de gerek', 'You need both days') : iki(`${kaldi} günün hepsi gerek`, `You need all ${kaldi} days`);
  return kaldi === 2 ? iki(`${gun}, ikisi de gerek`, `${gun}, you need both`) : iki(`${gun}, hepsi gerek`, `${gun}, you need all`);
};
/**
 * Yan uygulamanın haftasından aynı söz. gunler: pazartesiden pazara 1 yapıldı, 0 açık, null istenmiyor (tatil, izin, hafta sonu, zincirden önce). bugun: sırası.
 * Bütün günleri isteyen haftada söylenmez (chains.ts, spareLine ile aynı)
 */
export const haftaSozu = ({ gunler, hedef, bugun, kisa = false }) => {
  if (hedef >= gunler.filter((d) => d !== null).length) return '';
  const kaldi = hedef - gunler.filter((d) => d === 1).length;
  return bosGun({ kaldi, bos: gunler.filter((d, i) => d === 0 && i >= bugun).length - kaldi, bugun: gunler[bugun] === 0, yarin: gunler[bugun + 1] === 0, kisa });
};
