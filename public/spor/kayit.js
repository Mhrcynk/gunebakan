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
    /** Tek kayıtlar: zincir { id, ad, hafta, bas, kapali }, ayar { dinlen, ses, ekran, birim }, secili { id }: Düzenle'de seçilen antrenman */
    tek: {},
    /** Kimlik -> { ad, tur, set, hedef, dinlen, artis, not }: hazır listedekinin adı yazılmaz (hareketler.js), kimliği listedeki kimliktir */
    hareket: {},
    /** Kimlik -> { ad, h, s, sil }: antrenman. h hareketlerin sırası "squat kurek", s kaçıncı olduğu, ad yalnızca değiştirildiyse */
    plan: {},
    /** Kimlik -> { g, dk, p, h, not, sil } salon, { g, dk, spor, ad, sil } başka spor. h yapılan setler: "squat:60x8,60x8;plank:0x45" */
    seans: {},
    /** Günebakan'da elle yapılan değişiklik: gün -> { d }. 1 kayıt olmadan işaretlendi, 0 oradan kaldırıldı */
    gun: {},
    /** Yalnızca bu cihazda: süren antrenman { p, g, b, son, h: [{ k, s: [{ kg, n, y }] }], din, say }, Günebakan'a gidecek günler, orada bilinen günler */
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

  // ---- antrenmanlar (plan) ----
  const planlar = (s) =>
    Object.entries(s.plan)
      .filter(([, p]) => !p.sil)
      .map(([id, p]) => ({ id, ...p, h: (typeof p.h === 'string' ? p.h : '').split(' ').filter(Boolean) }))
      .sort((a, b) => (a.s || 0) - (b.s || 0) || (a.id < b.id ? -1 : 1))
      .map((p, i) => ({ ...p, no: i + 1 }));
  const planAdi = (s, id) => {
    const p = planlar(s).find((x) => x.id === id);
    return !p ? iki('Antrenman', 'Workout') : p.ad || iki(`${p.no}. antrenman`, `Workout ${p.no}`);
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
  /** Sıradaki antrenman: seçilen, yoksa son yapılandan sonraki. Hareketi olmayan, başkası varken sıraya girmez */
  const siradaki = (s) => {
    const hepsi = planlar(s);
    const dolu = hepsi.filter((p) => p.h.length);
    const l = dolu.length ? dolu : hepsi;
    if (!l.length) return null;
    const son = seanslar(s).filter((x) => x.p && !x.spor).pop();
    const sec = s.tek.secili && l.find((p) => p.id === s.tek.secili.id);
    if (sec) return sec.id;
    const i = son ? l.findIndex((p) => p.id === son.p) : -1;
    return l[(i + 1) % l.length].id;
  };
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
  /** Yapılacak setler: geçen sefer ne yapıldıysa o hazır gelir, eksik set sonuncusu gibidir */
  const hazirla = (s, k) => {
    const h = hareket(s, k);
    const son = gecmis(s, k).pop();
    return Array.from({ length: h.set }, (_, i) => {
      const o = son && (son.s[i] || son.s[son.s.length - 1]);
      return { kg: o ? o.kg : 0, n: o ? o.n : h.hedef, y: 0 };
    });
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
  const gidisYazi = (s, k) => {
    const { kilolu, l } = gidis(s, k);
    if (!l.length) return '';
    const tur = turu(s, k);
    const [a, b] = [l[0], l[l.length - 1]];
    const br = birim(s);
    if (kilolu) return a === b || a <= 0 ? agirlik(s, b) : iki(br === 'lb' ? `${agirlik(s, a)}’den ${agirlik(s, b)}’ye` : `${agirlik(s, a)}’dan ${agirlik(s, b)}’a`, `${agirlik(s, a)} to ${agirlik(s, b)}`);
    if (tur === 's') {
      const dk = (n) => n >= 60 && n % 60 === 0;
      const yaz = (n) => (dk(n) ? iki(`${n / 60} dakika`, cogul(n / 60, 'minute')) : olcu('s', n));
      return a === b ? yaz(b) : iki(`${yaz(a)}${dk(a) ? 'dan' : 'den'} ${yaz(b)}ya`, `${yaz(a)} to ${yaz(b)}`).replace(/saniyeya$/, 'saniyeye');
    }
    return a === b ? olcu('t', b) : iki(`${olcu('t', a)}dan ${olcu('t', b)}a`, `${olcu('t', a)} to ${olcu('t', b)}`);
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
  /** Biten antrenmanın kaydı: yalnızca yapılan setler */
  const bitir = (a, an) => ({ g: a.g, dk: Math.min(600, gecenDk(a, an)), p: a.p, h: yapilanYaz(a.h.map((h) => ({ k: h.k, s: h.s.filter((x) => x.y) })).filter((h) => h.s.length)) });

  const Kayit = { HAFTA, DINLEN, SPORLAR, bos, onar, agac, birlestir, ayni, ekle, fark, pazartesi, birim, goster, kiloYap, sayiYaz, agirlik, saat, sureYazi, hareket, olcu, planlar, planAdi, yapilan, yapilanYaz, seanslar, setSayisi, sonSeans, siradaki, gecmis, enIyi, tutturdu, hazirla, artanlar, gidis, gidisYazi, yapilanHareketler, seansYazi, sporAdi, sporlar, gunDurumu, isaretliGunler, halka, basladi, islenir, haftalar, aylar, acikSay, gecenDk, bitir };
  if (typeof module !== 'undefined' && module.exports) module.exports = Kayit;
  else kok.Kayit = Kayit;
})(typeof globalThis !== 'undefined' ? globalThis : this);
