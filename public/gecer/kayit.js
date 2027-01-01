/* Sigarayı Bırak: kayıt biçimi, hesaplar ve iki cihazın kaydını birleştirme. Ekran bilmez, testleri gecer.test.ts içinde. */
(function (kok) {
  'use strict';
  // Sayfada Dock'tan, testlerde ve bildirim göndericisinde dosyadan gelir
  const { cogul, iki } = typeof Dock === 'undefined' ? require('../../ortak/dil.js') : Dock;
  const nesne = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
  const GUN = 864e5;
  const say = (g) => Math.round(Date.parse(g + 'T00:00:00Z') / GUN);
  const ekle = (g, n) => new Date((say(g) + n) * GUN).toISOString().slice(0, 10);
  const fark = (a, b) => say(b) - say(a);

  /** Hesaba giden kısımlar. Hepsi anahtar -> { ..., z } biçimindedir, z son değişme anıdır */
  const ALANLAR = ['tek', 'sigara', 'neden', 'zor', 'gun', 'istek', 'harcama'];
  const bos = () => ({
    v: 1,
    girdi: false,
    uid: null,
    /** Tek kayıtlar: birak { g }, hedef { ad, tl }, zincir { id, ad }, destek { d }, at { d } */
    tek: {},
    /** Gün -> { tl, adet, paket }: o günden sonra geçerli fiyat ve miktar */
    sigara: {},
    /** Bırakma nedenleri: kimlik -> { m, sil } */
    neden: {},
    /** Zor anlar: tetik -> { sec, plan } */
    zor: {},
    /** Gün -> { d }: 1 içmedi, 0 içti, null işareti kaldırıldı */
    gun: {},
    /** Kimlik -> { g, s, n, sn, son }: gün, saat, tetik, süre, 'gecti' ya da 'icti' */
    istek: {},
    /** Alınan hedefler: kimlik -> { ad, tl, g } */
    harcama: {},
    /** Yalnızca bu cihazda: ses var mı, Günebakan'a gönderilmeyi bekleyen günler, süren dalga */
    ses: false,
    bekleyen: {},
    /** Son eşitlemede Günebakan'da işaretli olan günler, hiç eşitlenmediyse null */
    bilinen: null,
    dalga: null,
  });
  const onar = (s) => {
    const b = bos();
    if (!nesne(s)) return b;
    const o = { ...b, girdi: s.girdi === true, uid: typeof s.uid === 'string' ? s.uid : null, ses: s.ses === true };
    for (const a of ALANLAR) if (nesne(s[a])) o[a] = Object.fromEntries(Object.entries(s[a]).filter(([, v]) => nesne(v)));
    if (nesne(s.bekleyen)) o.bekleyen = { ...s.bekleyen };
    if (nesne(s.bilinen)) o.bilinen = { ...s.bilinen };
    if (nesne(s.dalga) && s.dalga.t > 0) o.dalga = s.dalga;
    return o;
  };
  const agac = (s) => Object.fromEntries(ALANLAR.map((a) => [a, s[a]]));
  const metin = (v) => JSON.stringify(sirali(v));
  /** Son yazılan kazanır. Aynı anda yazılmışsa sonuç yine sıraya bağlı olmaz */
  const yeni = (a, b) => ((a.z || 0) !== (b.z || 0) ? ((a.z || 0) > (b.z || 0) ? a : b) : metin(a) >= metin(b) ? a : b);
  const birlestir = (a, b) => {
    const o = {};
    for (const alan of ALANLAR) {
      o[alan] = { ...(a[alan] || {}) };
      const oteki = nesne(b) && nesne(b[alan]) ? b[alan] : {};
      for (const k of Object.keys(oteki)) if (nesne(oteki[k])) o[alan][k] = o[alan][k] ? yeni(o[alan][k], oteki[k]) : oteki[k];
    }
    return o;
  };
  function sirali(v) {
    return Array.isArray(v) ? v.map(sirali) : nesne(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sirali(v[k])])) : v;
  }
  const ayni = (a, b) => metin(a) === metin(b);

  /** 1 içmedi, 0 içti, null işaretsiz. İşareti kaldırılan gün d: null ile durur */
  const gunDurumu = (s, g) => (s.gun[g] && (s.gun[g].d === 1 || s.gun[g].d === 0) ? s.gun[g].d : null);

  // ---- para ----
  /** O gün geçerli olan fiyat ve miktar. İlk kayıttan önceki günlerde ilk kayıt geçerlidir */
  const sigaraOl = (s, g) => {
    const l = Object.keys(s.sigara).sort();
    if (!l.length) return { tl: 0, adet: 0, paket: 20 };
    return s.sigara[l.filter((k) => k <= g).pop() || l[0]];
  };
  const gunluk = (s, g) => {
    const x = sigaraOl(s, g);
    return x.paket > 0 ? (x.adet / x.paket) * x.tl : 0;
  };
  /** Yalnızca içilmediği işaretlenen günler sayılır */
  const temiz = (s) => Object.keys(s.gun).filter((g) => s.gun[g].d === 1).sort();
  const biriken = (s) => temiz(s).reduce((t, g) => t + gunluk(s, g), 0) - Object.values(s.harcama).reduce((t, h) => t + h.tl, 0);
  const icilmeyen = (s) => temiz(s).reduce((t, g) => t + sigaraOl(s, g).adet, 0);
  /** Hedefe hangi gün varılır. Para ayrılmıyorsa null, varıldıysa bugün */
  const varis = (s, bugun) => {
    const h = s.tek.hedef;
    if (!h || !(h.tl > 0)) return null;
    const kalan = h.tl - biriken(s);
    if (kalan <= 0.005) return bugun;
    const g = gunluk(s, bugun);
    if (!(g > 0)) return null;
    const n = Math.ceil(kalan / g - 1e-9);
    const b = s.tek.birak && s.tek.birak.g > bugun ? s.tek.birak.g : bugun;
    return ekle(b, gunDurumu(s, b) !== null ? n : n - 1);
  };

  // ---- günler ----
  /** Bırakma gününden bu yana kaçıncı gün. Bırakma günü 1, öncesi eksi: -5 "5 gün kaldı" */
  const kacinci = (s, bugun) => {
    if (!s.tek.birak) return null;
    const n = fark(s.tek.birak.g, bugun);
    return n >= 0 ? n + 1 : n;
  };
  const pazartesi = (g) => ekle(g, -((say(g) + 3) % 7));
  /**
   * Haftanın halkası, Günebakan'daki zincirle aynı: pazartesi başlar, her gün bir parça. Bırakma haftasında parça sayısı
   * kalan gün kadardır. Parça 1 içmedi, 0 içti, null işaretsiz. Hazırlıkta yedi parça geriye sayar.
   */
  const halka = (s, bugun) => {
    const n = fark(s.tek.birak.g, bugun);
    if (n < 0) return Array.from({ length: 7 }, (_, i) => (i < 7 + n ? 1 : null));
    const bas = haftaBasi(s, bugun);
    return Array.from({ length: 7 - fark(pazartesi(bugun), bas) }, (_, i) => gunDurumu(s, ekle(bas, i)));
  };
  /** Halkada sıradaki parça: bugün işaretlenmediyse bugününki, işaretlendiyse yarınınki. Hafta bittiyse -1 */
  const siradaki = (s, bugun) => halka(s, bugun).indexOf(null, fark(haftaBasi(s, bugun), bugun));
  /** Bu haftanın sayılan ilk günü */
  const haftaBasi = (s, bugun) => (pazartesi(bugun) > s.tek.birak.g ? pazartesi(bugun) : s.tek.birak.g);
  const ingilizcesi = (n, g) => `${cogul(n, 'craving')}, ${g === n ? (n === 1 ? 'it passed' : 'all passed') : `${g} passed`}`;
  /** Günebakan'da halkaya dokununca görünen satırlar: pazartesi -> metin. Para yazılmaz, gün sayısı oradan da değişebilir */
  const haftalar = (s) => {
    const h = {};
    for (const x of Object.values(s.istek)) {
      const p = pazartesi(x.s < 6 ? ekle(x.g, -1) : x.g);
      h[p] = h[p] || [0, 0];
      h[p][0] += 1;
      if (x.son === 'gecti') h[p][1] += 1;
    }
    return Object.fromEntries(Object.entries(h).map(([p, [n, g]]) => [p, iki(`${n} kez canın çekti, ${g === n ? 'hepsi' : g} geçti`, ingilizcesi(n, g))]));
  };
  /** Günebakan'ın ay sayfası için: ay -> metin. Hafta, pazartesisinin ayına sayılır */
  const aylar = (s) => {
    const h = {};
    for (const x of Object.values(s.istek)) {
      const p = pazartesi(x.s < 6 ? ekle(x.g, -1) : x.g).slice(0, 7);
      h[p] = h[p] || [0, 0];
      h[p][0] += 1;
      if (x.son === 'gecti') h[p][1] += 1;
    }
    return Object.fromEntries(Object.entries(h).map(([p, [n, g]]) => [p, iki(`${n} kez canın çekti, ${g === n ? (n === 1 ? 'geçti' : 'hepsi geçti') : `${g} kez geçti`}`, ingilizcesi(n, g))]));
  };
  /** Son iki günde işaretlenmeden kalan gün */
  const unutulan = (s, bugun) => {
    if (!s.tek.birak) return null;
    return [1, 2].map((i) => ekle(bugun, -i)).find((g) => g >= s.tek.birak.g && gunDurumu(s, g) === null) || null;
  };
  /** Son iki haftada işaretlenmemiş günler, eskiden yeniye. Bırakma gününden öncesi ve bugün girmez */
  const bosGunler = (s, bugun) => {
    if (!s.tek.birak) return [];
    return Array.from({ length: 14 }, (_, i) => ekle(bugun, i - 14)).filter((g) => g >= s.tek.birak.g && gunDurumu(s, g) === null);
  };
  /** Sağlık süreleri son sigaradan sayılır */
  const sonSigara = (s, bugun) => {
    if (!s.tek.birak) return null;
    const icti = Object.keys(s.gun).filter((g) => s.gun[g].d === 0 && g <= bugun).sort().pop();
    return icti && icti > s.tek.birak.g ? icti : s.tek.birak.g;
  };
  /** Üç gün üst üste içildiyse bu artık kayma değildir, yeni bir gün önerilir */
  const geriDondu = (s, bugun) => {
    const g0 = gunDurumu(s, bugun) !== null ? bugun : ekle(bugun, -1);
    return !!s.tek.birak && [0, 1, 2].every((i) => { const g = ekle(g0, -i); return g >= s.tek.birak.g && gunDurumu(s, g) === 0; });
  };

  // ---- zor anlar ----
  /** İsteği çeken şey: adı ve cümlede geçişi. Her okunuşta o anki dildedir, gönderici iki dilde de yazar */
  const TETIK = {
    get kahve() { return iki(['Kahve, çay', 'kahve ya da çayla'], ['Coffee, tea', 'with coffee or tea']); },
    get yemek() { return iki(['Yemek sonrası', 'yemekten sonra'], ['After meals', 'after a meal']); },
    get stres() { return iki(['Stres', 'stresliyken'], ['Stress', 'when you’re stressed']); },
    get mola() { return iki(['Mola', 'molada'], ['Break', 'on a break']); },
    get arkadas() { return iki(['Arkadaşlar', 'arkadaşlarınlayken'], ['Friends', 'with friends']); },
    get alkol() { return iki(['Alkol', 'alkolle'], ['Alcohol', 'with alcohol']); },
    get sikinti() { return iki(['Can sıkıntısı', 'canın sıkılınca'], ['Boredom', 'when you’re bored']); },
    get baska() { return [iki('Başka', 'Other'), null]; },
  };
  const DILIM = [6, 9, 12, 15, 18, 21];
  /** İsteğin sayıldığı gün -> kaç kez. Gece yarısından sonrası önceki gecenin parçasıdır */
  const istekGunleri = (s) => {
    const h = {};
    for (const x of Object.values(s.istek)) { const g = x.s < 6 ? ekle(x.g, -1) : x.g; h[g] = (h[g] || 0) + 1; }
    return h;
  };
  /** Son yedi gün x altı saat dilimi. Gece yarısından sonrası önceki gecenin parçasıdır */
  const harita = (s, bugun) => {
    const gunler = Array.from({ length: 7 }, (_, i) => ekle(bugun, i - 6));
    const kare = gunler.map(() => DILIM.map(() => 0));
    const tetik = DILIM.map(() => ({}));
    let toplam = 0;
    let gecti = 0;
    for (const x of Object.values(s.istek)) {
      const g = x.s < 6 ? ekle(x.g, -1) : x.g;
      const i = gunler.indexOf(g);
      if (i < 0) continue;
      const j = x.s < 6 ? 5 : Math.floor((x.s - 6) / 3);
      kare[i][j] += 1;
      toplam += 1;
      if (x.son === 'gecti') gecti += 1;
      if (x.n) tetik[j][x.n] = (tetik[j][x.n] || 0) + 1;
    }
    const sutun = DILIM.map((_, j) => kare.reduce((t, r) => t + r[j], 0));
    const en = sutun.indexOf(Math.max(...sutun));
    const [ad, kac] = Object.entries(tetik[en]).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0] || [null, 0];
    return { gunler, kare, toplam, gecti, en: toplam ? en : null, tetik: ad && kac * 2 > sutun[en] ? ad : null };
  };

  /** En zor dilimin on beş dakika öncesi, gece yarısından beri dakika. Son yedi günde beş istek yoksa hafta sakindir, haber verilmez: null */
  const haberSaati = (s, bugun) => {
    const h = harita(s, bugun);
    return h.toplam >= 5 ? DILIM[h.en] * 60 - 15 : null;
  };
  /** Zor saatten önce söylenecek söz: o saatte en çok çektirene yazdığı plan, yoksa ilk planı, o da yoksa ne yapacağı */
  const haberSozu = (s, bugun) => {
    const plan = (t) => t && TETIK[t] && s.zor[t] && s.zor[t].sec && s.zor[t].plan;
    const t = [harita(s, bugun).tetik, ...Object.keys(TETIK)].find(plan);
    return t ? `${TETIK[t][0]}: ${plan(t)}` : iki('Canın çekerse “Canım çekti”ye dokun.', 'If a craving comes, tap “I have a craving”.');
  };

  const Kayit = { DILIM, TETIK, haberSaati, haberSozu, gunDurumu, bos, onar, agac, birlestir, ayni, ekle, fark, sigaraOl, aylar, gunluk, biriken, icilmeyen, varis, kacinci, pazartesi, haftaBasi, halka, siradaki, haftalar, unutulan, bosGunler, sonSigara, geriDondu, harita, istekGunleri, temiz };
  if (typeof module !== 'undefined' && module.exports) module.exports = Kayit;
  else kok.Kayit = Kayit;
})(typeof globalThis !== 'undefined' ? globalThis : this);
