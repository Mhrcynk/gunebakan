/* Spor Yap: kayıt biçimi, hesaplar ve iki cihazın kaydını birleştirme. Ekran bilmez, testleri spor.test.ts içinde. */
(function (kok) {
  'use strict';
  // Sayfada Dock'tan, testlerde dosyadan gelir
  const { cogul, iki, sayi } = typeof Dock === 'undefined' ? require('../../ortak/dil.js') : Dock;
  const Hareketler = typeof module !== 'undefined' && module.exports ? require('./hareketler.js') : kok.Hareketler;
  const nesne = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
  const GUN = 864e5;
  const say = (g) => Math.round(Date.parse(g + 'T00:00:00Z') / GUN);
  const ekle = (g, n) => new Date((say(g) + n) * GUN).toISOString().slice(0, 10);
  const fark = (a, b) => say(b) - say(a);
  const pazartesi = (g) => ekle(g, -((say(g) + 3) % 7));
  const gunMu = (g) => typeof g === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(g);

  /** Zincir yokken haftanın hedefi */
  const HAFTA = 3;
  /** Yeni harekette dinlenme, saniye */
  const DINLEN = 120;
  const LB = 0.45359237;

  /** Hesaba giden kısımlar. Hepsi anahtar -> { ..., z } biçimindedir, z son değişme anıdır */
  const ALANLAR = ['tek', 'hareket', 'plan', 'seans', 'gun'];
  const bos = () => ({
    v: 1,
    girdi: false,
    uid: null,
    /** Tek kayıtlar: zincir { id, ad, hafta, bas, kapali }, ayar { dinlen, ses, ekran, birim }, secili { id }: öne alınan gün */
    tek: {},
    /** Kimlik -> { ad, tur, set, hedef, dinlen, artis, not, kas }: hazır listedekinin adı ve çalıştırdığı yerler yazılmaz (hareketler.js), kimliği listedeki kimliktir */
    hareket: {},
    /** Kimlik -> { ad, h, s, spor, sporAd, sil }: programın bir günü. h hareketlerin sırası "squat kurek", s kaçıncı olduğu, ad yalnızca değiştirildiyse, spor hareket yerine konan spor */
    plan: {},
    /** Kimlik -> { g, dk, p, h, not, sil } salon, { g, dk, spor, ad, p, sil } başka spor. p programdaki günü. h yapılan setler: "squat:60x8,60x8;plank:0x45", is aynı biçimde ısınma setleri */
    seans: {},
    /** Günebakan'da elle yapılan değişiklik: gün -> { d }. 1 kayıt olmadan işaretlendi, 0 oradan kaldırıldı */
    gun: {},
    /** Yalnızca bu cihazda: süren antrenman { p, g, b, son, h: [{ k, s: [{ kg, n, y, i }] }], din, say }, Günebakan'a gidecek günler, orada bilinen günler */
    acik: null,
    bekleyen: {},
    bilinen: null,
  });
  const acikMi = (a) => nesne(a) && gunMu(a.g) && Number.isFinite(a.b) && Array.isArray(a.h) && a.h.every((x) => nesne(x) && typeof x.k === 'string' && Array.isArray(x.s) && x.s.every(nesne));
  const onar = (s) => {
    const b = bos();
    if (!nesne(s)) return b;
    const o = { ...b, girdi: s.girdi === true, uid: typeof s.uid === 'string' ? s.uid : null };
    for (const a of ALANLAR) if (nesne(s[a])) o[a] = Object.fromEntries(Object.entries(s[a]).filter(([, v]) => nesne(v)));
    if (nesne(s.bekleyen)) o.bekleyen = { ...s.bekleyen };
    if (nesne(s.bilinen)) o.bilinen = { ...s.bilinen };
    if (acikMi(s.acik)) o.acik = s.acik;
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

  // ---- ağırlık ve süre ----
  /** Ağırlık kayıtta hep kilogramdır. Libre seçiliyse yalnızca ekranda çevrilir, yarım libreye yuvarlanır */
  const birim = (s) => ((s.tek.ayar || {}).birim === 'lb' ? 'lb' : 'kg');
  const goster = (kg, b) => (b === 'lb' ? Math.round((kg / LB) * 2) / 2 : Math.round(kg * 100) / 100);
  const kiloYap = (v, b) => Math.round((b === 'lb' ? v * LB : v) * 1000) / 1000;
  const sayiYaz = (v) => iki(v.toLocaleString('tr-TR', { maximumFractionDigits: 2, useGrouping: false }), v.toLocaleString('en-US', { maximumFractionDigits: 2, useGrouping: false }));
  const agirlik = (s, kg) => `${sayiYaz(goster(kg, birim(s)))} ${birim(s)}`;
  /** 72 -> "1:12" */
  const saat = (sn) => `${Math.floor(sn / 60)}:${String(Math.floor(sn % 60)).padStart(2, '0')}`;
  const sureYazi = (dk) => {
    const t = Math.round(dk);
    return t < 60 ? iki(`${t} dk`, `${t} min`) : t % 60 ? iki(`${Math.floor(t / 60)} sa ${t % 60} dk`, `${Math.floor(t / 60)} h ${t % 60} min`) : iki(`${t / 60} sa`, `${t / 60} h`);
  };

  // ---- hareketler ----
  const turu = (s, id) => (s.hareket[id] && s.hareket[id].tur) || (Hareketler.hazir(id) || {}).tur || 'a';
  /** Hareket, eksik ayarları tamamlanmış hâliyle */
  const hareket = (s, id) => {
    const h = s.hareket[id] || {};
    const hazir = Hareketler.hazir(id);
    const tur = turu(s, id);
    return {
      id,
      ad: hazir ? hazir.ad : h.ad || iki('Hareket', 'Exercise'),
      tur,
      set: h.set || (hazir && hazir.set) || 3,
      hedef: h.hedef || (hazir && hazir.hedef) || (tur === 's' ? 30 : 10),
      dinlen: Number.isFinite(h.dinlen) ? h.dinlen : (s.tek.ayar && s.tek.ayar.dinlen) || DINLEN,
      artis: h.artis || (birim(s) === 'lb' ? kiloYap(5, 'lb') : 2.5),
      not: h.not || '',
    };
  };
  const olcu = (tur, n) => (tur === 's' ? iki(`${n} saniye`, cogul(n, 'second')) : iki(`${n} tekrar`, cogul(n, 'rep')));

  // ---- programın günleri (plan) ----
  const planlar = (s) =>
    Object.entries(s.plan)
      .filter(([, p]) => !p.sil)
      .map(([id, p]) => ({ id, ...p, spor: typeof p.spor === 'string' ? p.spor : '', h: (typeof p.h === 'string' ? p.h : '').split(' ').filter(Boolean) }))
      .sort((a, b) => (a.s || 0) - (b.s || 0) || (a.id < b.id ? -1 : 1))
      .map((p, i) => ({ ...p, no: i + 1 }));
  const planAdi = (s, id) => {
    const p = planlar(s).find((x) => x.id === id);
    return !p ? iki('Antrenman', 'Workout') : p.ad || gunNo(p.no);
  };
  const gunNo = (no) => iki(`${no}. gün`, `Day ${no}`);
  /** Programda kaç gün var: zincirde haftada kaç gün seçildiyse o kadar, zincir yoksa üç */
  const gunSayisi = (s) => Math.min(7, Math.max(1, Math.round((s.tek.zincir || {}).hafta || HAFTA)));
  const kurulu = (p) => p.h.length > 0 || !!p.spor;
  /** Kaçıncı gün. Daha açılmamış günün kimliği yoktur */
  const gun = (s, no) => planlar(s)[no - 1] || { id: null, no, h: [], spor: '', ad: '' };
  const program = (s) => Array.from({ length: gunSayisi(s) }, (_, i) => gun(s, i + 1));
  /** Zincirin günü azalınca dışarıda kalanlar. Silinmez, gün artınca yerine döner */
  const kenarda = (s) => planlar(s).slice(gunSayisi(s)).filter(kurulu);
  /** Bir gün kurulurken açılması gereken kayıtlar: öncekiler boş durur ki sırası kaymasın */
  const acilacak = (s, no) => {
    const l = planlar(s);
    const son = Math.max(0, ...l.map((p) => p.s || 0));
    const o = [];
    for (let i = l.length, k = 1; i < no; k++) if (!Object.hasOwn(s.plan, `g${k}`)) o.push({ id: `g${k}`, s: son + ++i - l.length });
    return o;
  };

  // ---- seanslar ----
  const setYaz = (x) => `${Math.round((x.kg || 0) * 1000) / 1000}x${x.n}`;
  const yapilanYaz = (l) => l.map((x) => `${x.k}:${x.s.map(setYaz).join(',')}`).join(';');
  const yapilan = (h) =>
    (typeof h === 'string' ? h : '').split(';').filter(Boolean).map((p) => {
      const [k, l = ''] = p.split(':');
      return { k, s: l.split(',').filter(Boolean).map((x) => { const [kg, n] = x.split('x').map(Number); return { kg: kg || 0, n: n || 0 }; }) };
    }).filter((x) => x.k && x.s.length);
  /** Eskiden yeniye. Aynı gündekiler kimlik sırasıyla, kimlik zamanla büyür */
  const seanslar = (s) =>
    Object.entries(s.seans)
      .filter(([, x]) => !x.sil && gunMu(x.g))
      .map(([id, x]) => ({ id, ...x, h: yapilan(x.h) }))
      .sort((a, b) => (a.g !== b.g ? (a.g < b.g ? -1 : 1) : a.id < b.id ? -1 : 1));
  const setSayisi = (x) => x.h.reduce((t, h) => t + h.s.length, 0);
  const sonSeans = (s) => seanslar(s).pop() || null;
  /** Sıradaki gün: öne alınan, yoksa programda son yapılandan sonraki. Günler haftanın gününe bağlı değildir, kaçan gün sırada bekler. Boş günün de sırası gelir */
  const siradaki = (s) => {
    const sec = s.tek.secili && s.tek.secili.id && planlar(s).find((p) => p.id === s.tek.secili.id && kurulu(p));
    if (sec) return sec;
    const l = program(s);
    const son = seanslar(s).filter((x) => x.p && l.some((p) => p.id === x.p)).pop();
    return l[((son ? l.findIndex((p) => p.id === son.p) : -1) + 1) % l.length];
  };
  /** Programın bu haftaki hâli: yapilan, o günün en son yapıldığı tarih ya da null */
  const haftaProgrami = (s, bugun) => {
    const bas = pazartesi(bugun);
    const l = seanslar(s).filter((x) => x.p && x.g >= bas && x.g <= bugun);
    return program(s).map((p) => ({ ...p, yapilan: p.id ? (l.filter((x) => x.p === p.id).pop() || { g: null }).g : null }));
  };
  const ayniSpor = (a, b) => a.spor === b.spor && (a.spor !== 'baska' || sporAdi(a) === sporAdi(b));
  /** Elle yazılan spor programdaki bir günün sporuysa o günün kimliği: bu hafta daha yapılmadıysa o gün yapılmış sayılır */
  const sporGunu = (s, x) => (haftaProgrami(s, x.g).find((p) => p.spor && !p.yapilan && ayniSpor({ spor: p.spor, ad: p.sporAd }, x)) || { id: null }).id;
  /** Bir hareketin yapıldığı günler, eskiden yeniye: { id, g, s } */
  const gecmis = (s, k) => seanslar(s).flatMap((x) => { const h = x.h.filter((y) => y.k === k); return h.length ? [{ id: x.id, g: x.g, s: h.flatMap((y) => y.s) }] : []; });
  /** O günün en iyisi: ağırlıklıda en ağır set ve o ağırlıktaki en çok tekrar, ötekilerde en çok tekrar ya da süre */
  const enIyi = (l) => l.reduce((a, x) => (x.kg > a.kg || (x.kg === a.kg && x.n > a.n) ? { kg: x.kg, n: x.n } : a), { kg: -1, n: 0 });
  /** Hedef son iki seferde, aynı ağırlıkla, her sette tuttu mu. Ağırlık ya da süre hedefi geçip arttıysa söylenmez */
  const tutturdu = (s, k) => {
    const h = hareket(s, k);
    const l = gecmis(s, k).slice(-2);
    if (l.length < 2) return false;
    const kg = l[0].s[0].kg;
    return l.every((x) => x.s.length >= h.set && x.s.every((y) => (h.tur === 'a' ? y.n >= h.hedef : y.n === h.hedef) && y.kg === kg));
  };
  /** Isınma setleri ayrı yazılır (seans.is), h gibidir: gelişime, set sayısına ve en iyiye girmez */
  const isinma = (x, k) => (yapilan(x && x.is).find((h) => h.k === k) || { s: [] }).s;
  /** Yapılacak setler: geçen sefer ne yapıldıysa o hazır gelir, eksik set sonuncusu gibidir. Geçen seferki ısınma başta durur */
  const hazirla = (s, k) => {
    const h = hareket(s, k);
    const son = gecmis(s, k).pop();
    return [
      ...(son ? isinma(s.seans[son.id], k).map((o) => ({ kg: o.kg, n: o.n, y: 0, i: 1 })) : []),
      ...Array.from({ length: Math.max(h.set, son ? son.s.length : 0) }, (_, i) => {
        const o = son && (son.s[i] || son.s[son.s.length - 1]);
        return { kg: o ? o.kg : 0, n: o ? o.n : h.hedef, y: 0 };
      }),
    ];
  };
  /** Süren antrenmanda şimdiye kadarkilerin hepsini geçen set: sırası, yoksa -1. Hareket ilk kez yapılıyorsa söylenmez */
  const rekor = (s, h) => {
    const l = gecmis(s, h.k);
    const olan = h.s.filter((x) => x.y && !x.i);
    if (!l.length || !olan.length) return -1;
    const [a, b] = [enIyi(l.flatMap((x) => x.s)), enIyi(olan)];
    return b.kg > a.kg || (b.kg === a.kg && b.n > a.n) ? h.s.findIndex((x) => x.y && !x.i && x.kg === b.kg && x.n === b.n) : -1;
  };
  /** Bu seansta artanlar: geçen seferle karşılaştırılır. tur: kg ya da n */
  const artanlar = (s, id) =>
    yapilan((s.seans[id] || {}).h).flatMap(({ k }) => {
      const l = gecmis(s, k);
      const i = l.findIndex((x) => x.id === id);
      if (i < 1) return [];
      const [a, b] = [enIyi(l[i - 1].s), enIyi(l[i].s)];
      if (b.kg > a.kg && a.kg > 0) return [{ k, tur: 'kg', a: a.kg, b: b.kg }];
      return b.kg === a.kg && b.n > a.n ? [{ k, tur: 'n', a: a.n, b: b.n }] : [];
    });
  /** Hareketin baştan bugüne en iyisi: her yapılan gün için bir sayı */
  const gidis = (s, k) => {
    const l = gecmis(s, k);
    const kilolu = turu(s, k) === 'a' && l.some((x) => enIyi(x.s).kg > 0);
    return { kilolu, l: l.map((x) => (kilolu ? enIyi(x.s).kg : enIyi(x.s).n)) };
  };
  /** "40 kg’dan 62,5 kg’a", değişmediyse yalnızca bugünkü */
  const aralik = (s, tur, kilolu, a, b) => {
    const br = birim(s);
    if (kilolu) return a === b || a <= 0 ? agirlik(s, b) : iki(br === 'lb' ? `${agirlik(s, a)}’den ${agirlik(s, b)}’ye` : `${agirlik(s, a)}’dan ${agirlik(s, b)}’a`, `${agirlik(s, a)} to ${agirlik(s, b)}`);
    if (tur === 's') {
      const dk = (n) => n >= 60 && n % 60 === 0;
      const yaz = (n) => (dk(n) ? iki(`${n / 60} dakika`, cogul(n / 60, 'minute')) : olcu('s', n));
      return a === b ? yaz(b) : iki(`${yaz(a)}${dk(a) ? 'dan' : 'den'} ${yaz(b)}ya`, `${yaz(a)} to ${yaz(b)}`).replace(/saniyeya$/, 'saniyeye');
    }
    return a === b ? olcu('t', b) : iki(`${olcu('t', a)}dan ${olcu('t', b)}a`, `${olcu('t', a)} to ${olcu('t', b)}`);
  };

  // ---- vücutta gelişim ----
  /** Hareketin çalıştırdığı yerler: { ana, yan }. Kişinin eklediği harekette kendi seçtiği yerler */
  const kaslari = (s, k) => (Hareketler.hazir(k) ? Hareketler.kas(k) : Hareketler.ayir((s.hareket[k] || {}).kas));
  const enCok = (d, k, v) => { d[k] = Math.max(d[k] || 0, v); };
  /** Bir günün ya da bütün programın çalıştırdığı yerler: 2 asıl, 1 yardımcı */
  const planKaslari = (s, l) => {
    const d = {};
    for (const p of l) {
      if (p.spor) { Hareketler.sporKas(p.spor).forEach((k) => enCok(d, k, 1)); continue; }
      for (const h of p.h) { const { ana, yan } = kaslari(s, h); ana.forEach((k) => enCok(d, k, 2)); yan.forEach((k) => enCok(d, k, 1)); }
    }
    return d;
  };
  /** Bundan çok artan hareket "çok güçlendi" sayılır: dörtte bir */
  const COK_ARTIS = 1.25;
  /**
   * Hareketin ilk gününden bugüne artışı. Bugün, son üç seferin en iyisidir: hafif geçen bir gün çizimi soldurmaz.
   * Ağırlık ve tekrar birlikte ölçülür (ağırlık x (1 + tekrar / 30)), yalnızca ağırlığı artırıp tekrarı yarıya indirmek "çok" sayılmaz.
   */
  const artis = (s, k) => {
    const hepsi = gecmis(s, k).map((x) => enIyi(x.s));
    const kilolu = turu(s, k) === 'a' && hepsi.some((x) => x.kg > 0);
    const l = kilolu ? hepsi.filter((x) => x.kg > 0) : hepsi;
    if (!l.length) return null;
    const [a, b] = [l[0], enIyi(l.slice(-3))];
    const guc = (x) => (kilolu ? x.kg * (1 + x.n / 30) : x.n);
    const oran = guc(b) / Math.max(1, guc(a));
    const artti = b.kg > a.kg || (b.kg === a.kg && b.n > a.n);
    return { a, b, kilolu, oran: artti ? oran : 1, duzey: !artti ? 1 : oran >= COK_ARTIS ? 3 : 2 };
  };
  /** Gelişim satırı: ağırlık değiştiyse ağırlık, yoksa tekrar ya da süre. Gelişim'de, hareketin geçmişinde ve vücutta aynıdır */
  const artisYazi = (s, k) => {
    const x = artis(s, k);
    if (!x) return '';
    return x.kilolu && x.a.kg !== x.b.kg ? aralik(s, 'a', true, x.a.kg, x.b.kg) : x.a.n !== x.b.n ? aralik(s, turu(s, k), false, x.a.n, x.b.n) : aralik(s, turu(s, k), x.kilolu, x.kilolu ? x.b.kg : x.b.n, x.kilolu ? x.b.kg : x.b.n);
  };
  /** Baştan beri: 1 çalıştı, 2 güçlendi, 3 çok güçlendi. Yardımcı çalışan yer yalnızca çalışmış sayılır */
  const gucKaslari = (s) => {
    const d = {};
    for (const k of yapilanHareketler(s)) { const { ana, yan } = kaslari(s, k); const z = artis(s, k).duzey; ana.forEach((x) => enCok(d, x, z)); yan.forEach((x) => enCok(d, x, 1)); }
    for (const x of seanslar(s)) if (x.spor) Hareketler.sporKas(x.spor).forEach((k) => enCok(d, k, 1));
    return d;
  };
  /**
   * Haftada iki gün kuralı (ACSM 2026, Dünya Sağlık Örgütü): her büyük bölge haftada en az iki gün çalışır.
   * Asıl çalıştığı gün bir, yalnızca yardımcı çalıştığı gün yarım sayılır. Başka spor da yarımdır: kuvvet çalışması yerine geçmez.
   */
  const SIK = 2;
  const sikligi = (s, gunler) => {
    const t = {};
    for (const l of gunler) {
      const d = {};
      for (const x of l) {
        if (x.spor) Hareketler.sporKas(x.spor).forEach((y) => enCok(d, y, 0.5));
        else for (const id of x.h) { const { ana, yan } = kaslari(s, id); ana.forEach((y) => enCok(d, y, 1)); yan.forEach((y) => enCok(d, y, 0.5)); }
      }
      for (const y of Object.keys(d)) t[y] = (t[y] || 0) + d[y];
    }
    return t;
  };
  /** Bölge -> bu hafta kaç gün çalıştı */
  const haftaSikligi = (s, bugun) => {
    const g = {};
    for (const x of haftaSeanslari(s, bugun)) (g[x.g] = g[x.g] || []).push({ spor: x.spor, h: x.h.map((h) => h.k) });
    return sikligi(s, Object.values(g));
  };
  /** Bölge -> program bir hafta yapılınca kaç gün çalışır */
  const programSikligi = (s) => sikligi(s, program(s).map((p) => [p]));
  /** Vücudun boyası: iki gün ve üstü tam renk, altı açık */
  const sikDuzey = (t) => Object.fromEntries(Object.keys(t).map((k) => [k, t[k] >= SIK ? 3 : t[k] >= 1 ? 2 : 1]));
  /** İki günü bulmayan büyük bölgeler, en az çalışan önde */
  const eksikler = (t) => Hareketler.BUYUK.filter((k) => !(t[k] >= SIK)).sort((a, b) => (t[a] || 0) - (t[b] || 0));
  const haftaSeanslari = (s, bugun) => seanslar(s).filter((x) => pazartesi(x.g) === pazartesi(bugun));
  /** Biten antrenman: 1 yardımcı çalıştı, 2 çalıştı, 3 geçen sefere göre güçlendi */
  const seansKaslari = (s, id) => {
    const d = {};
    const artan = new Set(artanlar(s, id).map((x) => x.k));
    for (const h of yapilan((s.seans[id] || {}).h)) { const { ana, yan } = kaslari(s, h.k); ana.forEach((k) => enCok(d, k, artan.has(h.k) ? 3 : 2)); yan.forEach((k) => enCok(d, k, 1)); }
    return d;
  };
  /** Dokunulan yerin satırları: [ad, yazı]. Asıl çalıştıranlar, yoksa yardımcılar, sonra sporlar. bugun verilirse yalnızca o hafta */
  const kasSatirlari = (s, kas, bugun = null) => {
    const l = bugun ? haftaSeanslari(s, bugun) : seanslar(s);
    const set = new Map();
    const spor = new Map();
    for (const x of l) {
      for (const h of x.h) set.set(h.k, (set.get(h.k) || 0) + h.s.length);
      if (x.spor && Hareketler.sporKas(x.spor).includes(kas)) spor.set(sporAdi(x), (spor.get(sporAdi(x)) || 0) + 1);
    }
    const hepsi = [...set.keys()];
    const bul = (ne) => hepsi.filter((k) => kaslari(s, k)[ne].includes(kas));
    const h = bul('ana').length ? bul('ana') : bul('yan');
    const sira = (k) => (bugun ? set.get(k) : artis(s, k).oran);
    return [...h.sort((a, b) => sira(b) - sira(a)).map((k) => [hareket(s, k).ad, bugun ? iki(`${set.get(k)} set`, cogul(set.get(k), 'set')) : artisYazi(s, k)]), ...[...spor].map(([ad, n]) => [ad, iki(`${n} kez`, cogul(n, 'time'))])];
  };
  /** En önde duracak yer: en çok güçlenen ya da bu hafta en çok çalışan */
  const onde = (s, d, bugun = null) => {
    const l = bugun ? haftaSeanslari(s, bugun).flatMap((x) => x.h) : [];
    const puan = (kas) => d[kas] * 1000 + (bugun ? l.filter((h) => kaslari(s, h.k).ana.includes(kas)).reduce((t, h) => t + h.s.length, 0) : Math.max(0, ...yapilanHareketler(s).filter((k) => kaslari(s, k).ana.includes(kas)).map((k) => Math.min(99, artis(s, k).oran))));
    return Hareketler.KASLAR.filter((k) => d[k]).sort((a, b) => puan(b) - puan(a))[0] || null;
  };
  /** Gelişim ekranı: antrenmandaki sırasıyla hareketler, sonra artık yapılmayanlar */
  const yapilanHareketler = (s) => {
    const olan = new Set(seanslar(s).flatMap((x) => x.h.map((h) => h.k)));
    return [...new Set([...planlar(s).flatMap((p) => p.h), ...olan])].filter((k) => olan.has(k));
  };
  /** "8 Nisan"daki satır: ağırlık değiştiyse aralığıyla */
  const seansYazi = (s, k, l) => {
    const kg = l.map((x) => x.kg).filter((x) => x > 0);
    const [a, b] = [Math.min(...kg), Math.max(...kg)];
    return { kg: turu(s, k) !== 'a' || !kg.length ? '' : a === b ? agirlik(s, b) : `${sayiYaz(goster(a, birim(s)))}–${agirlik(s, b)}`, n: l.map((x) => x.n).join(', ') };
  };

  // ---- başka sporlar ----
  const SPORLAR = ['hali', 'kosu', 'yuruyus', 'yuzme', 'bisiklet'];
  const sporAdi = (x) => {
    switch (x.spor) {
      case 'hali': return iki('Halı saha', 'Football');
      case 'kosu': return iki('Koşu', 'Running');
      case 'yuruyus': return iki('Yürüyüş', 'Walking');
      case 'yuzme': return iki('Yüzme', 'Swimming');
      case 'bisiklet': return iki('Bisiklet', 'Cycling');
      default: return x.ad || iki('Başka spor', 'Another sport');
    }
  };
  /** Aynı addaki sporlar bir satırdır: { ad, l: seanslar }, en son yapılan önde */
  const sporlar = (s) => {
    const t = new Map();
    for (const x of seanslar(s)) if (x.spor) t.set(sporAdi(x), [...(t.get(sporAdi(x)) || []), x]);
    return [...t].map(([ad, l]) => ({ ad, l })).sort((a, b) => { const [x, y] = [a, b].map((t) => t.l[t.l.length - 1].g + t.l[t.l.length - 1].id); return x < y ? 1 : x > y ? -1 : 0; });
  };

  // ---- günler ve halka ----
  const yapildi = (s, g) => Object.values(s.seans).some((x) => !x.sil && x.g === g);
  /** 1 yapıldı, 0 Günebakan'da kaldırıldı, null boş */
  const gunDurumu = (s, g) => {
    const e = s.gun[g] ? s.gun[g].d : null;
    return e === 0 ? 0 : yapildi(s, g) || e === 1 ? 1 : null;
  };
  const isaretliGunler = (s) => [...new Set([...Object.keys(s.gun), ...Object.values(s.seans).map((x) => x.g)])].filter((g) => gunDurumu(s, g) === 1).sort();
  /** Haftanın halkası, Günebakan'daki zincirle aynı (public/kitap/kayit.js, halka). Zincir yoksa hedef üç gün */
  const halka = (s, bugun) => {
    const p = pazartesi(bugun);
    const z = s.tek.zincir || {};
    const kapali = z.kapali || {};
    const ilk = z.bas && pazartesi(z.bas) === p ? z.bas : p;
    const gunler = Array.from({ length: 7 }, (_, i) => ekle(p, i));
    const acik = gunler.filter((g) => g >= ilk && !kapali[g]).length;
    const yapilanlar = gunler.filter((g) => gunDurumu(s, g) === 1);
    const sayilan = yapilanlar.filter((g) => kapali[g] !== 1).length;
    const hedef = Math.min(z.hafta || HAFTA, (z.donus && z.donus[p]) || 7, acik || sayilan);
    return { hedef, n: yapilanlar.length, sayilan, dolu: Math.min(sayilan, hedef), gunler: gunler.map((g) => (yapilanlar.includes(g) && kapali[g] !== 1 ? 1 : g >= ilk && !kapali[g] ? 0 : null)) };
  };
  /** Bağlı zincir başladı mı. Zincir yoksa hafta kendi başına sayılır */
  const basladi = (s, g) => !(s.tek.zincir && s.tek.zincir.bas > g);
  /** O gün zincire işlenir mi: iş günü zincirinde tatil, izin ve hafta sonu işlenmez */
  const islenir = (s, g) => !(s.tek.zincir && s.tek.zincir.kapali && s.tek.zincir.kapali[g] === 1);

  /** "2 antrenman, 1 halı saha". İkiden çok türde spor varsa kalanlar toplanır */
  const ozetle = (l) => {
    const n = l.filter((x) => !x.spor).length;
    const t = new Map();
    for (const x of l) if (x.spor) t.set(sporAdi(x), (t.get(sporAdi(x)) || 0) + 1);
    const ad = (a, k) => iki(`${k} ${a.toLocaleLowerCase('tr')}`, `${sayi(k)} ${a.toLocaleLowerCase('en')} ${k === 1 ? 'session' : 'sessions'}`);
    const cok = [...t].sort((a, b) => b[1] - a[1]);
    const sporu = cok.length <= 2 ? cok.map(([a, k]) => ad(a, k)) : [iki(`${cok.reduce((x, [, k]) => x + k, 0)} başka spor`, cogul(cok.reduce((x, [, k]) => x + k, 0), 'other session'))];
    return [n > 0 && iki(`${n} antrenman`, cogul(n, 'workout')), ...sporu].filter(Boolean).join(', ');
  };
  const topla = (s, anahtar) => {
    const t = {};
    // Kaydı silinen hafta boş yazıyla gider: hesaptaki özet birleştirilir, eksik anahtar eskisini silmez
    for (const x of Object.values(s.seans)) if (x.sil && gunMu(x.g)) t[anahtar(x.g)] = [];
    for (const x of seanslar(s)) (t[anahtar(x.g)] = t[anahtar(x.g)] || []).push(x);
    return Object.fromEntries(Object.keys(t).sort().map((h) => [h, ozetle(t[h])]));
  };
  /** Günebakan'daki halkanın altına yazılacak satır: pazartesi -> "2 antrenman, 1 halı saha" */
  const haftalar = (s) => topla(s, pazartesi);
  /** Günebakan'ın ay sayfası için. Hafta, pazartesisinin ayına sayılır */
  const aylar = (s) => topla(s, (g) => pazartesi(g).slice(0, 7));

  // ---- süren antrenman ----
  const acikSay = (a) => a.h.reduce((t, h) => ({ n: t.n + h.s.length, y: t.y + h.s.filter((x) => x.y).length }), { n: 0, y: 0 });
  /** Süren antrenmanın dakikası. Bitirmesi unutulduysa son setin olduğu an sayılır */
  const gecenDk = (a, an) => Math.max(1, Math.round((((a.son && an - a.son > 30 * 6e4) ? a.son : an) - a.b) / 6e4));
  /** Biten antrenmanın kaydı: yalnızca yapılan setler, ısınmalar ayrı */
  const bitir = (a, an) => {
    const al = (i) => yapilanYaz(a.h.map((h) => ({ k: h.k, s: h.s.filter((x) => x.y && !!x.i === i) })).filter((h) => h.s.length));
    const is = al(true);
    return { g: a.g, dk: Math.min(600, gecenDk(a, an)), p: a.p, h: al(false), ...(is && { is }) };
  };

  const Kayit = { haftaSeanslari, isinma, rekor, SIK, haftaSikligi, programSikligi, sikDuzey, eksikler, HAFTA, DINLEN, SPORLAR, bos, onar, agac, birlestir, ayni, ekle, fark, pazartesi, birim, goster, kiloYap, sayiYaz, agirlik, saat, sureYazi, hareket, olcu, planlar, planAdi, gunNo, gunSayisi, kurulu, gun, program, kenarda, acilacak, haftaProgrami, sporGunu, kaslari, planKaslari, artis, artisYazi, gucKaslari, seansKaslari, kasSatirlari, onde, yapilan, yapilanYaz, seanslar, setSayisi, sonSeans, siradaki, gecmis, enIyi, tutturdu, hazirla, artanlar, gidis, yapilanHareketler, seansYazi, sporAdi, sporlar, gunDurumu, isaretliGunler, halka, basladi, islenir, haftalar, aylar, acikSay, gecenDk, bitir };
  if (typeof module !== 'undefined' && module.exports) module.exports = Kayit;
  else kok.Kayit = Kayit;
})(typeof globalThis !== 'undefined' ? globalThis : this);
