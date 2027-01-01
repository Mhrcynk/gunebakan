/**
 * Yan uygulamanın kapısı. Ayrı giriş ekranı yoktur (1 Ocak 2027, kullanıcı kararı): tek giriş Günebakan'dadır, oturum onunkidir.
 * Ekran öğelerini düz DOM ile kurar, biçimi ayar.js ile uygulamanın stil dosyasındadır.
 */
import { stilKoy } from './ayar.js';
import { iki } from './dil.js';

/** Hesaptaki kaydın gelmesi için beklenen süre */
const SURE = 12000;
const bekle = (ms) => new Promise((ok) => setTimeout(ok, ms));

/**
 * İlk açılışta ne yapılır. gir: doğrudan uygulama. bekle: kaydı hesapta olabilir, önce o gelir. disari: Günebakan bu cihazda kullanılmıyor, oraya dönülür.
 * veri, hesapli: dock/v1 kaydından (Günebakan kullanılıyor mu, hesapla mı). hesap: bu sayfada açık oturum. donuyor: Google'dan dönülüyor
 */
export const kapiKarari = ({ veri, hesapli, hesap, donuyor }) => (donuyor || hesap || hesapli ? 'bekle' : veri ? 'gir' : 'disari');

/**
 * Hesaptaki kayıt gelene kadar bekler. gir: geldi. kapali: oturum kapanmış. yok: ulaşılamadı.
 * Son ikisinde uygulama açılmaz: ilk soruların cevabı hesaptaki kaydın üstüne yazılırdı
 */
export const kaydiBekle = async ({ belli, hesap, esitle, sure = SURE }) => {
  const son = Date.now() + sure;
  while (!belli() && Date.now() < son) await bekle(50);
  if (!belli()) return 'yok';
  if (!hesap()) return 'kapali';
  return (await Promise.race([esitle(), bekle(Math.max(1000, son - Date.now()))])) === true ? 'gir' : 'yok';
};

const yap = (ad, sinif, yazi) => {
  const d = document.createElement(ad);
  if (sinif) d.className = sinif;
  if (yazi) d.textContent = yazi;
  return d;
};
const kutu = (...cocuk) => {
  stilKoy();
  const d = yap('div', 'bitti');
  d.dataset.bekle = '1';
  d.append(...cocuk);
  return d;
};
/** Kayıt beklenirken uygulamanın kendi logosu. Yazı yalnızca beklemek uzarsa belirir (ayar.js) */
export const bekleEkrani = (logo) => {
  const l = yap('div', 'bekleLogo');
  l.innerHTML = logo;
  l.setAttribute('aria-hidden', 'true');
  const y = yap('p', 'bekleYazi', iki('Kaydın geliyor', 'Getting your data'));
  y.setAttribute('role', 'status');
  return [kutu(l, y)];
};
/** Kayda ulaşılamadıysa: kapali ya da yok */
export const kapaliEkrani = (neden) => {
  const kapali = neden === 'kapali';
  const k = kutu(
    yap('h1', '', kapali ? iki('Oturumun kapandı', 'You’ve been signed out') : iki('Kaydına ulaşılamadı', 'Couldn’t reach your data')),
    yap('p', 'sola', kapali ? iki('Günebakan’dan yeniden girince kaydın burada açılır.', 'Sign in again in Günebakan and your data opens here.') : iki('Kaydın hesabında duruyor. İnternete bağlanınca burada açılır.', 'Your data is safe in your account. It opens here once you’re online.')),
  );
  const d = yap('button', 'dugme', kapali ? iki('Günebakan’a git', 'Go to Günebakan') : iki('Yeniden dene', 'Try again'));
  d.type = 'button';
  d.addEventListener('click', () => (kapali ? location.assign('../') : location.reload()));
  if (!kapali) addEventListener('online', () => location.reload(), { once: true });
  const y = yap('div', 'yigin');
  y.append(d);
  return [k, y];
};
