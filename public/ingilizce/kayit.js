/* Kayıt biçimi ve iki cihazın kaydını birleştirme. Ekran bilmez, testleri ingilizce.test.ts içinde. */
(function (kok) {
  'use strict';
  const nesne = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
  const bos = () => ({ v: 2, girdi: false, uid: null, kelime: {}, hafta: {}, olcum: {}, ayar: { zincir: null, yavas: false, z: 0 }, bekleyen: [], gun: null });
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
      ayar: { ...b.ayar, ...(nesne(s.ayar) ? s.ayar : null) },
      bekleyen: Array.isArray(s.bekleyen) ? s.bekleyen : [],
      gun: nesne(s.gun) && Array.isArray(s.gun.kelime) ? s.gun : null,
    };
  };
  /** Hesaba giden kısım. Yarım kalan alıştırma cihazda kalır */
  const agac = (s) => ({ kelime: s.kelime, hafta: s.hafta, olcum: s.olcum, ayar: s.ayar });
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
    return { kelime: kat(a.kelime, b.kelime, yeniKelime), hafta: kat(a.hafta, b.hafta, yeniHafta), olcum: kat(a.olcum, b.olcum, (x) => x), ayar };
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
  const GUN = 864e5;
  /** Günebakan'da halkaya dokununca görünen satırlar: pazartesi -> o hafta yapılan dersler */
  const haftalar = (s, adlar) => {
    const h = {};
    for (const x of Object.values(s.hafta))
      (x.adim || []).forEach((g, i) => {
        const n = Date.parse(g + 'T00:00:00Z') / GUN;
        const p = new Date((n - ((n + 3) % 7)) * GUN).toISOString().slice(0, 10);
        (h[p] = h[p] || []).push(adlar[i] || `${i + 1}. ders`);
      });
    return Object.fromEntries(Object.entries(h).map(([p, l]) => [p, l.length === adlar.length ? `${l.length} dersin hepsi` : `Dersler: ${[...new Set(l)].join(', ')}`]));
  };
  const Kayit = { haftalar, bos, onar, agac, birlestir, ayni, tahmin, yanlislar };
  if (typeof module !== 'undefined' && module.exports) module.exports = Kayit;
  else kok.Kayit = Kayit;
})(typeof globalThis !== 'undefined' ? globalThis : this);
