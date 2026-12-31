/**
 * Yan uygulamaların ay takvimi, Günebakan'daki Calendar.tsx ile aynı görünür. Telefonun kendi takvimi açılmaz: iPhone'da ve Android'de aynıdır.
 * Tarih kutusu gibi kullanılır: value, min, max ("2027-01-31") ve seçince "change". Hafta pazartesi başlar.
 */
import { simge } from './simge.js';

const AYLAR = 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split(' ');
const GUNLER = 'Pzt Sal Çar Per Cum Cmt Paz'.split(' ');
const iso = (t) => new Date(t).toISOString().slice(0, 10);
/** Ayın kutuları: ilk pazartesiden önceki boşluklar null, sonra günler */
export const ayKutulari = (ay) => {
  const [y, a] = ay.split('-').map(Number);
  const bos = (new Date(Date.UTC(y, a - 1, 1)).getUTCDay() + 6) % 7;
  const son = new Date(Date.UTC(y, a, 0)).getUTCDate();
  return [...Array(bos).fill(null), ...Array.from({ length: son }, (_, i) => iso(Date.UTC(y, a - 1, i + 1)))];
};
export const ayKay = (ay, kac) => {
  const [y, a] = ay.split('-').map(Number);
  return iso(Date.UTC(y, a - 1 + kac, 1)).slice(0, 7);
};
export const TAKVIM_STIL = `
.takvim { margin-top: 12px; padding: 8px; border-radius: 20px; background: var(--pale); }
.takvim .tkBas { display: flex; align-items: center; justify-content: space-between; font-weight: 900; }
.takvim .tkBas button { width: 44px; height: 44px; display: grid; place-items: center; }
.takvim .tkBas button:disabled { opacity: .4; }
.takvim .tkIzgara { display: grid; grid-template-columns: repeat(7, 1fr); justify-items: center; }
.takvim .tkIzgara span { height: 24px; font-size: 13px; color: var(--g-mute); }
.takvim .tkIzgara button { box-sizing: border-box; width: 40px; max-width: 100%; height: 40px; margin: 2px 0; border-radius: 50%; border: 2px solid transparent; color: var(--g-ink); }
.takvim .tkIzgara button[data-bugun] { border-color: var(--g-ink); font-weight: 900; }
.takvim .tkIzgara button[aria-pressed=true] { border: 3px solid var(--g-ink); background: var(--dolu); color: var(--on); font-weight: 900; }
.takvim .tkIzgara button:disabled { opacity: .55; }
`;
export const takvim = (ad, bugun) => {
  const k = document.createElement('div');
  k.className = 'takvim';
  k.setAttribute('role', 'group');
  k.setAttribute('aria-label', ad);
  let deger = '';
  let ay = bugun.slice(0, 7);
  const sinir = { min: '', max: '' };
  const dugme = (yazi, tikla, html) => {
    const d = document.createElement('button');
    d.type = 'button';
    if (html) {
      d.innerHTML = html;
      d.setAttribute('aria-label', yazi);
    } else d.textContent = yazi;
    d.addEventListener('click', tikla);
    return d;
  };
  const ciz = () => {
    const [y, a] = ay.split('-').map(Number);
    const bas = document.createElement('div');
    bas.className = 'tkBas';
    const yazi = document.createElement('span');
    yazi.setAttribute('aria-live', 'polite');
    yazi.textContent = `${AYLAR[a - 1]} ${y}`;
    const git = (kac) => () => { ay = ayKay(ay, kac); ciz(); };
    const once = dugme('Önceki ay', git(-1), simge('geri', 24));
    const sonra = dugme('Sonraki ay', git(1), simge('ileri', 24));
    once.disabled = !!sinir.min && ay <= sinir.min.slice(0, 7);
    sonra.disabled = !!sinir.max && ay >= sinir.max.slice(0, 7);
    bas.append(once, yazi, sonra);
    const izgara = document.createElement('div');
    izgara.className = 'tkIzgara';
    for (const g of GUNLER) {
      const s = document.createElement('span');
      s.textContent = g;
      izgara.append(s);
    }
    for (const g of ayKutulari(ay)) {
      if (!g) {
        izgara.append(document.createElement('i'));
        continue;
      }
      const d = dugme(String(Number(g.slice(8))), () => {
        deger = g;
        ciz();
        k.dispatchEvent(new Event('change'));
      });
      d.setAttribute('aria-label', `${Number(g.slice(8))} ${AYLAR[a - 1]} ${GUNLER[(new Date(g).getUTCDay() + 6) % 7]}`);
      d.setAttribute('aria-pressed', String(g === deger));
      if (g === bugun) d.dataset.bugun = '1';
      d.disabled = (!!sinir.min && g < sinir.min) || (!!sinir.max && g > sinir.max);
      izgara.append(d);
    }
    k.replaceChildren(bas, izgara);
  };
  for (const ad of ['min', 'max'])
    Object.defineProperty(k, ad, {
      get: () => sinir[ad],
      set: (v) => {
        sinir[ad] = v;
        if (deger) ciz();
      },
    });
  Object.defineProperty(k, 'value', {
    get: () => deger,
    set: (v) => {
      deger = v || '';
      ay = (deger || bugun).slice(0, 7);
      ciz();
    },
  });
  return k;
};
