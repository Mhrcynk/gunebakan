/* Sayfa Arası: kayıt biçimi, hesaplar ve iki cihazın kaydını birleştirme. Ekran bilmez, testleri kitap.test.ts içinde. */
(function (kok) {
  'use strict';
  const nesne = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
  const GUN = 864e5;
  const say = (g) => Math.round(Date.parse(g + 'T00:00:00Z') / GUN);
  const ekle = (g, n) => new Date((say(g) + n) * GUN).toISOString().slice(0, 10);
  const fark = (a, b) => say(b) - say(a);
  const pazartesi = (g) => ekle(g, -((say(g) + 3) % 7));

  /** Hesaba giden kısımlar. Hepsi anahtar -> { ..., z } biçimindedir, z son değişme anıdır */
  const ALANLAR = ['tek', 'kitap', 'okuma', 'gun', 'alinti'];
  const bos = () => ({
    v: 1,
    girdi: false,
    uid: null,
    /** Tek kayıtlar: zincir { id, ad, hafta, bas, kapali }, secili { id } */
    tek: {},
    /** Kimlik -> { ad, yazar, sayfa, durum, ilk, bas, son, hedef, sil }: son sayfası, rafı, başlangıç sayfası ve günü, bittiği gün, bitsin denen gün */
    kitap: {},
    /** Kimlik -> { k, g, s, dk, satir, sil }: kitap, gün, varılan sayfa, dakika, yarına bir satır */
    okuma: {},
    /** Günebakan'da elle yapılan değişiklik: gün -> { d }. 1 okuma kaydı olmadan işaretlendi, 0 oradan kaldırıldı */
    gun: {},
    /** Kimlik -> { k, m, s, g, goz, sil }: cümle, sayfa (0 ise kitaptan kalan cümle), kaç kez geri geldi */
    alinti: {},
    /** Yalnızca bu cihazda: çalışan süre { k, b, top }, Günebakan'a gidecek günler ve satır, orada bilinen günler */
    sure: null,
    bekleyen: {},
    satir: null,
    bilinen: null,
  });
  const onar = (s) => {
    const b = bos();
    if (!nesne(s)) return b;
    const o = { ...b, girdi: s.girdi === true, uid: typeof s.uid === 'string' ? s.uid : null };
    for (const a of ALANLAR) if (nesne(s[a])) o[a] = Object.fromEntries(Object.entries(s[a]).filter(([, v]) => nesne(v)));
    if (nesne(s.bekleyen)) o.bekleyen = { ...s.bekleyen };
    if (nesne(s.bilinen)) o.bilinen = { ...s.bilinen };
    if (nesne(s.satir) && s.satir.g) o.satir = s.satir;
    if (nesne(s.sure) && s.sure.k) o.sure = s.sure;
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

  // ---- raf ----
  const kitaplar = (s, durum) =>
    Object.entries(s.kitap)
      .filter(([, k]) => !k.sil && k.ad && (!durum || k.durum === durum))
      .map(([id, k]) => ({ id, ...k }))
      .sort((a, b) => (durum === 'bitti' ? ((a.son || '') !== (b.son || '') ? ((a.son || '') < (b.son || '') ? -1 : 1) : a.id < b.id ? -1 : 1) : a.id < b.id ? -1 : 1));
  /** Bir kitabın okumaları, eskiden yeniye. Her birine o oturumda okunan sayfa (n) eklenir */
  const okumalar = (s, id) => {
    const k = s.kitap[id];
    let once = k ? k.ilk || 0 : 0;
    return Object.entries(s.okuma)
      .filter(([, o]) => o.k === id && !o.sil)
      .map(([kim, o]) => ({ id: kim, ...o }))
      .sort((a, b) => (a.g !== b.g ? (a.g < b.g ? -1 : 1) : a.id < b.id ? -1 : 1))
      .map((o) => {
        // Geriye dönülmüşse okunan sayfa eksiye düşmez, yer yine düzelir
        const n = Math.max(0, o.s - once);
        once = o.s;
        return { ...o, n };
      });
  };
  const yer = (s, id) => {
    const l = okumalar(s, id);
    return l.length ? l[l.length - 1].s : (s.kitap[id] && s.kitap[id].ilk) || 0;
  };
  const kalan = (s, id) => Math.max(0, s.kitap[id].sayfa - yer(s, id));
  const dakika = (s, id) => okumalar(s, id).reduce((t, o) => t + (o.dk || 0), 0);
  /** Açılan kitap: seçilen, yoksa en son okunan, yoksa ilk eklenen */
  const secili = (s) => {
    const l = kitaplar(s, 'okuyorum');
    if (!l.length) return null;
    const sec = s.tek.secili && l.find((k) => k.id === s.tek.secili.id);
    if (sec) return sec.id;
    const son = (id) => { const o = okumalar(s, id); return o.length ? o[o.length - 1].g + o[o.length - 1].id : ''; };
    return l.reduce((a, b) => (son(b.id) > son(a.id) ? b : a)).id;
  };
  /** Geçen sefer yazılan satır: yalnızca son okumanınki */
  const gecenSatir = (s, id) => {
    const l = okumalar(s, id);
    return l.length ? l[l.length - 1].satir || '' : '';
  };

  // ---- günler ve halka ----
  const okunan = (s, g) => Object.values(s.okuma).some((o) => !o.sil && o.g === g && s.kitap[o.k] && !s.kitap[o.k].sil);
  /** 1 okundu, 0 Günebakan'da kaldırıldı, null boş */
  const gunDurumu = (s, g) => {
    const e = s.gun[g] ? s.gun[g].d : null;
    return e === 0 ? 0 : okunan(s, g) || e === 1 ? 1 : null;
  };
  const isaretliGunler = (s) => [...new Set([...Object.keys(s.gun), ...Object.values(s.okuma).map((o) => o.g)])].filter((g) => gunDurumu(s, g) === 1).sort();
  /** Haftanın halkası, Günebakan'daki zincirle aynı: pazartesi başlar, hedef kadar parça. Zincir yoksa hedef beş gün.
   *  İş günü zincirinde hafta sonu, tatil ve izin sayılmaz. n: bu hafta yapılan gün, sayilan: zincire de sayılanı. Hedef 0 ise hafta dinleniyor */
  const halka = (s, bugun) => {
    const p = pazartesi(bugun);
    const z = s.tek.zincir || {};
    const kapali = z.kapali || {};
    const ilk = z.bas && pazartesi(z.bas) === p ? z.bas : p;
    const gunler = Array.from({ length: 7 }, (_, i) => ekle(p, i));
    const acik = gunler.filter((g) => g >= ilk && !kapali[g]).length;
    const yapilan = gunler.filter((g) => gunDurumu(s, g) === 1);
    const sayilan = yapilan.filter((g) => kapali[g] !== 1).length;
    const hedef = Math.min(z.hafta || 5, acik || sayilan);
    return { hedef, n: yapilan.length, sayilan, dolu: Math.min(sayilan, hedef) };
  };
  /** O gün zincire işlenir mi: iş günü zincirinde tatil, izin ve hafta sonu işlenmez */
  const islenir = (s, g) => !(s.tek.zincir && s.tek.zincir.kapali && s.tek.zincir.kapali[g] === 1);
  const sureYazi = (dk) => {
    const t = Math.round(dk);
    return t < 60 ? `${t} dk` : t % 60 ? `${Math.floor(t / 60)} sa ${t % 60} dk` : `${t / 60} sa`;
  };
  /** Günebakan'daki halkanın altına yazılacak satır: pazartesi -> "61 sayfa, 1 sa 35 dk" */
  const haftalar = (s) => {
    const t = {};
    for (const k of kitaplar(s))
      for (const o of okumalar(s, k.id)) {
        const h = (t[pazartesi(o.g)] = t[pazartesi(o.g)] || { n: 0, dk: 0 });
        h.n += o.n;
        h.dk += o.dk || 0;
      }
    return Object.fromEntries(Object.keys(t).sort().map((h) => [h, [t[h].n > 0 && `${t[h].n} sayfa`, t[h].dk > 0 && sureYazi(t[h].dk)].filter(Boolean).join(', ')]).filter(([, y]) => y));
  };
  /** Günebakan'ın ay sayfası için: ay -> "412 sayfa, bir kitap bitti". Hafta, pazartesisinin ayına sayılır */
  const aylar = (s) => {
    const t = {};
    const ay = (g) => (t[pazartesi(g).slice(0, 7)] = t[pazartesi(g).slice(0, 7)] || { n: 0, son: 0 });
    for (const k of kitaplar(s)) {
      for (const o of okumalar(s, k.id)) ay(o.g).n += o.n;
      if (k.durum === 'bitti' && k.son) ay(k.son).son += 1;
    }
    return Object.fromEntries(Object.keys(t).sort().map((h) => [h, [t[h].n > 0 && `${t[h].n} sayfa`, t[h].son > 0 && `${t[h].son === 1 ? 'bir' : t[h].son} kitap bitti`].filter(Boolean).join(', ')]).filter(([, y]) => y));
  };

  // ---- bitiş günü ----
  const PENCERE = 21;
  /** Bu hızla hangi gün biter. İki ayrı gün okunmadan hız bilinmez. Son üç haftaya bakar, ara verilen günler hızı düşürür */
  const bitis = (s, id, bugun) => {
    const l = okumalar(s, id);
    const n = kalan(s, id);
    if (!n || new Set(l.filter((o) => o.n > 0).map((o) => o.g)).size < 2) return null;
    // Bugün daha okunmadıysa bugün hesaba girmez, yine de okunabilecek günlerdendir
    const son = l.some((o) => o.g === bugun) ? bugun : ekle(bugun, -1);
    const bas = [l[0].g, s.kitap[id].bas || l[0].g].sort()[0];
    const ilk = fark(bas, son) >= PENCERE ? ekle(son, 1 - PENCERE) : bas;
    const okundu = l.filter((o) => o.g >= ilk && o.g <= son).reduce((t, o) => t + o.n, 0);
    if (!okundu) return null;
    const gun = Math.ceil((n * (fark(ilk, son) + 1)) / okundu - 1e-9);
    return gun > 366 ? null : ekle(son, gun);
  };
  /** "Şu gün bitsin" denirse günde kaç sayfa: haftalık hedefle okunursa ve her gün okunursa */
  const gunluk = (s, id, hedefGun, bugun) => {
    const n = kalan(s, id);
    const ilk = gunDurumu(s, bugun) === 1 ? ekle(bugun, 1) : bugun;
    const gun = fark(ilk, hedefGun) + 1;
    if (gun < 1 || !n) return null;
    const bu = halka(s, bugun);
    const kapali = (s.tek.zincir && s.tek.zincir.kapali) || null;
    // Tatil ya da izin olan hafta kısalsa da söylenen sayı zincirin kendi düzenidir
    const hafta = kapali ? s.tek.zincir.hafta || 5 : bu.hedef;
    let sefer = 0;
    for (let p = pazartesi(ilk); p <= hedefGun; p = ekle(p, 7)) {
      const a = p < ilk ? ilk : p;
      const z = ekle(p, 6) > hedefGun ? hedefGun : ekle(p, 6);
      let acik = 0;
      for (let g = a; g <= z; g = ekle(g, 1)) if (!kapali || !kapali[g]) acik++;
      const kaldi = p <= bugun ? Math.max(0, bu.hedef - bu.sayilan) : (s.tek.zincir && s.tek.zincir.hafta) || 5;
      sefer += Math.min(acik, kaldi);
    }
    return { her: Math.ceil(n / gun), hafta: Math.ceil(n / Math.max(1, sefer)), kac: hafta };
  };

  // ---- alıntılar ----
  const alintilar = (s, id) =>
    Object.entries(s.alinti)
      .filter(([, a]) => !a.sil && a.m && (!id || a.k === id))
      .map(([kim, a]) => ({ id: kim, ...a }))
      .sort((a, b) => (a.s || 1e9) - (b.s || 1e9) || (a.id < b.id ? -1 : 1));
  const DONUS = [7, 30];
  /** Kitap bittikten bir hafta ve bir ay sonra geri gelecek cümle. Günde bir tane */
  const donen = (s, bugun) => {
    if (alintilar(s).some((a) => a.son === bugun)) return null;
    for (const a of alintilar(s)) {
      const k = s.kitap[a.k];
      if (!k || k.sil || k.durum !== 'bitti' || !k.son) continue;
      const kez = DONUS.filter((n) => fark(k.son, bugun) >= n).length;
      if (kez > (a.goz || 0)) return { ...a, kitap: k.ad, kez };
    }
    return null;
  };

  // ---- kitap araması ----
  const duz = (t) => String(t || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const latin = (t) => /\p{Script=Latin}/u.test(t) && !/[^\p{Script=Latin}\p{M}\p{P}\p{Z}]/u.test(t);
  /** Yazar adı başka alfabeyleyse Latin harfli yazılışı seçilir: Türkçesi, yoksa ilk tam ad */
  const yazarAdi = (d) => {
    const ad = (d.author_name || [])[0] || '';
    if (!ad || latin(ad)) return ad;
    const l = (d.author_alternative_name || []).filter((x) => latin(x) && !/[,?[\]]|\.\s*\./.test(x) && /\p{L}{2,}.* \p{L}{2,}/u.test(x));
    return l.find((x) => /[ğışİ]/.test(x)) || l[0] || ad;
  };
  /** Open Library cevabını sadeleştirir: baskı adı aranana benziyorsa o yazılır, aynı kitaplar birleşir, sayfası bilinen öne gelir */
  const sonuclar = (cevap, aranan) => {
    const l = [];
    const ara = duz(aranan).split(' ').filter(Boolean);
    const puan = (t) => ara.filter((x) => duz(t).includes(x)).length;
    for (const d of (cevap && cevap.docs) || []) {
      if (!d.title) continue;
      const b = d.editions && d.editions.docs && d.editions.docs[0];
      const ad = b && b.title && puan(b.title) > puan(d.title) ? b.title : d.title;
      const k = { ad: ad.slice(0, 120), yazar: yazarAdi(d).slice(0, 80), sayfa: Math.round((b && b.number_of_pages) || d.number_of_pages_median || 0) };
      const es = l.find((x) => duz(x.ad) === duz(k.ad) && duz(x.yazar) === duz(k.yazar) && (!x.sayfa || !k.sayfa || x.sayfa === k.sayfa));
      if (es) {
        if (!es.sayfa) es.sayfa = k.sayfa;
      } else l.push(k);
    }
    return l.map((k, i) => [k, i]).sort((a, b) => Number(!a[0].sayfa) - Number(!b[0].sayfa) || a[1] - b[1]).map(([k]) => k).slice(0, 8);
  };
  /** 10 ya da 13 haneliyse ISBN sayılır */
  const isbn = (t) => { const x = String(t).replace(/[\s-]/g, ''); return /^(\d{13}|\d{9}[\dXx])$/.test(x) ? x.toUpperCase() : null; };

  /** Günebakan'da halkaya takılan iz: pazartesi -> o hafta biten kitap */
  const izler = (s) => {
    const t = {};
    for (const k of kitaplar(s, 'bitti')) if (k.son) (t[pazartesi(k.son)] = t[pazartesi(k.son)] || []).push(k.ad);
    return Object.fromEntries(Object.entries(t).map(([h, l]) => [h, `${l.length > 2 ? `${l.length} kitap` : l.join(' ve ')} bitti`]));
  };
  const Kayit = { bos, onar, agac, birlestir, ayni, ekle, fark, pazartesi, kitaplar, okumalar, yer, kalan, dakika, secili, gecenSatir, gunDurumu, isaretliGunler, halka, islenir, sureYazi, haftalar, aylar, izler, bitis, gunluk, alintilar, donen, sonuclar, isbn };
  if (typeof module !== 'undefined' && module.exports) module.exports = Kayit;
  else kok.Kayit = Kayit;
})(typeof globalThis !== 'undefined' ? globalThis : this);
