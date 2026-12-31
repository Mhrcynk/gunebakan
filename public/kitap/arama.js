/* Sayfa Arası: kitap araması. İki açık kaynağa birden sorar, cevapları tek listede birleştirir. Ekran bilmez, testi kitap-arama.test.ts.
   Open Library baskıları (sayfa sayısı, dil), Inventaire bilinen kitapların Türkçe adını ve yazarını verir. */
(function (kok) {
  'use strict';
  // Sayfada Dock'tan, testlerde dosyadan gelir
  const { dil, iki } = typeof Dock === 'undefined' ? require('../../ortak/dil.js') : Dock;
  const duz = (t) => String(t || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const kelimeler = (t) => duz(t).split(' ').filter(Boolean);

  // ---- dil ----
  /** Kaynaktaki dil kodu -> bizim kod */
  const KOD = { tur: 'tr', ota: 'ota', eng: 'en', ger: 'de', deu: 'de', fre: 'fr', fra: 'fr', spa: 'es', ita: 'it', por: 'pt', rus: 'ru', ara: 'ar', per: 'fa', fas: 'fa', dut: 'nl', nld: 'nl', gre: 'el', ell: 'el', pol: 'pl', swe: 'sv', dan: 'da', nor: 'no', fin: 'fi', jpn: 'ja', chi: 'zh', zho: 'zh', kor: 'ko', heb: 'he', hun: 'hu', cze: 'cs', ces: 'cs', rum: 'ro', ron: 'ro', bul: 'bg', ukr: 'uk', aze: 'az', kur: 'ku', srp: 'sr', hrv: 'hr', bos: 'bs', alb: 'sq', sqi: 'sq', cat: 'ca', lat: 'la' };
  const DILLER = { tr: iki('Türkçe', 'Turkish'), ota: iki('Osmanlıca', 'Ottoman Turkish'), en: iki('İngilizce', 'English'), de: iki('Almanca', 'German'), fr: iki('Fransızca', 'French'), es: iki('İspanyolca', 'Spanish'), it: iki('İtalyanca', 'Italian'), pt: iki('Portekizce', 'Portuguese'), ru: iki('Rusça', 'Russian'), ar: iki('Arapça', 'Arabic'), fa: iki('Farsça', 'Persian'), nl: iki('Felemenkçe', 'Dutch'), el: iki('Yunanca', 'Greek'), pl: iki('Lehçe', 'Polish'), sv: iki('İsveççe', 'Swedish'), da: iki('Danca', 'Danish'), no: iki('Norveççe', 'Norwegian'), fi: iki('Fince', 'Finnish'), ja: iki('Japonca', 'Japanese'), zh: iki('Çince', 'Chinese'), ko: iki('Korece', 'Korean'), he: iki('İbranice', 'Hebrew'), hu: iki('Macarca', 'Hungarian'), cs: iki('Çekçe', 'Czech'), ro: iki('Rumence', 'Romanian'), bg: iki('Bulgarca', 'Bulgarian'), uk: iki('Ukraynaca', 'Ukrainian'), az: iki('Azerbaycanca', 'Azerbaijani'), ku: iki('Kürtçe', 'Kurdish'), sr: iki('Sırpça', 'Serbian'), hr: iki('Hırvatça', 'Croatian'), bs: iki('Boşnakça', 'Bosnian'), sq: iki('Arnavutça', 'Albanian'), ca: iki('Katalanca', 'Catalan'), la: iki('Latince', 'Latin') };
  /** Etikette yazan ad. Bilinmeyen dil için boş: uydurulmaz */
  const dilAdi = (kod) => DILLER[kod] || '';
  /** Türkiye'de basılan kitabın ISBN'i 975, 605, 625 ya da 9944 ile başlar */
  const turkiyede = (l) => (l || []).some((x) => /^(978)?(975|605|625|9944)/.test(x) && (x.length === 10 || x.startsWith('978')));
  const turkceYazi = (t) => /[çğıöşüÇĞİÖŞÜ]/.test(t) || /(^| )(ve|ile|bir|icin|gibi|kadar)( |$)/.test(duz(t));
  /** Baskının dili: yazıyorsa odur. Yazmıyorsa yalnızca Türkiye'de basılmış ve adı Türkçe olan kitaba Türkçe denir */
  const baskiDili = (b) => {
    const l = b.language || [];
    if (l.length) return l.length === 1 ? KOD[l[0]] || '' : '';
    return turkiyede(b.isbn) && turkceYazi(b.title) ? 'tr' : '';
  };

  // ---- benzerlik ----
  /** Tek harf hatası, uzun kelimede iki harf. Eksik yazılan çift harf (sırı, sırrı) kısa kelimede de hoş görülür */
  const tekle = (t) => t.replace(/(.)\1+/g, '$1');
  const yakin = (a, b) => {
    if (a.length > 3 && tekle(a) === tekle(b)) return true;
    const izin = a.length >= 8 ? 2 : a.length >= 5 ? 1 : 0;
    if (Math.abs(a.length - b.length) > izin) return false;
    let s = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const y = [i];
      for (let j = 1; j <= b.length; j++) y[j] = Math.min(s[j] + 1, y[j - 1] + 1, s[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      s = y;
    }
    return s[b.length] <= izin;
  };
  const tutar = (a, b) => a === b || (a.length >= 4 && b.startsWith(a)) || yakin(a, b);
  /** Aranan kelimelerin kaçı yazının içinde */
  const kac = (ara, yazi) => { const l = kelimeler(yazi); return ara.filter((a) => l.some((b) => tutar(a, b))).length; };
  /** Aynı kişi mi: Dostoyevski ile Dostoevsky, Halide Edib ile Halide Edip aynıdır. Biri bilinmiyorsa aynı sayılır */
  const ayniYazar = (a, b) => {
    const x = kelimeler(a);
    const y = kelimeler(b);
    if (!x.length || !y.length || x.join('') === y.join('')) return true;
    const p = x[x.length - 1];
    const q = y[y.length - 1];
    const n = Math.min(4, p.length, q.length);
    return p.slice(0, n) === q.slice(0, n) && (x[0][0] === y[0][0] || x.length === 1 || y.length === 1);
  };

  // Kaynağın sırası bilinirliktir. İki kaynakta da öne çıkan kitabın puanı toplanır, tek kaynakta çıkanı geçer
  const sirali = (i) => 1 / (i + 3);
  const onde = (k) => (k.ol || 0) + (k.inv || 0);

  // ---- Open Library ----
  const latin = (t) => /\p{Script=Latin}/u.test(t) && !/[^\p{Script=Latin}\p{M}\p{P}\p{Z}]/u.test(t);
  /** Yazar adı başka alfabeyleyse Latin harfli yazılışı seçilir: Türkçede Türkçesi, yoksa ilk tam ad */
  const yazarAdi = (d) => {
    const ad = ((d.author_name || [])[0] || '').split(';')[0].trim();
    if (!ad || latin(ad)) return ad;
    const l = (d.author_alternative_name || []).filter((x) => latin(x) && !/[,?[\]]|\.\s*\./.test(x) && /\p{L}{2,}.* \p{L}{2,}/u.test(x));
    return (dil() === 'tr' && l.find((x) => /[ğışİ]/.test(x))) || l[0] || ad;
  };
  /** "Huzur." -> "Huzur", "Ask [Perfect Paperback]" -> "Ask" */
  const temiz = (t) => String(t).replace(/\s*\[[^\]]*\]\s*$/, '').replace(/\s+/g, ' ').trim().replace(/([^.])\.$/, '$1');
  /** Her eser için bir satır: aranana daha çok benziyorsa ya da kişinin dilindeyse baskının adı, değilse eserin adı */
  const olAdaylari = (cevap, aranan) => {
    const ara = kelimeler(aranan);
    const l = [];
    ((cevap && cevap.docs) || []).forEach((d, i) => {
      if (!d.title) return;
      const b = d.editions && d.editions.docs && d.editions.docs[0];
      const d1 = b && b.title ? baskiDili(b) : '';
      const fark = b && b.title ? kac(ara, b.title) - kac(ara, d.title) : -1;
      const baski = fark > 0 || (fark === 0 && d1 === dil());
      const ad = temiz(baski ? b.title : d.title) || d.title;
      l.push({ ad: ad.slice(0, 120), yazar: yazarAdi(d).slice(0, 80), sayfa: Math.round((b && b.number_of_pages) || d.number_of_pages_median || 0), dil: baski || (b && duz(b.title) === duz(d.title)) ? d1 : '', no: String(d.key || '').split('/').pop(), ol: sirali(i), ek: d.title });
    });
    return l;
  };

  // ---- Inventaire ----
  /** Yazarı ve asıl adı sorulacak kitaplar. İlgisizler ayrıntı gelince elenir */
  const ekSorulacak = (cevap) => ((cevap && cevap.results) || []).filter((r) => r && r.uri && r.label).slice(0, 10).map((r) => ({ uri: r.uri, ad: r.label }));
  const ekAdaylari = (sorulan, cevap, aranan) => {
    const ara = kelimeler(aranan);
    const E = (cevap && cevap.entities) || {};
    const l = [];
    sorulan.forEach((r, i) => {
      const e = E[r.uri];
      // Yazarı olmayan kayıt çoğunlukla opera ya da filmdir
      const yazarlar = ((e && e.claims && e.claims['wdt:P50']) || []).map((u) => E[u] && Object.values(E[u].labels || {})[0]).filter(Boolean);
      if (!yazarlar.length) return;
      const [adDili, ad] = Object.entries(e.labels || {})[0] || ['', r.ad];
      const asil = ((e.claims['wdt:P1476'] || [])[0]) || '';
      const asilDil = DILLER[e.originalLang] ? e.originalLang : '';
      // Türkçe adı aslıyla aynıysa (Momo, 1984) hangi dildeki baskı olduğu buradan bilinmez. "inv:" kayıtları tek baskıdan açılır, adının dili baskının dilidir
      const dil = DILLER[adDili] && (adDili === asilDil || r.uri.startsWith('inv:') || (asil && duz(asil) !== duz(ad))) ? adDili : '';
      const oteki = asil && kac(ara, asil) > kac(ara, ad);
      l.push({ ad: temiz(oteki ? asil : ad).slice(0, 120), yazar: yazarlar[0].slice(0, 80), sayfa: 0, dil: oteki ? asilDil : dil, no: ((e.claims['wdt:P648'] || [])[0]) || '', inv: sirali(i), ek: `${ad} ${asil}`, ekten: true });
    });
    return l.filter((k) => kac(ara, `${k.ad} ${k.yazar} ${k.ek}`) === ara.length);
  };

  // ---- tek liste ----
  /** 3 aranan adın kendisi, 2 ad ya da yazar aranandır, 1 aranan adın içinde geçer. "kar" hem ad hem soyadı olabilir: tek kelimede yazar, birkaç kitabı çıktıysa aranandır */
  const adPuani = (ara, k, yazarlik) => {
    const ad = kelimeler(k.ad);
    if (ad.join(' ') === ara.join(' ')) return 3;
    const icinde = kac(ara, k.ad);
    if (ara.length && ((yazarlik && kac(ara, k.yazar) === ara.length) || ad.every((a) => ara.some((x) => tutar(x, a))) || (ara.length > 1 && ad.join(' ').startsWith(ara.join(' '))))) return 2;
    return icinde === ara.length ? 1 : 0;
  };
  const turkceHarf = (t) => (t.match(/[çğıöşüÇĞİÖŞÜâîû]/g) || []).length;
  /** İki kaynaktaki aynı kitap: doğru yazılmış ad ve yazar kalır, sayfa sayısı ve dil hangisinde varsa oradan gelir */
  const birlestir = (ara, a, b) => {
    const pa = kac(ara, a.ad);
    const pb = kac(ara, b.ad);
    const ayniAd = duz(a.ad) === duz(b.ad);
    const bOne = pb !== pa ? pb > pa : ayniAd ? turkceHarf(b.ad) > turkceHarf(a.ad) || (b.ekten && !a.ekten && turkceHarf(b.ad) === turkceHarf(a.ad)) : b.dil === dil() && a.dil !== dil();
    const [x, y] = bOne ? [b, a] : [a, b];
    const yazar = [a, b].find((k) => k.ekten && k.yazar) || (turkceHarf(b.yazar) > turkceHarf(a.yazar) ? b : a);
    return { ...x, yazar: yazar.yazar || a.yazar || b.yazar, sayfa: x.sayfa || y.sayfa, dil: ayniAd && y.dil === dil() ? dil() : x.dil || (ayniAd ? y.dil : ''), no: a.no || b.no, ol: Math.max(a.ol || 0, b.ol || 0), inv: Math.max(a.inv || 0, b.inv || 0), ek: `${a.ek} ${b.ek}`, ekten: a.ekten || b.ekten };
  };
  const ayniKitap = (a, b) => (a.no && a.no === b.no) || (duz(a.ad) === duz(b.ad) && ayniYazar(a.yazar, b.yazar) && (!a.dil || !b.dil || a.dil === b.dil));
  /** Bütün kaynakların adayları -> ekrandaki liste: { ad, yazar, sayfa, dil } */
  const liste = (adaylar, aranan, en = 8) => {
    const ara = kelimeler(aranan);
    let l = [];
    for (const k of adaylar) {
      const i = l.findIndex((x) => ayniKitap(x, k));
      if (i < 0) l.push(k);
      else l[i] = birlestir(ara, l[i], k);
    }
    const yazarlik = ara.length > 1 || l.filter((k) => kac(ara, k.yazar) === ara.length).length > 2;
    l = l.map((k) => ({ k, tutan: ara.length ? kac(ara, `${k.ad} ${k.yazar} ${k.ek}`) / ara.length : 1, ad: adPuani(ara, k, yazarlik) })).filter((x) => x.tutan > 0.5 || x.tutan === 1);
    if (l.some((x) => x.tutan === 1)) l = l.filter((x) => x.tutan === 1);
    return l
      .sort((a, b) => b.tutan - a.tutan || b.ad - a.ad || Number(b.k.dil === dil()) - Number(a.k.dil === dil()) || onde(b.k) - onde(a.k))
      .slice(0, en)
      .map(({ k }) => ({ ad: k.ad, yazar: k.yazar, sayfa: k.sayfa, dil: k.dil }));
  };
  /** 10 ya da 13 haneliyse ISBN sayılır */
  const isbn = (t) => { const x = String(t).replace(/[\s-]/g, ''); return /^(\d{13}|\d{9}[\dXx])$/.test(x) ? x.toUpperCase() : null; };

  // ---- sorma ----
  const olAdres = (soru, kutu = 'q') => `https://openlibrary.org/search.json?${new URLSearchParams({ [kutu]: soru, fields: 'key,title,author_name,author_alternative_name,number_of_pages_median,editions,editions.title,editions.number_of_pages,editions.language,editions.isbn', limit: '15', lang: dil() })}`;
  const ekAdres = (soru) => `https://inventaire.io/api/search?${new URLSearchParams({ types: 'work', search: soru, lang: dil(), limit: '10' })}`;
  const ayrintiAdres = (l) => `https://inventaire.io/api/entities/by-uris?${new URLSearchParams({ uris: l.map((r) => r.uri).join('|'), attributes: 'info|labels|claims', relatives: 'wdt:P50', lang: dil() })}`;
  /** Arama dilinde anlamı olan işaretler (iki nokta, tırnak, soru işareti) boşluk olur */
  const sade = (q) => q.replace(/["():[\]{}^~*?\\/!+&|<>=]/g, ' ').replace(/\b(AND|OR|NOT)\b/g, (x) => x.toLowerCase()).replace(/\s+/g, ' ').trim();
  /** Bir kaynak cevap verdikten sonra öbürü en çok bu kadar beklenir */
  const SABIR = 2500;
  /** getir(adres) cevabın kendisini verir. ciz(liste, bitti) en çok iki kez çağrılır: ilki eldekiyle, geç gelen sona eklenir.
   *  İkisi de cevap vermezse hata atar */
  const bul = async (soru, { getir, ciz, sabir = SABIR }) => {
    const no = isbn(soru);
    const q = sade(soru);
    const adaylar = [];
    let hata = null;
    const al = (p, cevir) => p.then((c) => { adaylar.push(...cevir(c)); }).catch((e) => { hata = hata || e; });
    if (no) {
      await al(getir(olAdres(no, 'isbn')), (c) => olAdaylari(c, ''));
      if (hata) throw hata;
      return ciz(liste(adaylar, ''), true);
    }
    const ek = al(
      getir(ekAdres(q)).then(async (c) => {
        const l = ekSorulacak(c);
        return l.length ? ekAdaylari(l, await getir(ayrintiAdres(l)), q) : [];
      }),
      (l) => l,
    );
    const ol = [al(getir(olAdres(q)), (c) => olAdaylari(c, q))];
    // Tek kelime (Aşk, Kar) bütün dillerin arasında kaybolur, kişinin dilindeki baskılar ayrıca sorulur
    if (kelimeler(q).length === 1) ol.push(al(getir(olAdres(`${q} language:${iki('tur', 'eng')}`)), (c) => olAdaylari(c, q)));
    let hepsiGeldi = false;
    const hepsi = Promise.all([ek, ...ol]).then(() => { hepsiGeldi = true; });
    let ilk = null;
    let saat = 0;
    // Biri dolu geldiyse öbürü sınırsız beklenmez
    const yeter = new Promise((ok) => { for (const p of [ek, Promise.all(ol)]) p.then(() => { if (!saat && liste(adaylar, q).length) saat = setTimeout(ok, sabir); }); });
    await Promise.race([hepsi, yeter]);
    if (!hepsiGeldi) {
      ilk = liste(adaylar, q);
      ciz(ilk, false);
      await hepsi;
    }
    clearTimeout(saat);
    let l = liste(adaylar, q);
    if (!l.length && !ilk && q.length > 3) {
      // Son kelime yarım kalmış olabilir
      await al(getir(olAdres(`${q}*`)), (c) => olAdaylari(c, q));
      l = liste(adaylar, q);
    }
    if (!l.length && hata) throw hata;
    // Ekranda duran satırların yeri değişmez, parmağın altından kaymaz
    if (ilk) l = [...ilk, ...l.filter((k) => !ilk.some((x) => duz(x.ad) === duz(k.ad) && ayniYazar(x.yazar, k.yazar)))].slice(0, 10);
    ciz(l, true);
  };

  const Arama = { duz, dilAdi, olAdaylari, ekSorulacak, ekAdaylari, liste, isbn, sade, olAdres, bul };
  if (typeof module !== 'undefined' && module.exports) module.exports = Arama;
  else kok.Arama = Arama;
})(typeof globalThis !== 'undefined' ? globalThis : this);
