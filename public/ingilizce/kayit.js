/* Kayıt biçimi ve iki cihazın kaydını birleştirme. Ekran bilmez, testleri ingilizce.test.ts içinde. */
(function (kok) {
  'use strict';
  const nesne = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
  const bos = () => ({ v: 2, girdi: false, uid: null, kelime: {}, hafta: {}, olcum: {}, sinav: {}, ayar: { zincir: null, yavas: false, seviye: null, z: 0 }, bekleyen: [], gun: null });
  /** Eski ya da bozuk kayıttan çalışan bir kayıt çıkarır */
  const onar = (s) => {
    const b = bos();
    if (!nesne(s)) return b;
    const hafta = nesne(s.hafta) ? { ...s.hafta } : {};
    // İlk sürümde tek hafta vardı ve adımları üst düzeyde dururdu
    if (Array.isArray(s.adim) && s.adim.length && !hafta['1']) hafta['1'] = { n: 0, adim: s.adim };
    return {
      ...b,
      girdi: s.girdi === true || Object.keys(s.kelime || {}).length > 0 || Object.keys(hafta).length > 0,
      uid: typeof s.uid === 'string' ? s.uid : null,
      kelime: nesne(s.kelime) ? s.kelime : {},
      hafta,
      olcum: nesne(s.olcum) ? s.olcum : {},
      sinav: nesne(s.sinav) ? s.sinav : {},
      ayar: { ...b.ayar, ...(nesne(s.ayar) ? s.ayar : null) },
      bekleyen: Array.isArray(s.bekleyen) ? s.bekleyen : [],
      // Seviyelerden önce yarım kalan ders A1'indir, adımların içi değiştiği için adım baştan açılır
      gun: nesne(s.gun) && Array.isArray(s.gun.kelime) ? (s.gun.s ? s.gun : { ...s.gun, s: 'A1', adimda: 0 }) : null,
    };
  };
  const SEVIYELER = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
  /** Haftanın kayıttaki adı. Seviyelerden önceki tek hafta '1' adıyla duruyordu, o A1'in ilk haftasıdır */
  const haftaAdi = (seviye, no = 1) => (seviye === 'A1' ? String(no) : `${seviye}-${no}`);
  /** Seçilen seviye. Seçmeden önce ders yapmış olan A1'dedir, hiç başlamamış olanda null */
  const seviye = (s) => (SEVIYELER.includes(s.ayar.seviye) ? s.ayar.seviye : (s.hafta['1'] && s.hafta['1'].adim.length) || Object.keys(s.kelime).length ? 'A1' : null);
  /** Hesaba giden kısım. Yarım kalan alıştırma cihazda kalır */
  const agac = (s) => ({ kelime: s.kelime, hafta: s.hafta, olcum: s.olcum, sinav: s.sinav, ayar: s.ayar });
  const yeniKelime = (a, b) => ((a.z || 0) !== (b.z || 0) ? ((a.z || 0) > (b.z || 0) ? a : b) : a.d >= b.d ? a : b);
  /** Baştan alınan hafta (n) kazanır, aynı turda ilerideki kazanır */
  const yeniHafta = (a, b) => ((a.n || 0) !== (b.n || 0) ? ((a.n || 0) > (b.n || 0) ? a : b) : a.adim.length >= b.adim.length ? a : b);
  const kat = (a, b, sec) => {
    const o = { ...a };
    for (const k of Object.keys(b || {})) o[k] = o[k] ? sec(o[k], b[k]) : b[k];
    return o;
  };
  /** Sıra fark etmez, tekrar birleştirmek sonucu değiştirmez */
  const birlestir = (a, b) => {
    if (!nesne(b)) return a;
    const ayar = nesne(b.ayar) && (b.ayar.z || 0) > (a.ayar.z || 0) ? b.ayar : a.ayar;
    return { kelime: kat(a.kelime, b.kelime, yeniKelime), hafta: kat(a.hafta, b.hafta, yeniHafta), olcum: kat(a.olcum, b.olcum, (x) => x), sinav: kat(a.sinav || {}, b.sinav, (x, y) => ((x.z || 0) >= (y.z || 0) ? x : y)), ayar };
  };
  const sirali = (v) => (Array.isArray(v) ? v.map(sirali) : nesne(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sirali(v[k])])) : v);
  const ayni = (a, b) => JSON.stringify(sirali(a)) === JSON.stringify(sirali(b));
  /** Bilinen kelime tahmini. Tahminle tutturulanlar düşülür: üç yanlış bir doğruyu götürür. cevap: [dilim, 'dogru'|'yanlis'|'bos'] */
  const tahmin = (cevaplar, dilimBoyu, dilimSoru) => {
    const d = {};
    cevaplar.forEach(([k, c]) => {
      d[k] = d[k] || 0;
      if (c === 'dogru') d[k] += 1;
      else if (c === 'yanlis') d[k] -= 1 / 3;
    });
    const t = Object.values(d).reduce((x, y) => x + (Math.max(0, y) / dilimSoru) * dilimBoyu, 0);
    return Math.round(t / 50) * 50;
  };
  /** Sorunun yanlış şıkları: önce günün, sonra öğrenilmiş, en son öteki kelimeler. `uyar` listesindekiler boşluğa da uyduğu için sorulmaz */
  const yanlislar = (w, gun, bildigi, hepsi, uyar, karis) => {
    const olur = (x) => x !== w && !uyar.includes(x);
    return [...new Set([...karis(gun), ...karis(bildigi), ...karis(hepsi)])].filter(olur).slice(0, 3);
  };

  // ---- seviye testi ----
  // Her sorunun zorluğu seviyesidir (A1 0, C2 5). Kişinin yeri -1 ile 6 arasında bir sayı olarak tahmin edilir:
  // her cevap bütün olası yerlerin ağırlığını değiştirir, sıradaki soru o anki tahmine en yakın seviyeden gelir.
  const YER = Array.from({ length: 29 }, (_, i) => -1 + i * 0.25);
  const SINAV_EN_COK = 24;
  const SINAV_EN_AZ = 12;
  const TURLER = ['kelime', 'bosluk', 'dinle'];
  const SANS = { kelime: 1 / 4, bosluk: 1 / 3, dinle: 1 / 3 };
  /** cevaplar: [{ s: 0-5, t: tür, c: 'dogru' | 'yanlis' | 'bos' }] -> { orta, sapma } */
  const yer = (cevaplar, duz = false) => {
    let w = YER.map((a) => (duz ? 1 : Math.exp(-((a - 1.5) ** 2) / 12.5)));
    for (const { s, t, c } of cevaplar) {
      w = w.map((x, i) => {
        const bilir = 1 / (1 + Math.exp(-2.2 * (YER[i] - s)));
        // "Bilmiyorum" diyen tahmin etmemiştir, şans payı düşülmez
        if (c === 'bos') return x * Math.max(0.02, 1 - bilir);
        const p = Math.min(0.97, SANS[t] + (1 - SANS[t]) * bilir);
        return x * (c === 'dogru' ? p : 1 - p);
      });
      const top = w.reduce((a, b) => a + b, 0);
      w = w.map((x) => x / top);
    }
    const top = w.reduce((a, b) => a + b, 0);
    const orta = w.reduce((a, x, i) => a + x * YER[i], 0) / top;
    return { orta, sapma: Math.sqrt(w.reduce((a, x, i) => a + x * (YER[i] - orta) ** 2, 0) / top) };
  };
  /** Rahat yapabildiği en yüksek seviye. Emin olunmayan yerde alttaki seçilir */
  const seviyeBul = (cevaplar) => SEVIYELER[Math.max(0, Math.min(5, Math.floor(yer(cevaplar).orta - 0.35)))];
  /** Sıradaki soru: { s, t, i } ya da test bittiyse null. havuz: { A1: { kelime: [...], ... } } */
  const siradaki = (cevaplar, havuz) => {
    const { orta, sapma } = yer(cevaplar);
    if (cevaplar.length >= SINAV_EN_COK || (cevaplar.length >= SINAV_EN_AZ && sapma < 0.42)) return null;
    const kalan = (s, t) => havuz[SEVIYELER[s]][t].map((_, i) => i).filter((i) => !cevaplar.some((c) => c.s === s && c.t === t && c.i === i));
    const say = (t) => cevaplar.filter((c) => c.t === t).length;
    const turler = [...TURLER].sort((a, b) => say(a) - say(b));
    // İlk sorular A2'den başlar, kimse zor soruyla karşılanmaz
    // Tek cevapla iki seviye birden atlanmaz
    const son = cevaplar.length ? cevaplar[cevaplar.length - 1].s : 1;
    const hedef = cevaplar.length ? Math.max(0, son - 1, Math.min(5, son + 1, Math.round(orta))) : 1;
    const seviyeler = [0, 1, 2, 3, 4, 5].sort((a, b) => Math.abs(a - hedef) - Math.abs(b - hedef) || a - b).slice(0, 3);
    for (const s of seviyeler) for (const t of turler) if (kalan(s, t).length) return { s, t, i: kalan(s, t)[0] };
    return null;
  };
  /** Sonuç ekranındaki çubuklar: her tür kendi cevaplarından, 0 ile 1 arası */
  const turPuani = (cevaplar) => Object.fromEntries(TURLER.map((t) => [t, Math.round(Math.max(0.04, Math.min(1, (yer(cevaplar.filter((c) => c.t === t), true).orta + 0.5) / 6)) * 100) / 100]));

  const GUN = 864e5;
  const pazartesi = (g) => {
    const n = Date.parse(g + 'T00:00:00Z') / GUN;
    return new Date((n - ((n + 3) % 7)) * GUN).toISOString().slice(0, 10);
  };
  /** Bütün seviyelerde bir adım bitirilen günler. once: baştan alınan dersin günleri */
  const calisilan = (s) => [...new Set(Object.values(s.hafta).flatMap((h) => [...(h.once || []), ...(h.adim || [])]))].sort();
  /** Haftanın halkası, Günebakan'daki zincirle aynı: pazartesi başlar, hedef kadar parça. Zincir yoksa hedef beş gün.
   *  İş günü zincirinde hafta sonu, tatil ve izin sayılmaz. n: bu hafta yapılan gün, sayilan: zincire de sayılanı. Hedef 0 ise hafta dinleniyor */
  const halka = (s, gun) => {
    const p = pazartesi(gun);
    const z = s.ayar.zincir || {};
    const kapali = z.kapali || {};
    const ilk = z.bas && pazartesi(z.bas) === p ? z.bas : p;
    const acik = Array.from({ length: 7 }, (_, i) => new Date(Date.parse(p) + i * GUN).toISOString().slice(0, 10)).filter((g) => g >= ilk && !kapali[g]).length;
    const yapilan = calisilan(s).filter((g) => pazartesi(g) === p);
    const sayilan = yapilan.filter((g) => kapali[g] !== 1).length;
    const hedef = Math.min(z.hafta || 5, acik || sayilan);
    return { hedef, n: yapilan.length, sayilan, dolu: Math.min(sayilan, hedef) };
  };
  /** O gün zincire işlenir mi: iş günü zincirinde tatil, izin ve hafta sonu işlenmez */
  const islenir = (s, g) => !(s.ayar.zincir && s.ayar.zincir.kapali && s.ayar.zincir.kapali[g] === 1);
  /** Günebakan'da halkaya dokununca görünen satırlar: pazartesi -> o hafta yapılan dersler */
  const haftalar = (s, adlar) => {
    const h = {};
    for (const x of Object.values(s.hafta))
      (x.adim || []).forEach((g, i) => {
        const p = pazartesi(g);
        (h[p] = h[p] || []).push(adlar[i] || `${i + 1}. ders`);
      });
    return Object.fromEntries(Object.entries(h).map(([p, l]) => [p, l.length === adlar.length ? `${l.length} dersin hepsi` : `Dersler: ${[...new Set(l)].join(', ')}`]));
  };
  /** Günebakan'ın ay sayfası için: ay -> "11 ders". Hafta, pazartesisinin ayına sayılır */
  const aylar = (s) => {
    const h = {};
    for (const x of Object.values(s.hafta)) for (const g of [...(x.once || []), ...(x.adim || [])]) { const p = pazartesi(g).slice(0, 7); h[p] = (h[p] || 0) + 1; }
    return Object.fromEntries(Object.entries(h).map(([p, n]) => [p, `${n} ders`]));
  };
  /** Günebakan'da halkaya takılan iz: pazartesi -> bitirilen ders. adi: haftanın kayıttaki adından görünen adı. Baştan alınan dersin ilk bitişi de durur */
  const izler = (s, adi, boy) => {
    const h = {};
    for (const [k, x] of Object.entries(s.hafta)) {
      const once = x.n > 0 && x.once && x.once.length ? [...x.once].sort().pop() : null;
      for (const g of [once, (x.adim || [])[boy - 1]]) if (g && adi(k)) h[pazartesi(g)] = `“${adi(k)}” dersi bitti`;
    }
    return h;
  };
  const Kayit = { SEVIYELER, SINAV_EN_COK, haftaAdi, seviye, yer, seviyeBul, siradaki, turPuani, haftalar, aylar, izler, pazartesi, calisilan, halka, islenir, bos, onar, agac, birlestir, ayni, tahmin, yanlislar };
  if (typeof module !== 'undefined' && module.exports) module.exports = Kayit;
  else kok.Kayit = Kayit;
})(typeof globalThis !== 'undefined' ? globalThis : this);
