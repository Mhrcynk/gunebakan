/* Devamı Var: kayıt biçimi, hesaplar ve iki cihazın kaydını birleştirme. Ekran bilmez, testleri izle.test.ts içinde. */
(function (kok) {
  'use strict';
  const nesne = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
  const GUN = 864e5;
  const say = (g) => Math.round(Date.parse(g + 'T00:00:00Z') / GUN);
  const ekle = (g, n) => new Date((say(g) + n) * GUN).toISOString().slice(0, 10);
  const fark = (a, b) => say(b) - say(a);
  const pazartesi = (g) => ekle(g, -((say(g) + 3) % 7));

  /** Hesaba giden kısımlar. Hepsi anahtar -> { ..., z } biçimindedir, z son değişme anıdır */
  const ALANLAR = ['tek', 'yapim', 'izleme', 'gun'];
  const bos = () => ({
    v: 1,
    girdi: false,
    uid: null,
    /** Tek kayıtlar: zincir { id, ad, hafta, bas }, tur { d: 'izle' | 'sinir', kac, hafta, bas }, secili { id } */
    tek: {},
    /**
     * Kimlik -> { ad, tur: 'dizi' | 'film', durum, yer, bas, son, cumle, ortak, sil } ve kaynaktan gelenler:
     * tv (TVmaze kimliği), wd (Wikidata kimliği), yil, sure (dakika), sez (sezonların bölüm sayıları), sad (sezon adları 1, 2, 3 değilse),
     * gelen (bölüm sırası -> yayın anı, yalnızca son hafta yayınlananlar ve daha yayınlanmamışlar), sonu (dizi bitti), adno (bölüm numarası sezonla sıfırlanmıyor).
     * yer: baştan bu yana kaçıncı bölüme kadar izlendi
     */
    yapim: {},
    /** Kimlik -> { y, g, b, satir, sil }: yapım, gün, bölümün baştan sırası (filmde 1), nerede kaldığı */
    izleme: {},
    /** Gün -> { d }. İzledikçe: 1 elle işaretlendi, 0 Günebakan'dan kaldırıldı. Sınırda: 1 gün kapatıldı, 0 sınır geçildi dendi */
    gun: {},
    /** Yalnızca bu cihazda: Günebakan'a gidecek günler ve satır, orada bilinen günler, bölümlerin son sorulduğu an */
    bekleyen: {},
    satir: null,
    bilinen: null,
    tazele: {},
  });
  const onar = (s) => {
    const b = bos();
    if (!nesne(s)) return b;
    const o = { ...b, girdi: s.girdi === true, uid: typeof s.uid === 'string' ? s.uid : null };
    for (const a of ALANLAR) if (nesne(s[a])) o[a] = Object.fromEntries(Object.entries(s[a]).filter(([, v]) => nesne(v)));
    for (const a of ['bekleyen', 'tazele', 'bilinen']) if (nesne(s[a])) o[a] = { ...s[a] };
    if (nesne(s.satir) && s.satir.g) o.satir = s.satir;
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

  // ---- bölümler ----
  const toplam = (y) => (y.tur === 'film' ? 1 : (y.sez || []).reduce((t, n) => t + n, 0));
  /** Baştan b. bölüm hangi sezonun kaçıncısı. i: sezonun sırası, s: adı, n: ekranda yazan bölüm numarası */
  const yeri = (y, b) => {
    let once = 0;
    const l = y.sez || [];
    for (let i = 0; i < l.length; i++) {
      if (b <= once + l[i] || i === l.length - 1) return { i, s: (y.sad && y.sad[i]) || i + 1, n: y.adno ? b : b - once };
      once += l[i];
    }
    return { i: 0, s: 1, n: b };
  };
  /** Sezonun ilk ve son bölümünün baştan sırası */
  const sezon = (y, i) => {
    const once = y.sez.slice(0, i).reduce((t, n) => t + n, 0);
    return { ilk: once + 1, son: once + y.sez[i], ad: (y.sad && y.sad[i]) || i + 1 };
  };
  /** Günü daha duyurulmamış bölüm */
  const BELIRSIZ = (t) => String(t).startsWith('9999');
  const bekler = (y, simdi) => Object.keys(y.gelen || {}).map(Number).filter((b) => Date.parse(y.gelen[b]) > simdi).sort((a, b) => a - b);
  /** Yayınlanmış bölüm sayısı */
  const yayinda = (y, simdi) => (y.tur === 'film' ? 1 : toplam(y) - bekler(y, simdi).length);
  const acik = (y, simdi) => Math.max(0, yayinda(y, simdi) - (y.yer || 0));
  /** Günü belli olan ilk yeni bölüm: { b, an } */
  const yeniBolum = (y, simdi) => {
    const b = bekler(y, simdi).find((x) => !BELIRSIZ(y.gelen[x]));
    return b ? { b, an: Date.parse(y.gelen[b]) } : null;
  };

  /** Yetişmiştin, son bir haftada yeni bölüm yayınlandı */
  const yeniGeldi = (y, simdi) => {
    const an = Date.parse((y.gelen || {})[(y.yer || 0) + 1] || '');
    return (y.yer || 0) > 0 && acik(y, simdi) === 1 && an <= simdi && an > simdi - 7 * GUN;
  };

  // ---- listeler ----
  const yapimlar = (s, durum, tur) =>
    Object.entries(s.yapim)
      .filter(([, y]) => !y.sil && y.ad && (!durum || y.durum === durum) && (!tur || y.tur === tur))
      .map(([id, y]) => ({ id, ...y }))
      .sort((a, b) => (durum === 'bitti' && (a.son || '') !== (b.son || '') ? ((a.son || '') < (b.son || '') ? -1 : 1) : a.id < b.id ? -1 : 1));
  const izlemeler = (s, id) =>
    Object.entries(s.izleme)
      .filter(([, o]) => !o.sil && (!id || o.y === id))
      .map(([kim, o]) => ({ id: kim, ...o }))
      .sort((a, b) => (a.g !== b.g ? (a.g < b.g ? -1 : 1) : a.b !== b.b ? a.b - b.b : a.id < b.id ? -1 : 1));
  const sonIzleme = (s, id) => izlemeler(s, id).pop() || null;
  /** Ana ekrandaki dizi: seçilen, yoksa en son izlenen. İzlenecek bölümü olan her zaman önde */
  const secili = (s, simdi) => {
    const l = yapimlar(s, 'izliyorum', 'dizi');
    if (!l.length) return null;
    const hazir = l.filter((y) => acik(y, simdi) > 0);
    const aday = hazir.length ? hazir : l;
    const sec = s.tek.secili && aday.find((y) => y.id === s.tek.secili.id);
    if (sec) return sec.id;
    const an = (id) => { const o = sonIzleme(s, id); return o ? o.g + o.id : ''; };
    return aday.reduce((a, b) => (an(b.id) > an(a.id) ? b : a)).id;
  };
  /** Son izlenen bölümde yazılan satır. Arada atlanan bölüm varsa eskiyen satır gösterilmez */
  const kaldigi = (s, id) => {
    const o = sonIzleme(s, id);
    return o && o.b === s.yapim[id].yer ? o.satir || '' : '';
  };

  // ---- günler ve halka ----
  const sayi = (s, g) => Object.values(s.izleme).filter((o) => !o.sil && o.g === g && s.yapim[o.y] && !s.yapim[o.y].sil).length;
  const sinirli = (s, g) => !!s.tek.tur && s.tek.tur.d === 'sinir' && g >= (s.tek.tur.bas || '');
  /** 1 parça oldu, 0 olmadı (sınır geçildi ya da Günebakan'da kaldırıldı), null boş */
  const gunDurumu = (s, g) => {
    const e = s.gun[g] ? s.gun[g].d : null;
    if (sinirli(s, g)) return sayi(s, g) > s.tek.tur.kac ? 0 : e === 1 || e === 0 ? e : null;
    return e === 0 ? 0 : e === 1 || sayi(s, g) > 0 ? 1 : null;
  };
  const isaretliGunler = (s) => [...new Set([...Object.keys(s.gun), ...Object.values(s.izleme).map((o) => o.g)])].filter((g) => gunDurumu(s, g) === 1).sort();
  /** Tür ya da sınır değişince eski günlerin parçası değişmesin: hepsi olduğu gibi sabitlenir */
  const sabitle = (s, bugun, z) => {
    const gun = { ...s.gun };
    for (const g of new Set([...Object.keys(s.gun), ...Object.values(s.izleme).map((o) => o.g)])) {
      if (g >= bugun) continue;
      const d = gunDurumu(s, g);
      if (d !== null && (!gun[g] || gun[g].d !== d)) gun[g] = { d, z };
    }
    return gun;
  };
  /** Haftanın halkası, Günebakan'daki zincirle aynı: pazartesi başlar, hedef kadar parça */
  const halka = (s, bugun) => {
    const p = pazartesi(bugun);
    const z = s.tek.zincir || {};
    let hedef = z.hafta || (s.tek.tur && s.tek.tur.hafta) || 3;
    if (z.bas && pazartesi(z.bas) === p) hedef = Math.min(hedef, 7 - fark(p, z.bas));
    let n = 0;
    for (let i = 0; i < 7; i++) if (gunDurumu(s, ekle(p, i)) === 1) n++;
    return { hedef, n, dolu: Math.min(n, hedef) };
  };
  /** Sınırda: son iki günden kapatılmamış ve geçilmemiş olan */
  const unutulan = (s, bugun) => {
    const bas = s.tek.zincir && s.tek.zincir.bas;
    return [1, 2].map((i) => ekle(bugun, -i)).find((g) => sinirli(s, g) && (!bas || g >= bas) && gunDurumu(s, g) === null) || null;
  };
  /** Günebakan'daki halkanın altına yazılacak satır: pazartesi -> "3 bölüm, 1 film" */
  const haftalar = (s) => {
    const t = {};
    for (const o of izlemeler(s)) {
      const y = s.yapim[o.y];
      if (!y || y.sil) continue;
      const h = (t[pazartesi(o.g)] = t[pazartesi(o.g)] || { dizi: 0, film: 0 });
      h[y.tur === 'film' ? 'film' : 'dizi']++;
    }
    return Object.fromEntries(Object.keys(t).sort().map((h) => [h, [t[h].dizi && `${t[h].dizi} bölüm`, t[h].film && `${t[h].film} film`].filter(Boolean).join(', ')]));
  };
  const sureYazi = (dk) => (dk < 60 ? `${dk} dakika` : dk % 60 ? `${Math.floor(dk / 60)} saat ${dk % 60} dakika` : `${dk / 60} saat`);

  // ---- bitiş günü ----
  const PENCERE = 21;
  /** Bu hızla hangi gün biter: { gun, hafta (haftada bölüm), kalan }. İki ayrı gün izlenmeden hız bilinmez. Yayın gününden önce bitmez */
  const bitis = (s, id, bugun) => {
    const y = s.yapim[id];
    const kalan = toplam(y) - (y.yer || 0);
    const l = izlemeler(s, id);
    if (kalan <= 0 || new Set(l.map((o) => o.g)).size < 2) return null;
    const son = l.some((o) => o.g === bugun) ? bugun : ekle(bugun, -1);
    const bas = l[0].g;
    const ilk = fark(bas, son) >= PENCERE ? ekle(son, 1 - PENCERE) : bas;
    const n = l.filter((o) => o.g >= ilk && o.g <= son).length;
    if (!n) return null;
    const boy = fark(ilk, son) + 1;
    const gun = Math.ceil((kalan * boy) / n - 1e-9);
    const yayin = Object.values(y.gelen || {}).filter((t) => !BELIRSIZ(t)).map((t) => String(t).slice(0, 10)).sort().pop() || '';
    const g = ekle(son, gun);
    // Bir haftadan kısa süreye bakılıyorsa o haftanın toplamı söylenir, abartılmaz
    return gun > 366 ? null : { gun: g > yayin ? g : yayin, hafta: boy < 7 ? n : Math.max(1, Math.round((n * 7) / boy)), kalan };
  };

  // ---- arkadaşla izleme ----
  const anahtar = (y) => (y.tv ? `tv${y.tv}` : y.wd ? y.wd : `${y.tur}-${duz(y.ad).replace(/ /g, '-')}`).slice(0, 80);
  /** Arkadaşa giden kısım: yalnızca birlikte izlenen yapımların yeri ve son satırları */
  const paylasim = (s) =>
    Object.fromEntries(
      yapimlar(s).filter((y) => y.ortak && y.durum !== 'sirada').slice(-20).map((y) => {
        const satir = Object.fromEntries(izlemeler(s, y.id).filter((o) => o.satir && o.b <= y.yer).slice(-12).map((o) => [o.b, o.satir.slice(0, 120)]));
        const film = y.tur === 'film' && y.cumle ? { 1: y.cumle.slice(0, 120) } : null;
        return [anahtar(y), { ad: y.ad.slice(0, 120), tur: y.tur, yer: y.yer || 0, kac: toplam(y), ...(y.tv ? { tv: y.tv } : null), satir: film || satir }];
      }),
    );
  /** Arkadaşın satırları: sen o bölümü izlediysen açılır, izlemediysen yalnızca hangi bölüm olduğu söylenir */
  const satirlari = (y, onun) => {
    const l = Object.entries((onun && onun.satir) || {}).map(([b, m]) => ({ b: Number(b), m: String(m) })).filter((x) => x.b > 0 && x.m).sort((a, b) => a.b - b.b);
    return { acik: l.filter((x) => x.b <= (y.yer || 0)).slice(-3).reverse(), kapali: l.filter((x) => x.b > (y.yer || 0)).slice(0, 1) };
  };

  // ---- arama ----
  const duz = (t) => String(t || '').toLocaleLowerCase('tr').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  /** TVmaze'in dizi araması */
  const diziler = (cevap) =>
    (Array.isArray(cevap) ? cevap : []).map((x) => x && x.show).filter((d) => d && d.id && d.name).map((d) => ({
      tur: 'dizi', tv: d.id, ad: String(d.name).slice(0, 120), yil: (d.premiered || '').slice(0, 4),
      kanal: (d.network && d.network.name) || (d.webChannel && d.webChannel.name) || '',
    }));
  /** Wikidata araması, Türkçe ve İngilizce adlarıyla. Türkçe adı olan ve aranana benzeyen öne gelir */
  const varliklar = (tr, en, aranan) => {
    const sayfalar = (c) => (c && c.query && c.query.pages) || {};
    const ing = sayfalar(en);
    const ara = duz(aranan);
    return Object.values(sayfalar(tr)).sort((a, b) => a.index - b.index).map((p) => {
      const t = p.entityterms || {};
      const e = (ing[p.pageid] || {}).entityterms || {};
      const ad = (t.label || e.label || [])[0];
      const yil = [...(t.description || []), ...(e.description || [])].join(' ').match(/\b(19|20)\d\d\b/);
      return ad ? { wd: p.title, ad: String(ad).slice(0, 120), yil: yil ? yil[0] : '', yakin: Number(duz(ad) === ara) * 2 + Number(duz(ad).startsWith(ara)) } : null;
    }).filter(Boolean).map((x, i) => [x, i]).sort((a, b) => b[0].yakin - a[0].yakin || a[1] - b[1]).map(([{ yakin, ...x }]) => x);
  };
  /** Diziler ile filmleri tek listede toplar: adı tam tutan önde, sonra sırayla biri biri */
  const harman = (dizi, film, aranan) => {
    const ara = duz(aranan);
    const l = [];
    for (let i = 0; i < Math.max(dizi.length, film.length); i++) l.push(...[dizi[i], film[i]].filter(Boolean));
    return l.map((x, i) => [x, i]).sort((a, b) => Number(duz(b[0].ad) === ara) - Number(duz(a[0].ad) === ara) || a[1] - b[1]).map(([x]) => x).slice(0, 10);
  };
  /** TVmaze'deki dizinin bölümleri: sezon sayıları, yeni ve gelecek bölümlerin günü */
  const bolumler = (d, simdi) => {
    const l = ((d && d._embedded && d._embedded.episodes) || []).filter((e) => e && e.number > 0 && e.season > 0).sort((a, b) => a.season - b.season || a.number - b.number);
    if (!l.length) return null;
    const no = [...new Set(l.map((e) => e.season))];
    const sez = no.map((n) => l.filter((e) => e.season === n).length);
    const gelen = {};
    l.forEach((e, i) => {
      const an = e.airstamp || (e.airdate ? `${e.airdate}T12:00:00+00:00` : '');
      // Günü belli olmayan bölüm de yayınlanmamıştır
      if (!an) gelen[i + 1] = '9999-12-31T00:00:00+00:00';
      else if (Date.parse(an) > simdi - 7 * GUN) gelen[i + 1] = an;
    });
    // Türk dizilerinde numara sezonla sıfırlanmaz: "30. Bölüm" ikinci sezonun ilk bölümüdür
    const adli = l.map((e, i) => { const m = /^(\d+)\. ?B[öo]l[üu]m\b/i.exec(e.name || ''); return !!m && Number(m[1]) === i + 1; });
    const adno = no.length > 1 && adli.filter(Boolean).length > l.length * 0.8;
    return {
      sez,
      ...(no.some((n, i) => n !== i + 1) ? { sad: no } : null),
      gelen,
      sonu: d.status === 'Ended',
      ...(adno ? { adno: true } : null),
      ...(d.averageRuntime || d.runtime ? { sure: d.averageRuntime || d.runtime } : null),
    };
  };
  /** Kaynaktan gelen yeni bilgiyi kayda işler. Değişen yoksa null */
  const guncelle = (y, yeni) => {
    if (!yeni) return null;
    const { sad, adno, ...kalan } = y;
    const o = { ...kalan, ...yeni };
    // Kaynakta bölüm eksilirse izlenen geri alınmaz
    if (toplam(o) < (y.yer || 0)) return null;
    delete o.z;
    const { z, ...eski } = y;
    return ayni(o, eski) ? null : o;
  };
  /** Wikidata'daki film süresi, dakika */
  const filmSuresi = (cevap) => {
    const l = (cevap && cevap.claims && cevap.claims.P2047) || [];
    const v = l.map((c) => c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value).find((x) => x && /Q7727$/.test(x.unit));
    const dk = v ? Math.round(Number(v.amount)) : 0;
    return dk > 0 && dk < 1000 ? dk : 0;
  };
  /** Wikidata'daki TVmaze kimliği */
  const tvKimligi = (cevap) => {
    const c = ((cevap && cevap.claims && cevap.claims.P8600) || [])[0];
    const v = c && c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value;
    return /^\d+$/.test(v || '') ? Number(v) : 0;
  };

  const Kayit = { bos, onar, agac, birlestir, ayni, ekle, fark, pazartesi, toplam, yeri, sezon, yayinda, acik, yeniBolum, yeniGeldi, yapimlar, izlemeler, sonIzleme, secili, kaldigi, sayi, sinirli, gunDurumu, isaretliGunler, sabitle, halka, unutulan, haftalar, sureYazi, bitis, anahtar, paylasim, satirlari, diziler, varliklar, harman, bolumler, guncelle, filmSuresi, tvKimligi };
  if (typeof module !== 'undefined' && module.exports) module.exports = Kayit;
  else kok.Kayit = Kayit;
})(typeof globalThis !== 'undefined' ? globalThis : this);
