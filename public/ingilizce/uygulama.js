/* İngilizce Öğren: seviyeye göre haftada bir konuşma, günde dört kelime. Kayıt cihazda durur, giriş yapılırsa Google hesabına da yazılır. */
(() => {
  'use strict';
  const { cogul, iki, sayi } = Dock;
  const AD = Dock.ADLAR.ingilizce;
  const KEY = 'ingilizce/v1';
  /** Boyanın yarıya inmesi için geçen gün. Her hatırlayışta bir sonrakine geçilir. */
  const YARI = [1, 3, 7, 16, 35, 80, 180];
  const BILDIGI = 3;
  const EN_COK_TEKRAR = 15;
  const OLCUM_ARASI = 90;
  const ekran = document.getElementById('ekran');
  /** C içerik, H seçili seviyenin haftası, S kayıt */
  let C, H, S;
  const seviye = () => Kayit.seviye(S) || 'A1';
  const haftaAdi = (s = seviye()) => Kayit.haftaAdi(s);
  /** Kayıttaki '1' ya da 'B1-1' adından dersin adı */
  const dersAdi = (k, icerik = C) => {
    const [s, no] = k.includes('-') ? k.split('-') : ['A1', k];
    const h = icerik.seviyeler[s] && icerik.seviyeler[s].haftalar[no - 1];
    return h ? h.ad : '';
  };
  /** Dersler o dilde: İngilizce arayüzde Türkçe karşılığın yerinde kısa İngilizce açıklama durur */
  const icerikte = (d) => Kayit.dildeki(window.DileGelVeri.icerik, d === 'en' ? window.DileGelVeri.en : null);
  const haftayiKur = () => { H = C.seviyeler[seviye()].haftalar[0]; };

  // ---- kayıt ----
  const isoGun = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const bugun = () => isoGun(new Date());
  const gunFarki = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  const tarih = (iso, ek = 0) => Dock.gunYaz(Date.parse(iso + 'T00:00:00Z') + ek * 864e5);
  const oku = () => {
    try {
      return Kayit.onar(JSON.parse(localStorage.getItem(KEY)));
    } catch (e) {
      return Kayit.bos();
    }
  };
  let yazamadi = false;
  let bekleyenEsitleme = 0;
  /** yalniz: hesaba gitmeyecek değişiklik (yarım kalan alıştırma gibi) */
  const yaz = (yalniz = false) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      yazamadi = false;
    } catch (e) {
      yazamadi = true;
    }
    if (yalniz || !(S.uid || kaynak())) return;
    clearTimeout(bekleyenEsitleme);
    bekleyenEsitleme = setTimeout(() => esitle(), 1200);
  };
  /** 1 taze, 0 silinmiş */
  const tazelik = (w) => {
    const k = S.kelime[w];
    return Math.pow(0.5, Math.max(0, gunFarki(k.t, bugun())) / YARI[k.d]);
  };
  const kelimeler = () => Object.keys(S.kelime).filter((w) => C.kelimeler[w]);
  const solanlar = () => kelimeler().filter((w) => tazelik(w) <= 0.5).sort((a, b) => tazelik(a) - tazelik(b));
  const boya = (w, d) => {
    S.kelime[w] = { d: Math.max(0, Math.min(YARI.length - 1, d)), t: bugun(), z: Date.now() };
    yaz();
  };
  const hafta = (s = seviye()) => S.hafta[haftaAdi(s)] || { n: 0, adim: [] };
  /** Yarım kalan ders, yalnızca bu seviyeninse */
  const yarim = () => (S.gun && S.gun.s === seviye() && S.gun.n === hafta().adim.length ? S.gun : null);

  // ---- ses kaydı deposu ----
  const depo = () =>
    new Promise((ok, no) => {
      const r = indexedDB.open('ingilizce', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('ses');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  /** Hesap değişince ya da çıkışta: ses başkasına kalmasın */
  const sesleriSil = async () => {
    try {
      const db = await depo();
      db.transaction('ses', 'readwrite').objectStore('ses').clear();
    } catch (e) { /* depo yoksa silinecek ses de yok */ }
  };
  const sakla = async (id, blob) => {
    try {
      const db = await depo();
      db.transaction('ses', 'readwrite').objectStore('ses').put(blob, id);
    } catch (e) { /* saklanamazsa konuşma yine sürer */ }
  };
  const getir = async (id) => {
    try {
      const db = await depo();
      return await new Promise((ok) => {
        const r = db.transaction('ses').objectStore('ses').get(id);
        r.onsuccess = () => ok(r.result || null);
        r.onerror = () => ok(null);
      });
    } catch (e) {
      return null;
    }
  };

  // ---- hoparlör ----
  // Bütün sesler tek bir oynatıcıdan çıkar: iPhone ilk dokunuşta açılan oynatıcıya sonra da izin verir
  const hoparlor = new Audio();
  hoparlor.preload = 'auto';
  let birak = null;
  let sira = 0;
  const oynat = (url, hiz = 1) =>
    new Promise((ok) => {
      if (birak) birak();
      let t = 0;
      const son = (oldu) => {
        if (birak !== son) return;
        birak = null;
        clearTimeout(t);
        ok(oldu === true);
      };
      birak = son;
      // Uzun anlatımlar da biter: süre yalnızca ses ilerlemezse dolar
      const bekle = () => { clearTimeout(t); t = setTimeout(son, 15000); };
      bekle();
      hoparlor.ontimeupdate = () => birak === son && bekle();
      hoparlor.onended = () => son(true);
      hoparlor.onerror = () => son();
      hoparlor.src = url;
      hoparlor.playbackRate = hoparlor.defaultPlaybackRate = hiz;
      hoparlor.play().catch(() => son());
    });
  const cal = async (blob) => {
    const url = URL.createObjectURL(blob);
    await oynat(url);
    URL.revokeObjectURL(url);
  };

  // ---- hazır sesler (ses/liste.json), yoksa cihazın kendi sesi ----
  let SESLER = {};
  const indirilen = new Map();
  const sade = (text) => (text.toLowerCase().match(/[a-z']+/g) || []).join(' ');
  const indir = (ad) =>
    fetch(`ses/${ad}`)
      .then((c) => (c.ok ? c.blob() : Promise.reject(new Error(ad))))
      .then((b) => {
        if (!indirilen.has(ad)) indirilen.set(ad, URL.createObjectURL(b));
        return indirilen.get(ad);
      });
  /** Seçili seviyenin söylenen her cümlesi ve öğrenilmiş kelimeler */
  const gerekenler = () => {
    const kelime = [...new Set([...H.gunler.flatMap((g) => g.kelime), ...H.yedek, ...kelimeler()])];
    return [...[...H.konusma, ...H.kur, ...H.soyle, H.kalip].map((x) => x.en), H.yeni.metin, H.kendi.ornek, H.konus.ornek, ...kelime.flatMap((w) => [w, C.kelimeler[w].en])];
  };
  /** Dokunur dokunmaz çalsın diye gereken sesler önceden, sırayla iner. Öteki seviyelerinki inmez */
  const hepsiniIndir = async (metinler = gerekenler()) => {
    const kalan = [...new Set(metinler.map((m) => SESLER[sade(m)]))].filter((ad) => ad && !indirilen.has(ad));
    const isci = async () => {
      while (kalan.length) await indir(kalan.shift()).catch(() => {});
    };
    await Promise.all([isci(), isci(), isci(), isci()]);
  };
  const synth = window.speechSynthesis;
  let suren = null;
  const iyiSes = () => {
    if (!synth) return null;
    const en = synth.getVoices().filter((v) => /^en[-_]/i.test(v.lang));
    const us = en.filter((v) => /^en[-_]us/i.test(v.lang));
    const pick = (l) => l.find((v) => /premium|enhanced|natural|siri/i.test(v.name)) || l.find((v) => /google|samantha|ava|allison|aria|jenny/i.test(v.name)) || l.find((v) => v.default) || l[0];
    return pick(us) || pick(en) || null;
  };
  /** Cihazda ses var ama hiçbiri İngilizce değilse yanlış telaffuz dinletilmez */
  const cihazSessiz = () => !synth || (synth.getVoices().length > 0 && !iyiSes());
  const sesYok = () => !Object.keys(SESLER).length && cihazSessiz();
  const sus = () => {
    sira++;
    if (synth && (synth.speaking || synth.pending)) synth.cancel();
    hoparlor.pause();
    if (birak) birak();
  };
  const cihazSoyle = (text, hiz) =>
    new Promise((ok) => {
      if (cihazSessiz()) return setTimeout(ok, 700);
      const u = new SpeechSynthesisUtterance(text);
      suren = u; // değişkende tutulmazsa bazı tarayıcılarda bitiş olayı gelmez
      const v = iyiSes();
      if (v) u.voice = v;
      u.lang = v ? v.lang.replace('_', '-') : 'en-US';
      u.rate = hiz;
      const t = setTimeout(ok, 2500 + (text.length * 110) / hiz);
      u.onend = u.onerror = () => {
        clearTimeout(t);
        ok();
      };
      synth.speak(u);
    });
  /** hiz: 0.8 ve üstü olağan, altı yavaş */
  const soyle = async (text, hiz = 0.9) => {
    const ad = SESLER[sade(text)];
    if (ad) {
      const no = sira;
      const url = indirilen.get(ad) || (await indir(ad).catch(() => null));
      if (no !== sira) return;
      if (url && (await oynat(url, hiz < 0.8 ? 0.72 : S && S.ayar.yavas ? 0.85 : 1))) return;
      if (no !== sira) return;
    }
    await cihazSoyle(text, hiz);
  };
  /** Sırayla çalar. Başka bir şey çalmaya başlarsa bırakır, yarıda kaldıysa false döner. */
  const dizi = async (...isler) => {
    sus();
    const no = sira;
    for (const is of isler) {
      if (no !== sira) return false;
      await is();
    }
    return no === sira;
  };
  const de = (text, hiz) => dizi(() => soyle(text, hiz));
  /** Çalan düğme, sesi bitene kadar hareketli çubuk gösterir */
  const calarken = async (dugme, is) => {
    const soz = is();
    ekran.querySelectorAll('.calan').forEach((d) => d.classList.remove('calan'));
    dugme.classList.add('calan');
    await soz;
    dugme.classList.remove('calan');
  };

  // ---- mikrofon ----
  let kayit = null;
  const kaydiBirak = () => {
    if (!kayit) return;
    const k = kayit;
    kayit = null;
    k.iptal = true;
    k.kapat();
  };
  const kaydet = async (dugme, bitince, olmadi, sn) => {
    if (kayit) return kayit.kapat();
    sus();
    const k = (kayit = { iptal: false, kapat: () => { k.iptal = true; } });
    let akis;
    try {
      akis = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      if (kayit === k) kayit = null;
      if (!k.iptal) olmadi();
      return;
    }
    const birak = () => akis.getTracks().forEach((t) => t.stop());
    if (k.iptal) {
      if (kayit === k) kayit = null;
      return birak();
    }
    let rec;
    try {
      rec = new MediaRecorder(akis);
    } catch (e) {
      birak();
      kayit = null;
      return olmadi();
    }
    const parca = [];
    let ctx = null;
    let kare = 0;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      const olc = ctx.createAnalyser();
      olc.fftSize = 512;
      ctx.createMediaStreamSource(akis).connect(olc);
      const d = new Uint8Array(olc.fftSize);
      const don = () => {
        olc.getByteTimeDomainData(d);
        let m = 0;
        for (const x of d) m = Math.max(m, Math.abs(x - 128) / 128);
        dugme.style.setProperty('--ses', Math.min(1, m * 1.8).toFixed(2));
        kare = requestAnimationFrame(don);
      };
      don();
    } catch (e) { /* ses düzeyi gösterilemezse kayıt yine sürer */ }
    const sure = setTimeout(() => k.kapat(), sn * 1000);
    rec.ondataavailable = (e) => e.data.size && parca.push(e.data);
    rec.onstop = () => {
      clearTimeout(sure);
      cancelAnimationFrame(kare);
      if (ctx) ctx.close().catch(() => {});
      birak();
      if (kayit === k) kayit = null;
      dugme.classList.remove('acik');
      dugme.style.removeProperty('--ses');
      dugme.setAttribute('aria-label', iki('Kaydet', 'Record'));
      dugme.innerHTML = ikon('mik', 36, 'currentColor');
      if (k.iptal) return;
      if (parca.length) bitince(new Blob(parca, { type: rec.mimeType || parca[0].type }));
      else olmadi();
    };
    k.kapat = () => rec.state !== 'inactive' && rec.stop();
    rec.start();
    dugme.classList.add('acik');
    dugme.setAttribute('aria-label', iki('Kaydı bitir', 'Finish recording'));
    dugme.innerHTML = ikon('dur', 40, 'currentColor');
  };

  // ---- çizim yardımcıları ----
  const el = (tag, attrs = {}, ...cocuk) => {
    const e = document.createElement(tag);
    for (const [a, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (a === 'on') e.addEventListener('click', v);
      else if (a === 'html') e.innerHTML = v;
      else e.setAttribute(a, v === true ? '' : v);
    }
    e.append(...cocuk.flat(3).filter((c) => c !== null && c !== undefined && c !== false && c !== '').map((c) => (typeof c === 'string' ? Dock.birarada(c) : c)));
    return e;
  };
  const IKON = {
    cal: '<path d="M8 5.5l10.5 6.5L8 18.5z" fill="currentColor"/>',
    mik: '<path d="M12 3.5a3 3 0 0 1 3 3V12a3 3 0 0 1-6 0V6.500a3 3 0 0 1 3-3zM6 11.500a6 6 0 0 0 12 0M12 17.500V21"/>',
    dur: '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>',
    geri: '<path d="M14.500 5.500L8 12l6.500 6.500"/>',
    ileri: '<path d="M9.500 5.500L16 12l-6.500 6.500"/>',
    tik: '<path class="tik" pathLength="1" d="M5.500 12.500l4.200 4.200L18.500 7.500"/>',
  };
  /** Yalın işaretler. Anlam taşıyan simgeyi Dock.simge ve Dock.im çizer (ortak/simge.js) */
  const ikon = (k, z = 24, renk = 'currentColor') => `<svg class="ik" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="color:${renk}" aria-hidden="true">${IKON[k]}</svg>`;
  const cubuk = '<span class="cubuk" aria-hidden="true"><i></i><i></i><i></i></span>';
  const calIkon = (z, renk) => ikon('cal', z, renk) + cubuk;
  const dugme = (yazi, on, sinif = 'dugme', attrs = {}) => el('button', { class: sinif, type: 'button', on, ...attrs }, yazi);
  /** Ses çalan düğme: çalarken üçgenin yerinde çubuklar oynar */
  const calDugme = (is, sinif, yazi, z = 22, renk, attrs = {}) => {
    const b = el('button', { type: 'button', class: sinif, html: calIkon(z, renk) + (yazi ? `<span>${yazi}</span>` : ''), ...attrs });
    b.addEventListener('click', () => calarken(b, is));
    return b;
  };

  // ---- ekranlar arası geçiş ----
  let icerde = false;
  let acikSayfa = null;
  /** yon: ileri, geri ya da null (aynı ekran yenilendi) */
  const goster = (yon, ...cocuk) => {
    ekran.classList.remove('ileri', 'geri', 'renkli');
    ekran.replaceChildren(...cocuk.flat(2).filter(Boolean));
    // Alttaki çubuk ana ekranda, kayıt beklenirken ve bakılan iç ekranlarda (docklu) durur. Bir işin ortasında başka uygulamaya geçilmez
    const evde = !!ekran.querySelector('[data-ev]');
    ekran.classList.toggle('isikli', evde);
    const icte = !!ekran.querySelector('[data-dock]');
    const dockta = evde || icte || (!!ekran.querySelector('[data-bekle]') && Dock.dockVar());
    Dock.dockKoy(dockta ? { aktif: 'bugun', uygulama: 'ingilizce' } : null);
    ekran.classList.toggle('dockta', dockta);
    if (!yon) return;
    window.scrollTo(0, 0);
    void ekran.offsetWidth;
    ekran.classList.add(yon);
    ekran.focus({ preventScroll: true });
  };
  /** Ana ekrandan içeri girilince geri tuşu ve kaydırma da ana ekrana döner */
  const iceri = (...cocuk) => {
    if (!icerde) {
      icerde = true;
      history.pushState({ ic: 1 }, '');
    }
    goster('ileri', ...cocuk);
  };
  const eve = () => (icerde ? history.back() : ana('geri'));
  window.addEventListener('popstate', () => {
    if (acikSayfa) {
      history.pushState({ ic: 1 }, '');
      return acikSayfa();
    }
    icerde = false;
    ana('geri');
  });
  /** Alttan açılan sayfa: dışına dokununca, Esc ile ya da aşağı çekince kapanır */
  const sayfa = (baslik, ...govde) => {
    if (acikSayfa) acikSayfa();
    const once = document.activeElement;
    const tut = el('div', { class: 'tut', 'aria-hidden': 'true' });
    const kutu = el('div', { class: 'sayfa', role: 'dialog', 'aria-modal': 'true', 'aria-label': baslik, tabindex: '-1' }, tut, govde);
    const perde = el('div', { class: 'perde' }, kutu);
    let bitti = false;
    const kapat = () => {
      if (bitti) return;
      bitti = true;
      acikSayfa = null;
      sus();
      document.removeEventListener('keydown', tus);
      perde.classList.add('kapanir');
      ekran.removeAttribute('inert');
      Dock.dockDurdur(false);
      if (once && once.isConnected) once.focus({ preventScroll: true });
      setTimeout(() => perde.remove(), 230);
    };
    const tus = (e) => e.key === 'Escape' && kapat();
    let y0 = null;
    tut.addEventListener('pointerdown', (e) => { y0 = e.clientY; tut.setPointerCapture(e.pointerId); });
    tut.addEventListener('pointermove', (e) => { if (y0 !== null) kutu.style.transform = `translateY(${Math.max(0, e.clientY - y0)}px)`; });
    const birakti = (e) => {
      if (y0 === null) return;
      const cekti = e.clientY - y0;
      y0 = null;
      if (cekti > 80) kapat();
      else kutu.style.transform = '';
    };
    tut.addEventListener('pointerup', birakti);
    tut.addEventListener('pointercancel', birakti);
    perde.addEventListener('click', (e) => e.target === perde && kapat());
    document.addEventListener('keydown', tus);
    document.body.append(perde);
    ekran.setAttribute('inert', '');
    Dock.dockDurdur(true);
    kutu.focus({ preventScroll: true });
    acikSayfa = kapat;
    return kapat;
  };

  // ---- ortak parçalar ----
  let logoCizim;
  const logo = () => el('span', { class: 'logo', html: logoCizim, 'aria-hidden': 'true' });
  /** hafta: ana ekranda logonun yerinde haftanın küçük halkası durur */
  const marka = (hafta) => el('h1', { class: 'marka' }, hafta || logo(), AD);
  /** Haftanın küçük halkası, ana ekranda uygulamanın adının yanında */
  const kHalka = (parca, sirada, etiket) => el('span', { class: 'kHalka', role: 'img', 'aria-label': etiket, html: Dock.halkaSvg(parca, { sirada, sade: true }) });
  /** Haftanın halkası: g gününün haftasında çalışılan her gün bir parça, hedef Günebakan'daki zincirinki. yeni: kendi kendine çizilen parça */
  const haftaHalkasi = (g = bugun(), yeni = false) => {
    const h = Kayit.halka(S, g);
    // Ortada bütün günler durur ki pazartesi sıfıra dönmesin. Haftanın sayısını halkanın parçaları söyler
    const t = Kayit.calisilan(S).length;
    const parca = Array.from({ length: h.hedef }, (_, i) => (i < h.dolu ? 1 : null));
    const son = h.dolu - 1;
    const sirada = Kayit.pazartesi(g) === Kayit.pazartesi(bugun()) && Kayit.basladi(S, g) ? Dock.siradaki(h, (new Date(`${bugun()}T00:00:00Z`).getUTCDay() + 6) % 7) : -1;
    return el('div', { class: h.hedef && h.dolu === h.hedef ? 'halka tam' : 'halka', role: 'img', 'aria-label': iki(`Toplam ${t} gün. Bu hafta ${h.n} gün çalıştın, ${h.hedef ? `hedefin ${h.hedef} gün` : 'zincirin dinleniyor'}`, `${cogul(t, 'day')} in total. You studied on ${cogul(h.n, 'day')} this week, ${h.hedef ? `your goal is ${cogul(h.hedef, 'day')}` : 'your chain is resting'}`) },
      el('div', { html: Dock.halkaSvg(parca, { sirada, yeni: yeni && h.sayilan <= h.hedef ? son : -1 }) }),
      el('div', { class: 'sayi', 'aria-hidden': 'true' }, el('b', {}, t ? String(t) : iki('İlk', 'First')), el('span', {}, t ? iki('gün çalıştın', t === 1 ? 'day studied' : 'days studied') : iki('dersin', 'lesson'))));
  };
  /** Haftanın küçük halkası, ana ekranda uygulamanın adının yanında */
  const kucukHalka = () => {
    const h = Kayit.halka(S, bugun());
    return kHalka(Array.from({ length: h.hedef }, (_, i) => (i < h.dolu ? 1 : null)), Kayit.basladi(S, bugun()) ? Dock.siradaki(h, (new Date(`${bugun()}T00:00:00Z`).getUTCDay() + 6) % 7) : -1, iki(`Bu hafta ${h.n} gün çalıştın, ${h.hedef ? `hedefin ${h.hedef} gün` : 'zincirin dinleniyor'}`, `You studied on ${cogul(h.n, 'day')} this week, ${h.hedef ? `your goal is ${cogul(h.hedef, 'day')}` : 'your chain is resting'}`));
  };
  /** Ana ekranın başı: dersin konuşması. Adımlar bittikçe senin cümlelerin yanar, sıradaki çerçeveli durur. İlk adım dinlemektir, o bitene kadar yazı görünmez */
  const konusma = (n) => {
    const l = H.konusma.slice(0, 6);
    const benim = l.filter((x) => x.k === 'b').length;
    const yanik = Math.round((n * benim) / H.gunler.length);
    let j = 0;
    return el('div', { class: 'sohbet', lang: n ? 'en' : null, role: 'group', 'aria-label': iki(`${H.ad} konuşması`, `The conversation: ${H.ad}`) }, l.map((x) => {
      const b = x.k === 'b' ? ++j : 0;
      const hal = !b ? '' : b <= yanik ? ' yanik' : b === yanik + 1 ? ' sirada' : '';
      return n ? el('p', { class: `soz${b ? ' benim' : ''}${hal}` }, x.en) : el('p', { class: `soz gizli${b ? ' benim' : ''}${hal}`, 'aria-hidden': 'true' }, el('i', { style: `width:${Math.min(62, 18 + x.en.length * 1.7)}%` }));
    }));
  };
  /** Halkanın altında yalnızca gerektiği gün duran satır: "2 gün kaldı, 1 boş günün var" (ortak/bosgun.js) */
  const bosSatir = () => {
    const h = Kayit.halka(S, bugun());
    const y = S.ayar.zincir && Dock.haftaSozu({ gunler: h.gunler, hedef: h.hedef, bugun: (new Date(`${bugun()}T00:00:00Z`).getUTCDay() + 6) % 7 });
    return y && el('p', { class: 'bosGun', role: 'status' }, y);
  };
  const parcaBoya = (w, on, sira = 0) => {
    const a = tazelik(w);
    return el('button', { type: 'button', class: `boya${a <= 0.5 ? ' sol' : ''}${a < 0.2 ? ' bitik' : ''}`, on, style: `--s:${sira}`, 'aria-label': `${w}, ${a <= 0.5 ? iki('solmak üzere', 'fading') : iki('taze', 'fresh')}` }, el('b', { lang: 'en' }, w));
  };
  /** İç ekranın başlığı docklu olursa altında dock durur */
  const docklu = (n) => ([n].flat()[0].setAttribute('data-dock', '1'), n);
  const ust = (yazi, sag) => el('div', { class: 'ust' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': iki('Ana ekrana dön', 'Back to the home screen'), on: eve, html: ikon('geri', 26) }), el('h1', {}, yazi), sag && el('span', {}, sag));
  let sonOran = 0;
  /** Çizgi bir önceki yerinden yeni yerine akar */
  const cizgi = (oran) => {
    const i = el('i');
    const once = oran < sonOran ? 0 : sonOran;
    i.style.transform = `scaleX(${once})`;
    sonOran = oran;
    requestAnimationFrame(() => requestAnimationFrame(() => { i.style.transform = `scaleX(${oran})`; }));
    return el('div', { class: 'cizgi', role: 'progressbar', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(oran * 100)), 'aria-label': iki('İlerleme', 'Progress') }, i);
  };
  const sesUyari = () => sesYok() && el('p', { class: 'uyari' }, iki('Bu cihazda İngilizce konuşan bir ses bulunamadı. Cümleler yazıyla sürer.', 'No English voice was found on this device. Sentences continue in writing.'));
  const karis = (l) => {
    const a = [...l];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const kelimeSayfasi = (w) => {
    const k = C.kelimeler[w];
    const sonraki = YARI[S.kelime[w].d] - gunFarki(S.kelime[w].t, bugun());
    const cal1 = calDugme(() => dizi(() => soyle(w, 0.8), () => soyle(k.en)), 'cal', '', 34, 'currentColor', { 'aria-label': iki('Dinle', 'Listen') });
    sayfa(w,
      el('div', { class: 'kelimeBas' }, el('div', {}, el('div', { class: 'buyuk', lang: 'en' }, w), el('div', { class: 'anlam' }, k.tr)), cal1),
      ornekDugme(k),
      el('p', { class: 'sessiz', style: 'margin-top:12px' }, sonraki <= 0 ? iki('Solmak üzere, bugün tazeleyebilirsin.', 'It’s about to fade, you can refresh it today.') : sonraki === 1 ? iki('Yarın solmaya başlar.', 'It starts to fade tomorrow.') : iki(`${sonraki} gün sonra solmaya başlar.`, `It starts to fade in ${cogul(sonraki, 'day')}.`)));
    calarken(cal1, () => dizi(() => soyle(w, 0.8), () => soyle(k.en)));
  };

  // ---- hesap ve eşitleme ----
  let hesap = null; // { uid, eposta, ad, resim }
  let profil = null; // Günebakan'da seçilen ad ve resim
  /** Oturumun açık ya da kapalı olduğu öğrenildi mi */
  let oturumBelli = false;
  let zincirler = null;
  /** Öteki yan uygulamaların özetleri (ortak/soz.js) */
  let yanlar = {};
  /** Günebakan'da yazılan haftanın cümleleri */
  let cumleler = {};
  let esitliyor = null;
  let hesapHata = '';
  /** Google'dan yeni dönüldü, giriş tamamlanıyor (ana ekran simgesinden giriş) */
  let donuyor = location.hash.startsWith('#giris&');
  const NEDEN = {
    'auth/popup-blocked': iki('Tarayıcı giriş penceresini engelledi. Açılır pencereye izin verip yeniden dene.', 'Your browser blocked the sign-in window. Allow pop-ups and try again.'),
    'auth/network-request-failed': iki('İnternet bağlantısı yok. Bağlanınca yeniden dene.', 'No internet connection. Try again once you’re online.'),
    'auth/unauthorized-domain': iki('Google ile giriş bu adreste çalışmıyor.', 'Google sign-in doesn’t work at this address.'),
    'permission-denied': iki('Google kaydına ulaşılamadı. Çıkış yapıp yeniden gir.', 'Couldn’t reach your Google data. Sign out and sign in again.'),
    unavailable: iki('İnternet yok. Çalışman bu cihazda duruyor, bağlanınca gönderilir.', 'No internet. Your work stays on this device and is sent once you’re online.'),
  };
  const neden = (e) => {
    const kod = (e && e.code) || '';
    if (kod === 'auth/popup-closed-by-user' || kod === 'auth/cancelled-popup-request') return '';
    if (!navigator.onLine) return NEDEN.unavailable;
    return NEDEN[kod.replace('firestore/', '')] || iki(`Google’a bağlanılamadı. Çalışman bu cihazda duruyor.${kod ? ` (${kod})` : ''}`, `Couldn’t connect to Google. Your work stays on this device.${kod ? ` (${kod})` : ''}`);
  };
  /** Ayarlardaki Google girişinden dönüldü. Kaydı ilkAcilis ile hesabaBaglan getirir */
  const donusBitti = (e) => {
    donuyor = false;
    if (!e) return;
    hesapHata = neden(e);
    if (hesapHata) sayfa(iki('Giriş', 'Sign in'), el('h2', {}, iki('Giriş yapılamadı', 'Couldn’t sign you in')), el('p', {}, hesapHata));
  };
  const evdeMi = () => !!ekran.querySelector('[data-ev]') && !acikSayfa;
  /** Zincirlerin durduğu yer: hesap ya da girişsizse bu cihazdaki Günebakan. İkisi de yoksa null */
  const kaynak = () => (S.uid ? (hesap && S.uid === hesap.uid && window.DileGelBulut) || null : hesap ? null : Dock.yerel('ingilizce'));
  /** Zincire işlensin mi, daha seçilmedi */
  const bagSor = () => !S.ayar.zincir && !S.ayar.zincirsiz && Kayit.calisilan(S).length > 0 && !!kaynak();
  /** Hesaptaki kayıtla buradakini birleştirir, farkı gönderir */
  const esitle = () => {
    if (esitliyor) return esitliyor;
    const B = kaynak();
    if (!B) return Promise.resolve(false);
    const uid = S.uid;
    esitliyor = (async () => {
      const uzak = await B.oku(uid);
      profil = uzak.profil;
      if (S.uid !== uid) return false;
      zincirler = uzak.zincirler;
      yanlar = uzak.yan || {};
      cumleler = uzak.cumleler || {};
      const once = Kayit.agac(S);
      Object.assign(S, Kayit.birlestir(once, uzak.kayit));
      haftayiKur();
      if (S.gun && S.gun.n !== hafta(S.gun.s).adim.length) S.gun = null;
      const karar = Dock.bagKarari({ uygulama: 'ingilizce', zincirler, ozet: uzak.ozet, z: S.ayar.bag, secildi: !!S.ayar.zincir || !!S.ayar.zincirsiz });
      if (karar) {
        const ayni = S.ayar.zincir && karar.zincir && S.ayar.zincir.id === karar.zincir.id;
        S.ayar = { ...S.ayar, zincir: karar.zincir && { id: karar.zincir.id, ad: karar.zincir.name }, zincirsiz: !karar.zincir, bag: karar.z, z: Date.now() };
        if (!ayni) S.bekleyen = karar.zincir ? Kayit.calisilan(S) : [];
      }
      const z = S.ayar.zincir && zincirler.find((c) => c.id === S.ayar.zincir.id);
      const ilk = Kayit.calisilan(S)[0];
      if (z && ilk < z.start && Dock.kendiZinciri('ingilizce', z)) {
        await B.baslat(uid, z.id, ilk);
        z.start = ilk;
      }
      if (z) {
        // Halka burada da oradaki hedefle çizilir
        const t = B.zincirBilgisi(z, bugun());
        if (!Kayit.ayni(t, S.ayar.zincir)) S.ayar = { ...S.ayar, zincir: t, z: Date.now() };
      }
      const son = Kayit.agac(S);
      const degisti = !Kayit.ayni(once, son);
      yaz(true);
      if (!Kayit.ayni(son, uzak.kayit)) await B.yaz(uid, son);
      if (z && S.bekleyen.length) {
        const gunler = [...S.bekleyen];
        const gidecek = gunler.filter((g) => g >= z.start && B.istenir(z, g));
        const isaret = Object.fromEntries(gidecek.map((g) => [g, 1]));
        if (gidecek.length) await B.isaretle(uid, z.id, isaret, z.ortak, B.donusFarki(z, isaret));
        S.bekleyen = S.bekleyen.filter((g) => !gunler.includes(g));
        yaz(true);
      }
      // Günebakan'a iki dilde yazılır: orada dil değişince buranın açılması beklenmez
      const yazilar = () => {
        const c = icerikte(Dock.dil());
        const adimlar = c.seviyeler.A1.haftalar[0].gunler.map((g) => g.adim);
        return { haftalar: Kayit.haftalar(S, adimlar), aylar: Kayit.aylar(S), izler: Kayit.izler(S, (x) => dersAdi(x, c), adimlar.length) };
      };
      const ozet = { zincir: z ? z.id : '', ...Dock.dilIle('tr', yazilar), en: Dock.dilIle('en', yazilar), z: S.ayar.bag || 0 };
      if (!Dock.ozetGuncel(ozet, uzak.ozet, Kayit.ayni)) await B.ozetYaz(uid, ozet);
      hesapHata = '';
      if ((degisti || (bagSor() && !ekran.querySelector('[data-bag]'))) && evdeMi()) ana(null);
      // Seviyesi hesabında duran, yeni cihazda bir daha seçmez
      else if (ekran.querySelector('[data-seviyesor]') && Kayit.seviye(S)) ana('ileri');
      return true;
    })()
      .catch((e) => {
        hesapHata = neden(e);
        return false;
      })
      .finally(() => { esitliyor = null; });
    return esitliyor;
  };
  const girisYap = async (sonra) => {
    const B = window.DileGelBulut;
    if (!B) {
      hesapHata = navigator.onLine ? iki('Giriş hazırlanıyor, birkaç saniye sonra yeniden dokun.', 'Sign-in is getting ready, tap again in a few seconds.') : NEDEN.unavailable;
      return sonra(false);
    }
    try {
      await B.giris();
      hesapHata = '';
      sonra(true);
    } catch (e) {
      hesapHata = neden(e);
      sonra(false);
    }
  };
  const hesabaBaglan = (h) => {
    hesap = h;
    oturumBelli = true;
    if (!h) {
      if (evdeMi()) ana(null);
      return;
    }
    if (S.uid !== h.uid) {
      // Başka bir hesabın kaydı bu hesaba karışmaz. Girişsiz çalışma ise hesaba taşınır.
      if (S.uid) { S = Kayit.bos(); haftayiKur(); sesleriSil(); }
      S.uid = h.uid;
      // Yedek sayfasından bu hesap için bırakılan dosya varsa şimdi alınır
      Dock.yedekAl(KEY, S, Kayit);
      yaz(true);
      if (evdeMi()) ana(null);
    }
    esitle();
  };
  const bulutuAc = () => {
    window.addEventListener('bulut-hazir', () => {
      window.DileGelBulut = window.BulutKur('ingilizce', 'dilegel');
      window.DileGelBulut.dinle(hesabaBaglan);
      window.DileGelBulut.donus.then((d) => d && donusBitti(), donusBitti);
    }, { once: true });
    const s = el('script', { src: '../ortak/bulut.js?v=9', async: true });
    s.onerror = () => {
      s.remove();
      if (donuyor) donusBitti({ code: 'unavailable' });
    };
    document.head.append(s);
  };

  // ---- ilk açılış ----
  /**
   * Ayrı bir giriş ekranı yoktur (1 Ocak 2027, kullanıcı kararı): oturum Günebakan'ınkidir, uygulama doğrudan açılır.
   * Kayıt hesapta olabilecekse önce o beklenir, yoksa ilk soruların cevabı hesaptaki kaydın üstüne yazılır (ortak/kapi.js)
   */
  function ilkAcilis(yon) {
    const gir = () => {
      S.girdi = true;
      yaz(true);
      ana(yon);
    };
    const k = Dock.kapi({ donuyor, hesap });
    if (k === 'gir') return gir();
    if (k === 'disari') return location.replace('../');
    goster(yon, ...Dock.bekleEkrani(logoCizim));
    Dock.kaydiBekle({ belli: () => oturumBelli && !donuyor, hesap: () => hesap, esitle: () => esitliyor || esitle() }).then((sonuc) => {
      if (!ekran.querySelector('[data-bekle]')) return;
      if (sonuc === 'gir') gir();
      else goster(null, ...Dock.kapaliEkrani(sonuc));
    });
  }

  // ---- ana ekran ----
  /** Docktaki kendi halkası */
  const bitenGun = () => hafta().adim.length;
  /** Bu kadar gün çalışılmadıysa ana ekranda kendi ilk anlatışı önerilir */
  const ARA = 7;
  /** Bu cihazda duran ilk anlatışını çalan satır */
  const sesDugmesi = (ses) => {
    const b = el('button', { type: 'button', class: 'serit' }, Dock.im('mik'), el('span', {}, el('b', {}, iki('İlk anlatışını dinle', 'Listen to your first story')), el('span', {}, iki('Kendi sesin burada duruyor', 'Your own voice is still here'))), el('span', { html: calIkon(22) }));
    b.addEventListener('click', () => calarken(b.lastChild, () => dizi(() => cal(ses))));
    return b;
  };
  /** Aradan dönene kendi sesi: ilk kaydı bu cihazda duruyorsa ana ekrandaki tek önerinin yerine geçer */
  const sesimSatiri = (oneri) => {
    const son = Kayit.calisilan(S).sort().pop();
    if (!son || gunFarki(son, bugun()) < ARA) return oneri;
    const yer = el('div', {}, oneri);
    getir(sesAdi('ilk')).then((ilk) => {
      if (!ilk || !yer.isConnected) return;
      yer.replaceChildren(sesDugmesi(ilk));
    }).catch(() => {});
    return yer;
  };
  const bugunBitti = () => hafta().adim[bitenGun() - 1] === bugun();
  /** Günün kelimeleri. Bilinenlerin yerine önce geçmiş günlerde kalanlar, sonra yedekten yenileri gelir */
  const gununKelimeleri = (n) => {
    const bilmez = (l) => l.filter((w) => !S.kelime[w]);
    return [...bilmez(H.gunler[n].kelime), ...bilmez(H.gunler.slice(0, n).flatMap((g) => g.kelime)), ...bilmez(H.yedek)].slice(0, 4);
  };
  const maddeler = (n) => {
    const g = yarim();
    const solan = solanlar().length;
    const say = (g ? g.kelime : gununKelimeleri(n)).length;
    const l = [];
    if (solan) l.push([iki(`${solan} solan kelime`, cogul(solan, 'fading word')), false]);
    if (say) l.push([g && g.kelimeBitti ? iki('Yeni kelimeler', 'New words') : iki(`${say} yeni kelime`, cogul(say, 'new word')), !!(g && g.kelimeBitti)]);
    l.push([`${H.gunler[n].adim}: ${H.gunler[n].ne}`, false]);
    return l;
  };
  function ana(yon = 'geri') {
    sus();
    kaydiBirak();
    if (acikSayfa) acikSayfa();
    if (!S.girdi) return ilkAcilis(yon);
    if (!Kayit.seviye(S)) return seviyeSor(yon);
    haftayiKur();
    if (Object.keys(SESLER).length) hepsiniIndir();
    const n = bitenGun();
    const tam = n >= H.gunler.length;
    const adimlar = H.gunler.map((g, i) =>
      dugme(g.adim, i < n ? () => adimAc(i, eve) : gunBasla, i < n ? 'oldu' : i === n ? 'simdi' : '', { disabled: i > n, 'aria-label': i < n ? iki(`${g.adim}, bitti. Tekrar aç`, `${g.adim}, done. Open again`) : i === n ? iki(`${g.adim}, sıradaki`, `${g.adim}, next`) : iki(`${g.adim}, henüz açılmadı`, `${g.adim}, not open yet`) }));
    const orta = [];
    if (tam) {
      orta.push(dugme(iki('Hikâyeni yeniden anlat', 'Tell your story again'), () => adimAc(H.gunler.length - 1, eve)));
      orta.push(el('p', { class: 'sessiz' }, iki(`${seviye()} için ikinci ders henüz hazır değil. Kelimelerin solmaya devam eder, Kelimeler’e girip tazeleyebilirsin.`, `The second lesson for ${seviye()} isn’t ready yet. Your words keep fading, open Words to refresh them.`)));
    } else if (bugunBitti()) {
      orta.push(el('div', { class: 'tamamlandi' }, el('span', { class: 'kutucuk dolu', html: ikon('tik', 20) }), el('div', {}, el('b', {}, iki('Bugünlük tamam', 'Done for today')), el('span', {}, iki(`Yarın: ${H.gunler[n].adim}`, `Tomorrow: ${H.gunler[n].adim}`)))));
      orta.push(dugme(iki('Sıradakini şimdi yap', 'Do the next one now'), gunBasla, 'dugme bos'));
    } else {
      const y = yarim();
      const surdu = y && (y.i > 0 || y.kuyruk || y.kelimeBitti);
      orta.push(el('p', { class: 'sessiz' }, maddeler(n).filter(([, bitti]) => !bitti).map(([t]) => t).join(', ')));
      orta.push(dugme(surdu ? iki('Kaldığın yerden devam et', 'Carry on where you left off') : iki('Başla', 'Start'), gunBasla));
    }
    // Tek satır önerilir: seviyesini hiç seçmemiş olana önce o, kelime testi ilk dersten sonra
    const ust1 = Kayit.SEVIYELER[Kayit.SEVIYELER.indexOf(seviye()) + 1];
    const olc = olcumDurumu();
    const oneri = !S.ayar.seviye ? [iki('Dersler seviyene göre', 'Lessons that fit your level'), iki('Seviyeni bul ya da seç', 'Find your level or choose it'), () => seviyeSor('ileri')]
      : tam && ust1 && !hafta(ust1).adim.length ? [iki(`${ust1} seviyesine bak`, `Look at level ${ust1}`), C.seviyeler[ust1].haftalar[0].ad, seviyeSec]
      : olc && n > 0 ? [olc, iki('3-4 dakikalık test', 'A 3 to 4 minute test'), olcumBasla] : null;
    goster(yon,
      el('div', { class: 'bas', 'data-ev': '1' }, marka(kucukHalka()), el('span', { class: 'basSag' }, el('button', { type: 'button', class: 'basKonu basSeviye', 'aria-label': iki(`Seviyen ${seviye()}, değiştir`, `Your level is ${seviye()}, change it`), on: seviyeSec }, seviye()), el('button', { type: 'button', class: 'basKonu', 'aria-label': iki('Kelimelerim', 'My words'), on: () => kelimelerim(), html: `<i>${Dock.simge('kelime', 28)}</i><span>${iki('Kelimeler', 'Words')}</span>` }), el('button', { type: 'button', class: 'yuvarlak', 'aria-label': iki('Ayarlar', 'Settings'), on: ayarlar, html: Dock.simge('ayar', 28) }))),
      el('div', { class: 'haftaBas' }, el('b', {}, H.ad), el('span', {}, tam ? iki('Ders bitti', 'Lesson finished') : bugunBitti() ? iki(`Sırada ${n + 1}. adım`, `Step ${n + 1} is next`) : iki(`${n + 1}. adım, 12 dakika`, `Step ${n + 1}, 12 minutes`))),
      konusma(n),
      el('div', { class: 'adimlar' }, adimlar),
      // Dersler bittiyse bugün yapılacak ders yoktur, söz de çıkmaz
      !tam && bosSatir(),
      el('div', { class: 'yigin' }, orta),
      S.uid && oturumBelli && !hesap && el('button', { type: 'button', class: 'serit', on: ayarlar }, Dock.im('kilit'), el('span', {}, el('b', {}, iki('Oturumun kapandı', 'You’ve been signed out')), el('span', {}, iki('Kaydın yalnızca bu cihazda', 'Kept only on this device'))), el('span', { html: ikon('ileri', 22) })),
      bagSor() && el('button', { type: 'button', class: 'serit', 'data-bag': '1', on: () => zincirSec(() => evdeMi() && ana(null)) }, Dock.im('zincir'), el('span', {}, el('b', {}, iki('Zincirine de işlensin mi?', 'Mark your chain too?')), el('span', {}, iki('Zincirini sen seçersin', 'You choose the chain'))), el('span', { html: ikon('ileri', 22) })),
      yazamadi && el('p', { class: 'uyari' }, iki('Bu tarayıcı kayıt tutmaya izin vermiyor. Gizli sekmedeysen normal sekmede aç.', 'This browser doesn’t allow saving data. If you’re in a private tab, open it in a normal one.')),
      !bagSor() && sesimSatiri(oneri && el('button', { type: 'button', class: 'serit', on: oneri[2] }, Dock.im(S.ayar.seviye && oneri[2] === olcumBasla ? 'test' : 'seviye'), el('span', {}, el('b', {}, oneri[0]), el('span', {}, oneri[1])), el('span', { html: ikon('ileri', 22) }))),
    );
  }

  // ---- günün akışı: solanlar, yeni kelimeler, konuşma ----
  function gunBasla() {
    const n = bitenGun();
    if (!yarim()) {
      S.gun = { s: seviye(), n, kelime: gununKelimeleri(n), i: 0, kelimeBitti: false, adimda: 0 };
      yaz(true);
    }
    // Yarım kalan adım kaldığı cümleden açılır
    const yer = { al: () => (S.gun && S.gun.adimda) || 0, koy: (i) => { if (S.gun) { S.gun.adimda = i; yaz(true); } } };
    const konusma = () => adimAc(n, () => gunBitti(n), yer);
    const yeni = () => (S.gun.kelimeBitti ? konusma() : yeniKelimeler(konusma));
    if (solanlar().length && !S.gun.kelimeBitti && !S.gun.kuyruk) tekrar(yeni);
    else yeni();
  }
  /** Halka kapanınca arada bir kendi eski sözü ya da bu cihazda duran ilk anlatışı (ortak/soz.js). Yoksa null. yerine: ses kaydı bulunamazsa duracak yazı */
  const eskiSoz = (g, yerine) => {
    if (!S.ayar.zincir) return null;
    const h = hafta();
    const ilkGun = h.once && h.once.length ? [...h.once].sort().pop() : (h.adim || [])[H.gunler.length - 1];
    const s = Dock.eskiSoz({ zincir: S.ayar.zincir.id, hafta: Kayit.pazartesi(g), liste: [...Dock.sozListesi(zincirler || [], yanlar, S.ayar.zincir.id, cumleler), ...(ilkGun ? [{ g: ilkGun, m: sesAdi('ilk'), tur: 'ses' }] : [])] });
    if (!s) return null;
    if (s.tur !== 'ses') return el('div', { class: 'eskiSoz' }, el('span', {}, Dock.sozYeri(s)), el('b', {}, `“${s.m}”`));
    const yer = el('div', {}, yerine);
    getir(s.m).then((ses) => {
      if (!ses || !yer.isConnected) return;
      yer.replaceChildren(sesDugmesi(ses));
    }).catch(() => {});
    return yer;
  };
  /** g: dersin sayılacağı gün. Gece yarısı geçtiyse ve dün ders yoksa önce hangi gün olduğu sorulur */
  function gunBitti(n, g = null) {
    sus();
    let ilkMi = false;
    if (bitenGun() === n) {
      const h = hafta();
      const dun = isoGun(new Date(Date.now() - 864e5));
      if (!g && Dock.geceMi() && !Object.values(S.hafta).some((x) => x.adim.some((a) => a >= dun))) {
        return iceri(
          el('div', { class: 'bitti' }, el('h1', {}, iki('Hangi gün için?', 'Which day?')), el('p', { class: 'sessiz' }, iki('Gece yarısı geçti, bu çalışma hangi güne yazılsın?', 'It’s past midnight. Which day should this count for?'))),
          el('div', { class: 'alt' }, dugme(iki(`Dün, ${tarih(dun)}`, `Yesterday, ${tarih(dun)}`), () => gunBitti(n, dun)), dugme(iki(`Bugün, ${tarih(bugun())}`, `Today, ${tarih(bugun())}`), () => gunBitti(n, bugun()), 'dugme bos')),
        );
      }
      const gun = g || bugun();
      ilkMi = !Kayit.calisilan(S).includes(gun) && Kayit.islenir(S, gun);
      S.hafta[haftaAdi()] = { ...h, n: h.n || 0, adim: [...h.adim, gun] };
      S.gun = null;
      if (S.ayar.zincir && !S.bekleyen.includes(gun)) S.bekleyen.push(gun);
      yaz();
    }
    const tam = bitenGun() >= H.gunler.length;
    const h = Kayit.halka(S, g || bugun());
    const z = S.ayar.zincir;
    const gunes = z && (g || bugun()) === bugun() && bugunBitti() && Kayit.islenir(S, bugun()) && Dock.gunesKoy(z.id, bugun());
    const not = el(gunes ? 'span' : 'p', { class: gunes ? null : 'sessiz', role: 'status' }, gunes && (S.bekleyen.length ? iki('İşaretleniyor', 'Marking') : iki('Günebakan’da işaretlendi', 'Marked in Günebakan')));
    const kutu = gunes ? el('div', { class: 'gunebakan' }, el('i', { html: gunes.svg }), el('span', {}, el('b', {}, iki('Yaptım', 'I did it')), not, el('span', { class: 'kalan' }, gunes.yazi))) : not;
    const kapandi = ilkMi && h.sayilan === h.hedef;
    const siradaki = el('p', { class: 'sessiz' }, tam ? iki(`“${H.ad}” dersinin beş adımını da bitirdin.`, `You finished all five steps of “${H.ad}”.`) : g && g !== bugun() ? iki(`Sırada: ${H.gunler[n + 1].adim}. Kelimeler bir gün sonra solmaya başlar.`, `Next: ${H.gunler[n + 1].adim}. The words start to fade in a day.`) : iki(`Yarın: ${H.gunler[n + 1].adim}. Bugünün kelimeleri yarın solmaya başlar.`, `Tomorrow: ${H.gunler[n + 1].adim}. Today’s words start to fade tomorrow.`));
    iceri(
      el('div', { class: 'bitti' },
        haftaHalkasi(g || bugun(), ilkMi),
        el('h1', {}, kapandi ? iki('Halkan kapandı', 'Your ring is closed') : tam ? iki('Ders bitti', 'Lesson finished') : g && g !== bugun() ? iki('Dün tamam', 'Yesterday is done') : iki('Bugünlük tamam', 'Done for today')),
        (kapandi && eskiSoz(g || bugun(), siradaki)) || siradaki, kutu),
      el('div', { class: 'alt' }, tam && calDugme(hikayeDinle, 'dugme bos', iki('Hikâyeni dinle', 'Listen to your story'), 20), dugme(...Dock.bitince([iki('Ana ekran', 'Home screen'), eve], () => Promise.resolve(esitliyor).then(() => Object.keys(S.bekleyen).length && esitle())))),
    );
    if (S.ayar.zincir && S.bekleyen.length) {
      Promise.resolve(esitliyor).then(() => esitle()).then(() => {
        const ad = S.ayar.zincir ? S.ayar.zincir.ad : iki('İngilizce', 'English');
        // İş günü zincirine hafta sonu, tatil ve izin günü yazılmaz; ders burada durur
        not.textContent = S.ayar.zincir && !Kayit.islenir(S, g || bugun()) ? iki(`${g && g !== bugun() ? 'O gün' : 'Bugün'} iş günü değil, “${ad}” zinciri değişmedi.`, `${g && g !== bugun() ? 'That day' : 'Today'} isn’t a workday, so the “${ad}” chain didn’t change.`) : S.bekleyen.length ? iki(`Günebakan’daki “${ad}” internete bağlanınca işaretlenecek.`, `“${ad}” will be marked in Günebakan once you’re online.`) : iki(`Günebakan’da “${ad}” işaretlendi`, `“${ad}” is marked in Günebakan`);
      });
    }
  }

  // ---- yeni kelimeler ----
  function yeniKelimeler(son) {
    const G = S.gun;
    const liste = G.kelime;
    const yedek = () => H.yedek.find((w) => !S.kelime[w] && !liste.includes(w));
    const tamam = () => {
      G.kelimeBitti = true;
      delete G.kuyruk;
      yaz(true);
      sonOran = 0;
      son();
    };
    const kart = () => {
      if (G.i >= liste.length) return liste.length ? alistir() : tamam();
      const w = liste[G.i];
      const k = C.kelimeler[w];
      const dinlet = () => dizi(() => soyle(w, 0.8), () => soyle(k.en));
      const cal1 = calDugme(dinlet, 'cal', '', 34, 'currentColor', { 'aria-label': iki('Tekrar dinle', 'Listen again') });
      iceri(
        ust(iki('Yeni kelimeler', 'New words'), `${G.i + 1} / ${liste.length}`),
        el('div', { class: 'kelime' },
          el('div', { class: 'kelimeBas' }, el('div', {}, el('div', { class: 'buyuk', lang: 'en' }, w), el('div', { class: 'anlam' }, k.tr)), cal1),
          ornekDugme(k),
          sesUyari()),
        el('div', { class: 'alt' }, el('div', { class: 'iki' },
          dugme(iki('Biliyorum', 'I know it'), () => {
            // Bilinen kelimeyle vakit geçmez: seyrek sorulur, yerine yedekten yenisi gelir
            boya(w, BILDIGI);
            const y = yedek();
            if (y) liste[G.i] = y;
            else liste.splice(G.i, 1);
            yaz(true);
            kart();
          }, 'dugme bos'),
          dugme(iki('Öğreneceğim', 'I’ll learn it'), () => { G.i++; yaz(true); kart(); }))),
      );
      calarken(cal1, dinlet);
    };
    function alistir() {
      if (!G.kuyruk) {
        G.kuyruk = [...karis(liste).map((w) => ['duy', w]), ...karis(liste).map((w) => ['bosluk', w]), ...karis(liste).map((w) => ['hatirla', w])].map(([t, w]) => ({ t, w }));
        G.biten = 0;
        sonOran = 0;
        yaz(true);
      }
      const toplam = liste.length * 3;
      const sonraki = () => {
        if (!G.kuyruk.length) {
          liste.forEach((w) => boya(w, 0));
          return tamam();
        }
        const s = G.kuyruk[0];
        const cevap = (dogru) => {
          G.kuyruk.shift();
          if (dogru) G.biten++;
          else G.kuyruk.splice(Math.min(2, G.kuyruk.length), 0, s);
          yaz(true);
          sonraki();
        };
        ({ duy: soruDuy, bosluk: soruBosluk, hatirla: soruHatirla })[s.t](s.w, liste, G.biten / toplam, cevap);
      };
      sonraki();
    }
    kart();
  }
  const ornekDugme = (k) => {
    const b = el('button', { type: 'button', class: 'ornek' }, el('b', { lang: 'en' }, k.en), k.trc && el('span', {}, k.trc));
    b.addEventListener('click', () => calarken(b, () => de(k.en, 0.65)));
    return b;
  };
  /** `uyar` listesi yalnızca kendi seviyesinin kelimelerini tanır, başka seviyeden öğrenilen kelime o soruya şık olmaz */
  const secenekler = (w, ks, metin, uyar, yanlis) => karis([w, ...(yanlis || Kayit.yanlislar(w, ks, kelimeler().filter((x) => !uyar.length || C.kelimeler[x].uyar), H.gunler.flatMap((g) => g.kelime), uyar, karis))]).map((x) => [x, metin(x)]);
  /** Yanlışta doğrusu gösterilir, soru biraz sonra yeniden gelir */
  const sec = (w, ks, metin, dil, cevap, sonra, uyar = [], yanlis = null) => {
    const kutu = el('div', { class: 'secenek' });
    const alt = el('div', { class: 'alt', style: 'min-height:74px' });
    secenekler(w, ks, metin, uyar, yanlis).forEach(([x, m]) => {
      const b = dugme([el('span', {}, m)], () => {
        if (kutu.dataset.bitti) return;
        kutu.dataset.bitti = '1';
        [...kutu.children].forEach((c) => {
          if (c.dataset.w !== w) return;
          c.classList.add('dogru');
          c.insertAdjacentHTML('beforeend', ikon('tik', 24));
        });
        if (x !== w) b.classList.add('yanlis');
        sonra();
        const d = dugme(x === w ? iki('Devam', 'Continue') : iki('Tamam, tekrar sorulsun', 'OK, ask me again'), () => cevap(x === w), 'dugme belir');
        alt.append(d);
        d.focus({ preventScroll: true });
        alt.scrollIntoView({ block: 'nearest' });
      }, '', { 'data-w': x, lang: dil });
      kutu.append(b);
    });
    return [kutu, alt];
  };
  function soruDuy(w, ks, oran, cevap) {
    const yazi = el('div', { class: 'buyuk', lang: 'en', 'aria-live': 'polite' }, sesYok() ? w : '');
    const calan = calDugme(() => de(w, 0.75), 'cal', '', 34, 'currentColor', { 'aria-label': iki('Tekrar dinle', 'Listen again') });
    iceri(ust(iki('Alıştırma', 'Practice')), cizgi(oran), el('div', { class: 'kelime' }, el('p', { class: 'soru' }, iki('Ne duydun?', 'What did you hear?')), el('div', { class: 'duy' }, calan, yazi), sesUyari()), sec(w, ks, (x) => C.kelimeler[x].tr, Dock.dil(), cevap, () => { yazi.textContent = w; yazi.classList.add('belir'); }));
    calarken(calan, () => de(w, 0.85));
  }
  function soruBosluk(w, ks, oran, cevap) {
    sus();
    const k = C.kelimeler[w];
    // Kelime cümlede ek almış olabilir (ban, banned): boşluğa yalın hâli seçilir, cümlede doğru biçimi görünür
    const gorunen = k.b || (k.en.match(new RegExp(`\\b${w}\\b`, 'i')) || [w])[0];
    const yer = k.en.indexOf(gorunen);
    const [on, arka] = [k.en.slice(0, yer), k.en.slice(yer + gorunen.length)];
    const bos = el('span', { class: 'bosluk' }, '\u00a0');
    iceri(ust(iki('Alıştırma', 'Practice')), cizgi(oran), el('div', { class: 'kelime' }, el('p', { class: 'soru' }, iki('Boşluğa hangisi gelir?', 'Which word fits the gap?')), el('div', { class: 'cumle', lang: 'en', style: 'margin-top:8px' }, on, bos, arka), el('p', { class: 'tr' }, k.trc || k.tr)), sec(w, ks, (x) => x, 'en', cevap, () => { bos.textContent = gorunen; bos.classList.add('belir'); de(k.en); }, k.uyar, k.yanlis));
  }
  function soruHatirla(w, ks, oran, cevap, baslik = iki('Alıştırma', 'Practice')) {
    sus();
    const k = C.kelimeler[w];
    const orta = el('div', { class: 'kelime' }, el('p', { class: 'soru' }, iki('İngilizcesi neydi? Sesli söyle.', 'Which word is it? Say it out loud.')), el('div', { class: iki('buyuk', 'cumle orta27') }, k.tr));
    const alt = el('div', { class: 'alt' }, dugme(iki('Göster', 'Show'), () => {
      const dinlet = () => dizi(() => soyle(w, 0.8), () => soyle(k.en));
      const o = el('button', { type: 'button', class: 'ornek belir' }, el('b', { lang: 'en', style: 'font-size:calc(28px * var(--g-y2, 1))' }, w), el('b', { lang: 'en', style: 'margin-top:6px' }, k.en), k.trc && el('span', {}, k.trc));
      o.addEventListener('click', () => calarken(o, dinlet));
      orta.append(o);
      alt.replaceChildren(el('div', { class: 'iki' }, dugme(iki('Unutmuşum', 'I forgot'), () => cevap(false), 'dugme bos'), dugme(iki('Hatırladım', 'I remembered'), () => cevap(true))));
      alt.querySelector('.dugme:last-child').focus({ preventScroll: true });
      calarken(o, dinlet);
    }));
    iceri(ust(baslik), cizgi(oran), orta, alt);
  }

  // ---- solanları tazele ----
  function tekrar(son) {
    const ks = solanlar().slice(0, EN_COK_TEKRAR);
    const kuyruk = ks.map((w) => ({ w, unuttu: false }));
    let biten = 0;
    sonOran = 0;
    const sonraki = () => {
      if (!kuyruk.length) {
        sus();
        sonOran = 0;
        return iceri(
          el('div', { class: 'bitti' }, el('div', { class: 'boyalar sirayla', style: 'justify-content:center' }, ks.map((w, i) => parcaBoya(w, () => de(w), i))), el('h1', {}, ks.length === 1 ? iki('Kelime tazelendi', 'Word refreshed') : iki(`${ks.length} kelime tazelendi`, `${ks.length} words refreshed`)), el('p', { class: 'sessiz' }, iki('Hatırladıkların bu kez daha yavaş solacak.', 'The ones you remembered will fade more slowly this time.'))),
          el('div', { class: 'alt' }, dugme(iki('Devam', 'Continue'), son)),
        );
      }
      const s = kuyruk.shift();
      soruHatirla(s.w, ks, biten / ks.length, (bildi) => {
        if (bildi) {
          biten++;
          boya(s.w, s.unuttu ? 0 : S.kelime[s.w].d + 1);
        } else {
          s.unuttu = true;
          kuyruk.splice(Math.min(3, kuyruk.length), 0, s);
        }
        sonraki();
      }, iki('Solan kelimeler', 'Fading words'));
    };
    sonraki();
  }
  function kelimelerim() {
    sus();
    const hepsi = kelimeler();
    const solan = solanlar();
    const taze = hepsi.filter((w) => !solan.includes(w));
    const grup = (ad, l) => l.length > 0 && [el('h2', {}, ad), el('div', { class: 'boyalar' }, l.map((w, i) => parcaBoya(w, () => kelimeSayfasi(w), i)))];
    iceri(docklu(ust(iki('Kelimelerim', 'My words'), String(hepsi.length))), el('div', { class: 'orta' }, !hepsi.length && el('p', { style: 'margin-top:8px' }, iki('Henüz kelimen yok. Derste öğrendiklerin burada birikir.', 'No words yet. The ones you learn in lessons collect here.')), grup(iki('Solmak üzere', 'About to fade'), solan), grup(iki('Taze', 'Fresh'), taze)), solan.length > 0 && el('div', { class: 'alt' }, dugme(iki(`${Math.min(solan.length, EN_COK_TEKRAR)} kelimeyi tazele`, `Refresh ${cogul(Math.min(solan.length, EN_COK_TEKRAR), 'word')}`), () => tekrar(eve))));
  }

  // ---- kelime testi ----
  const DILIM = 600;
  const olcumler = () => Object.entries(S.olcum).sort(([a], [b]) => (a < b ? -1 : 1));
  const olcumDurumu = () => {
    const l = olcumler();
    if (!l.length) return iki('Kaç kelime biliyorsun?', 'How many words do you know?');
    return gunFarki(l[l.length - 1][0], bugun()) >= OLCUM_ARASI ? iki('Üç ay oldu, yeniden ölç', 'It’s been three months, measure again') : null;
  };
  function olcumBasla() {
    sus();
    sonOran = 0;
    iceri(ust(iki('Kelime testi', 'Vocabulary test')),
      el('div', { class: 'kelime' }, el('div', { class: 'cumle', style: 'margin-top:0' }, iki('Kaç kelime biliyorsun?', 'How many words do you know?')), el('p', { class: 'tr' }, iki('En sık kullanılan 3.000 kelimeden seçilmiş en çok 50 soru. Bilmediğinde tahmin etme, “Bilmiyorum” de. Zorlaşınca test kendiliğinden biter.', 'Up to 50 questions from the 3,000 most common words. If you don’t know one, don’t guess, tap “I don’t know”. The test ends by itself when it gets hard.')), el('p', { class: 'tr' }, iki('Üç ay sonra aynı testi yeniden çözersin, aradaki farkı görürsün.', 'In three months you take the same test again and see the difference.'))),
      el('div', { class: 'alt' }, dugme(iki('Teste başla', 'Start the test'), () => {
        const cevaplar = [];
        const sorular = [0, 1, 2, 3, 4].flatMap((k) => karis(C.olcum.filter((s) => s[3] === k)));
        const dilimPuan = (k) => cevaplar.filter(([d, c]) => d === k && c === 'dogru').length;
        const soru = (i) => {
          // Bir dilimde on kelimeden en çok ikisi bilindiyse sonraki, daha seyrek kelimeler sorulmaz
          if (i >= sorular.length || (i > 0 && i % 10 === 0 && dilimPuan(i / 10 - 1) <= 2)) return olcumBitti(cevaplar);
          const [w, tr, tur, k] = sorular[i];
          const baska = karis(C.olcum.filter((s) => s[2] === tur && s[0] !== w)).slice(0, 3).map((s) => s[1]);
          const ver = (c) => { cevaplar.push([k, c]); soru(i + 1); };
          iceri(ust(iki('Kelime testi', 'Vocabulary test'), `${i + 1}`), cizgi(i / sorular.length),
            el('div', { class: 'kelime' }, el('p', { class: 'soru' }, iki('Türkçesi hangisi?', 'What does it mean?')), el('div', { class: 'buyuk', lang: 'en' }, w)),
            el('div', { class: 'secenek' }, karis([tr, ...baska]).map((m) => dugme([el('span', {}, m)], () => ver(m === tr ? 'dogru' : 'yanlis'), '', { 'data-w': m }))),
            el('div', { class: 'alt' }, dugme(iki('Bilmiyorum', 'I don’t know'), () => ver('bos'), 'dugme bos')));
        };
        soru(0);
      })));
  }
  function olcumBitti(cevaplar) {
    S.olcum[bugun()] = { sayi: Kayit.tahmin(cevaplar, DILIM, 10) };
    yaz();
    olcumSonuc('ileri');
  }
  function olcumSonuc() {
    const l = olcumler();
    const [gun, son] = l[l.length - 1];
    const ilk = l[0];
    const fark = son.sayi - ilk[1].sayi;
    sonOran = 0;
    const doluluk = el('i');
    requestAnimationFrame(() => requestAnimationFrame(() => { doluluk.style.transform = `scaleX(${son.sayi / 3000})`; }));
    const kalan = OLCUM_ARASI - gunFarki(gun, bugun());
    iceri(docklu(ust(iki('Kelime testi', 'Vocabulary test'))),
      el('div', { class: 'kelime' },
        el('p', { class: 'soru' }, tarih(gun)),
        el('div', { class: 'buyuk' }, iki(`Yaklaşık ${sayi(son.sayi)}`, `About ${sayi(son.sayi)}`)),
        el('p', { class: 'tr' }, iki('En sık kullanılan 3.000 kelimeden tanıdıkların. Kesin sayı değil, yaklaşık bir tahmin.', 'These are the words you know out of the 3,000 most common ones. It’s an estimate, not an exact number.')),
        el('div', { class: 'olcek' }, doluluk),
        l.length > 1 && el('p', { class: 'tr' }, iki(`İlk test ${tarih(ilk[0])}: ${sayi(ilk[1].sayi)}. ${fark > 0 ? `O günden beri ${sayi(fark)} kelime arttı.` : fark < 0 ? 'Sonuç ilk testin altında, testin payı da olabilir.' : 'Henüz fark yok.'}`, `First test, ${tarih(ilk[0])}: ${sayi(ilk[1].sayi)}. ${fark > 0 ? `That’s ${cogul(fark, 'word')} more since then.` : fark < 0 ? 'This result is below your first one. It may just be the margin of the test.' : 'No difference yet.'}`)),
        kalan > 0 && el('p', { class: 'tr' }, iki(`Sonraki test: ${tarih(gun, OLCUM_ARASI)}.`, `Next test: ${tarih(gun, OLCUM_ARASI)}.`))),
      el('div', { class: 'alt' }, kalan <= 0 && dugme(iki('Yeniden ölç', 'Measure again'), olcumBasla, 'dugme bos'), dugme(iki('Ana ekran', 'Home screen'), eve)));
  }

  // ---- seviye ----
  const rozet = (s) => el('span', { class: 'rozetS', 'aria-hidden': 'true' }, s);
  /** İlk açılış: teste gir, kendin seç ya da baştan başla */
  function seviyeSor(yon = 'ileri') {
    const yol = (ad, baslik, not, on, one) => el('button', { type: 'button', class: one ? 'yol one' : 'yol', on }, Dock.im(ad), el('span', {}, el('b', {}, baslik), el('span', {}, not)), el('span', { html: ikon('ileri', 22) }));
    const govde = [
      Kayit.seviye(S) ? ust(iki('Nereden başlayalım?', 'Where shall we start?')) : el('h1', { class: 'altBas' }, iki('Nereden başlayalım?', 'Where shall we start?')),
      el('div', { class: 'orta', 'data-seviyesor': '1' },
        el('p', { class: 'giris' }, iki('Dersler seviyene göre gelir. İstediğin zaman değiştirirsin.', 'Lessons follow your level. You can change it any time.')),
        el('div', { class: 'yigin', style: 'margin-top:16px' },
          yol('test', iki('Seviyemi bul', 'Find my level'), iki(`En çok ${Kayit.SINAV_EN_COK} soru, 5 dakika`, `Up to ${Kayit.SINAV_EN_COK} questions, 5 minutes`), sinavBasla, true),
          yol('seviye', iki('Seviyemi biliyorum', 'I know my level'), iki('Altı seviyeden birini seç', 'Choose from six levels'), seviyeSec),
          yol('basa', iki('Sıfırdan başlıyorum', 'I’m starting from zero'), iki('Test yok, doğrudan A1', 'No test, straight to A1'), () => seviyeyeGec('A1')))),
    ];
    if (Kayit.seviye(S)) return iceri(...govde);
    // İlk açılan ekran budur: çubuk durur ki Günebakan'a dönülebilsin
    docklu(govde);
    goster(yon, ...govde, el('a', { class: 'gizlilik', href: '../gizlilik/' }, iki('Gizlilik', 'Privacy')));
  }
  const seviyeyeGec = (s) => {
    ayarYaz({ seviye: s });
    haftayiKur();
    eve();
  };
  function seviyeSec() {
    sus();
    const l = Object.entries(S.sinav).sort(([a], [b]) => (a < b ? 1 : -1))[0];
    const uygun = l && l[1].s;
    const simdi = Kayit.seviye(S);
    iceri(
      docklu(ust(iki('Seviyen', 'Your level'))),
      el('div', { class: 'orta' },
        el('p', { class: 'giris' }, iki('Cümlelere bak: rahat anladığın ama kendin kuramadığın seviye sana uygundur.', 'The right level: sentences you understand easily but can’t build yet.')),
        el('div', { class: 'yigin', style: 'margin-top:16px' }, Kayit.SEVIYELER.map((s) => {
          const x = C.seviyeler[s];
          const biten = hafta(s).adim.length;
          return el('button', { type: 'button', class: s === simdi ? 'seviyeK sec' : 'seviyeK', 'aria-pressed': String(s === simdi), on: () => seviyeyeGec(s) },
            rozet(s),
            el('span', {},
              el('span', { class: 'seviyeBas' }, el('b', {}, x.ad), s === uygun ? el('em', {}, iki('Testte çıkan', 'From your test')) : s === simdi ? el('em', {}, iki('Buradasın', 'You’re here')) : null),
              el('span', {}, x.ne), el('span', { class: 'seviyeOrnek', lang: 'en' }, x.haftalar[0].kalip.en),
              biten > 0 && el('span', { class: 'seviyeNot' }, biten >= 5 ? iki('İlk dersi bitti', 'First lesson finished') : iki(`İlk dersin ${biten} adımı bitti`, `${biten} of 5 steps done in the first lesson`))));
        })),
        el('p', { class: 'sessiz', style: 'margin-top:16px' }, iki('Değiştirince kelimelerin ve bitirdiğin adımlar kaybolmaz.', 'Your words and finished steps stay when you change it.'))),
      el('div', { class: 'alt' }, dugme(l ? iki('Testi yeniden çöz', 'Take the test again') : iki('Testle bul', 'Find it with a test'), sinavBasla, 'dugme bos')),
    );
  }
  function sinavBasla() {
    sus();
    sonOran = 0;
    // Her denemede sıra değişir. Cihazda ses çıkmıyorsa dinleme sorusu sorulmaz
    const havuz = Object.fromEntries(Object.entries(C.test).map(([s, t]) => [s, { ...Object.fromEntries(Object.entries(t).map(([k, l]) => [k, karis(l)])), ...(sesYok() ? { dinle: [] } : null) }]));
    if (Object.keys(SESLER).length) hepsiniIndir(Object.values(havuz).flatMap((t) => t.dinle.map((x) => x[0])));
    const cevaplar = [];
    const soru = () => {
      const q = Kayit.siradaki(cevaplar, havuz);
      if (!q) return sinavBitti(cevaplar);
      const [metin, dogru, ...yanlis] = havuz[Kayit.SEVIYELER[q.s]][q.t][q.i];
      let secilen = null;
      const ver = (c) => { sus(); cevaplar.push({ ...q, c }); soru(); };
      const ileri = dugme(iki('İleri', 'Next'), () => ver(secilen === dogru ? 'dogru' : 'yanlis'), 'dugme', { disabled: true });
      const siklar = karis([dogru, ...yanlis]).map((m) => {
        const b = dugme([el('span', {}, m)], () => {
          secilen = m;
          siklar.forEach((x) => { x.classList.toggle('secili', x === b); x.setAttribute('aria-pressed', String(x === b)); });
          ileri.disabled = false;
        }, '', { 'data-w': m, 'aria-pressed': 'false', lang: q.t === 'bosluk' || (q.t === 'dinle' && q.s > 2) ? 'en' : Dock.dil() });
        return b;
      });
      let ust1;
      let calan = null;
      if (q.t === 'kelime') ust1 = [el('p', { class: 'soru' }, iki('Türkçesi hangisi?', 'What does it mean?')), el('div', { class: 'buyuk', lang: 'en' }, metin)];
      else if (q.t === 'bosluk') {
        const [on, arka] = metin.split('___');
        ust1 = [el('p', { class: 'soru' }, iki('Boşluğa hangisi gelir?', 'Which word fits the gap?')), el('div', { class: 'cumle', lang: 'en', style: 'margin-top:8px' }, on, el('span', { class: 'bosluk' }, '\u00a0'), arka)];
      } else {
        let kez = 0;
        const not = el('p', { class: 'sessiz', style: 'text-align:left' }, iki('İki kez dinleyebilirsin.', 'You can listen twice.'));
        const is = async () => {
          kez++;
          if (kez >= 2) { calan.disabled = true; not.textContent = iki('İki kez dinledin.', 'You’ve listened twice.'); }
          await de(metin);
        };
        calan = calDugme(is, 'cal', '', 34, 'currentColor', { 'aria-label': iki('Cümleyi dinle', 'Listen to the sentence') });
        ust1 = [el('p', { class: 'soru' }, q.s > 2 ? 'What does the speaker mean?' : iki('Ne söylüyor?', 'What is the speaker saying?')), el('div', { class: 'duy' }, calan, not)];
      }
      iceri(ust(iki('Seviye testi', 'Level test'), String(cevaplar.length + 1)), cizgi(Math.min(0.95, cevaplar.length / 18)),
        el('div', { class: 'kelime', 'data-sinav': `${q.s}-${q.t}`, 'data-metin': metin }, ust1),
        el('div', { class: 'secenek' }, siklar),
        el('div', { class: 'alt' }, ileri, dugme(iki('Bilmiyorum', 'I don’t know'), () => ver('bos'), 'yazi')));
      if (calan) calan.click();
    };
    iceri(ust(iki('Seviye testi', 'Level test')),
      el('div', { class: 'kelime' },
        el('div', { class: 'cumle', style: 'margin-top:0' }, iki('Bildikçe zorlaşır, zorlanınca kolaylaşır.', 'It gets harder as you get them right, and easier when you struggle.')),
        el('p', { class: 'tr' }, iki('Kelime, boşluklu cümle ve dinleme karışık gelir. Bilmediğinde tahmin etme, “Bilmiyorum” de.', 'Words, gap sentences and listening come mixed. If you don’t know one, don’t guess, tap “I don’t know”.')),
        el('p', { class: 'tr' }, iki(`En çok ${Kayit.SINAV_EN_COK} soru. Sesi açık tut.`, `Up to ${Kayit.SINAV_EN_COK} questions. Keep your sound on.`))),
      el('div', { class: 'alt' }, dugme(iki('Teste başla', 'Start the test'), soru)));
  }
  function sinavBitti(cevaplar) {
    const s = Kayit.seviyeBul(cevaplar);
    S.sinav = { ...S.sinav, [bugun()]: { s, p: Kayit.turPuani(cevaplar), z: Date.now() } };
    yaz();
    sinavSonuc(S.sinav[bugun()]);
  }
  function sinavSonuc({ s, p }) {
    sus();
    sonOran = 0;
    const x = C.seviyeler[s];
    const cubukla = (ad, v) => {
      const i = el('i');
      requestAnimationFrame(() => requestAnimationFrame(() => { i.style.transform = `scaleX(${v})`; }));
      return el('div', { class: 'puan' }, el('b', {}, ad), el('div', { class: 'olcek' }, i));
    };
    iceri(ust(iki('Sana uygun yer', 'The right place for you')),
      el('div', { class: 'orta' },
        el('div', { class: 'sonucK' }, rozet(s), el('span', {}, el('b', {}, x.ad), el('span', {}, x.ne))),
        el('h2', {}, iki('Testte nasıldın?', 'How did you do?')),
        el('div', { class: 'puanlar' }, cubukla(iki('Kelime', 'Words'), p.kelime), cubukla(iki('Cümle', 'Sentences'), p.bosluk), !sesYok() && cubukla(iki('Dinleme', 'Listening'), p.dinle)),
        el('p', { class: 'sola', style: 'margin-top:16px' }, iki('Yaklaşık bir sonuç, sınav belgesi yerine geçmez. Konuşman ölçülmedi. İlk ders kolay ya da zor gelirse seviyeni değiştirirsin.', 'This is an estimate and doesn’t replace an exam certificate. Your speaking wasn’t measured. If the first lesson feels too easy or too hard, change your level.'))),
      el('div', { class: 'alt' }, dugme(iki(`${s} ile başla`, `Start with ${s}`), () => seviyeyeGec(s)), dugme(iki('Başka seviye seç', 'Choose another level'), seviyeSec, 'dugme bos')));
  }

  // ---- ayarlar ----
  const ayarYaz = (d) => {
    S.ayar = { ...S.ayar, ...d, z: Date.now() };
    yaz();
  };
  /** Resim, ad soyad ve e-posta. Resim açılmazsa yerine güneş gelir */
  function kisiKarti() {
    const B = window.DileGelBulut;
    if (!hesap || !B) return el('p', {}, iki('Giriş yapıldı', 'Signed in'));
    const { ad, resim } = B.kimlik(profil, hesap);
    const yuz = el('span', { class: 'yuz', 'aria-hidden': 'true' });
    if (resim.startsWith('https://')) {
      const img = el('img', { src: resim.replace(/=s\d+-c$/, '=s192-c'), alt: '', referrerpolicy: 'no-referrer' });
      img.addEventListener('error', () => { yuz.innerHTML = B.cizimi(B.VARSAYILAN); });
      yuz.append(img);
    } else yuz.innerHTML = B.cizimi(resim);
    return el('div', { class: 'kisi' }, yuz, el('span', {}, el('b', {}, ad), el('span', { class: 'sola' }, hesap.eposta)));
  }

  /** Hangi zincire işlensin. sonra: seçimden sonra ekranı tazeler */
  function zincirSec(sonra) {
    if (!S.uid && !kaynak()) {
      const hata = el('p', { class: 'hata', role: 'status' });
      const g = dugme(iki('Google ile giriş yap', 'Sign in with Google'), () => {
        g.disabled = true;
        girisYap((oldu) => {
          g.disabled = false;
          if (!oldu) return void (hata.textContent = hesapHata);
          kapat0();
          Promise.resolve(esitliyor).then(() => { sonra(); zincirSec(sonra); });
        });
      });
      const kapat0 = sayfa(iki('Zincir seç', 'Choose a chain'), el('h2', {}, iki('Önce giriş yap', 'Sign in first')), el('p', { class: 'sola' }, iki('Zincirlerinin burada görünmesi için Günebakan’da kullandığın Google hesabıyla gir.', 'To see your chains here, sign in with the Google account you use in Günebakan.')), el('div', { class: 'yigin' }, g), hata);
      return;
    }
    const kutu = el('div', { class: 'yigin' }, el('p', { class: 'sola' }, iki('Zincirlerin getiriliyor', 'Getting your chains')));
    const kapat = sayfa(iki('Zincir seç', 'Choose a chain'), el('h2', {}, iki('Hangi zincir işaretlensin?', 'Which chain should be marked?')), kutu);
    const doldur = () => {
      const l = (zincirler || []).filter((c) => !c.archived && !c.quit);
      const koy = (z) => {
        ayarYaz({ zincir: z, zincirsiz: !z, bag: Date.now() });
        S.bekleyen = z ? Kayit.calisilan(S) : [];
        yaz(true);
        kapat();
        Promise.resolve(esitliyor).then(() => esitle()).then(sonra);
      };
      kutu.replaceChildren(
        ...l.map((c) => {
          const sec = S.ayar.zincir && S.ayar.zincir.id === c.id;
          return el('button', { type: 'button', class: sec ? 'sira sec' : 'sira', 'aria-pressed': String(!!sec), on: () => koy({ id: c.id, ad: c.name }) }, el('span', {}, c.name), sec && el('span', { html: ikon('tik', 22) }));
        }),
        l.length ? el('p', { class: 'sola' }, iki('Bir adımı bitirdiğin gün o zincirde “Yaptım” olarak işaretlenir.', 'The day you finish a step is marked as “I did it” in that chain.')) : el('p', { class: 'sola' }, zincirler ? iki('Günebakan’da işaretlenecek bir zincirin yok.', 'You don’t have a chain to mark in Günebakan.') : hesapHata || iki('Zincirler getirilemedi. İnternetini kontrol et.', 'Couldn’t get your chains. Check your internet.')),
        zincirler && !l.some((c) => c.id.startsWith('yan-ingilizce')) ? dugme(iki('Yeni İngilizce zinciri aç', 'Start a new English chain'), async () => {
          const B = kaynak();
          try {
            const yeni = { ...B.yeniZincir({ uygulama: 'ingilizce', ad: iki('İngilizce', 'English'), birakma: false, hafta: 5, saat: '20:00', bas: Kayit.calisilan(S)[0] || bugun() }), id: Dock.yeniKimlik('ingilizce', zincirler) };
            await B.zincirAc(S.uid, yeni);
            koy({ id: yeni.id, ad: yeni.name });
          } catch (e) { kutu.append(el('p', { class: 'hata' }, neden(e || {}))); }
        }, 'dugme bos') : '',
        S.ayar.zincir ? dugme(iki('Bağlantıyı kaldır', 'Remove the link'), () => koy(null), 'dugme bos') : bagSor() ? dugme(iki('Zincire işlenmesin', 'Don’t mark a chain'), () => koy(null), 'yazi') : '',
      );
    };
    Promise.resolve(esitliyor).then(() => esitle()).then(doldur);
  }
  function ayarlar() {
    sus();
    const ciz = (yon) => {
      const hata = el('p', { class: 'hata', role: 'status' }, hesapHata);
      const giris = dugme(iki('Google ile giriş yap', 'Sign in with Google'), () => {
        giris.disabled = true;
        girisYap((oldu) => {
          giris.disabled = false;
          if (oldu) Promise.resolve(esitliyor).then(() => ekran.querySelector('[data-ayar]') && ciz(null));
          else hata.textContent = hesapHata;
        });
      });
      const l = olcumler();
      const govde = [
        docklu(Dock.ayarBasi(eve)),
        el('div', { class: 'orta', 'data-ayar': '1' },
          Dock.ayarKarti(S.uid && (hesap || !oturumBelli)
            ? [kisiKarti(), el('p', { class: 'sola', style: 'margin-top:12px' }, iki('Kelimelerin ve derslerin hesabında durur. Ses kayıtların yalnızca bu cihazda kalır. Adını ve resmini Günebakan’dan değiştirirsin.', 'Your words and lessons are kept in your account. Your voice recordings stay only on this device. You can change your name and picture in Günebakan.')), dugme(iki('Çıkış yap', 'Sign out'), cikis, 'kucuk')]
            : [el('b', {}, S.uid ? iki('Oturumun kapandı', 'You’ve been signed out') : iki('Kaydın yalnızca bu cihazda', 'Your data is only on this device')), el('p', {}, S.uid ? iki('Girince buradaki kaydın hesabına gider.', 'When you sign in, the data here goes to your account.') : iki(`${Dock.kayip()} Günebakan’da kullandığın hesapla girersen hesabında da durur.`, `${Dock.kayip()} If you sign in with the account you use in Günebakan, it’s kept there too.`)), giris], hata),
          Dock.ayarSatiri({ ad: 'zincir', baslik: iki('Günebakan zinciri', 'Günebakan chain'), not: S.ayar.zincir ? S.ayar.zincir.ad : iki('Bağlı değil, dokunup seç', 'Not linked, tap to choose'), kisa: true, on: () => zincirSec(() => ekran.querySelector('[data-ayar]') && ciz(null)) }),
          Dock.ayarSatiri({ ad: 'seviye', baslik: iki('Seviye', 'Level'), not: `${seviye()}, ${C.seviyeler[seviye()].ad}`, on: seviyeSec }),
          Dock.ayarSatiri({ ad: 'ses', baslik: iki('Yavaş ses', 'Slow voice'), not: iki('Cümleler yavaş okunur', 'Reads slower'), acik: !!S.ayar.yavas, on: (v) => { ayarYaz({ yavas: v }); de(H.kalip.en); } }),
          Dock.ayarSatiri({ ad: 'test', baslik: iki('Kelime testi', 'Vocabulary test'), not: l.length ? iki(`${tarih(l[l.length - 1][0])}: yaklaşık ${sayi(l[l.length - 1][1].sayi)}`, `${tarih(l[l.length - 1][0])}: about ${sayi(l[l.length - 1][1].sayi)}`) : iki('3-4 dakika sürer', 'Takes 3 to 4 minutes'), on: () => (l.length ? olcumSonuc() : olcumBasla()) }),
          bitenGun() > 0 && Dock.ayarSatiri({ ad: 'basa', baslik: iki('Dersi baştan al', 'Restart the lesson'), not: iki('Kelimelerin silinmez', 'Your words aren’t deleted'), on: bastan }),
          Dock.ayarSatiri({ ad: 'kilit', baslik: iki('Gizlilik', 'Privacy'), not: iki('Hangi bilgi nerede durur', 'Which data is kept where'), href: '../gizlilik/' }),
        ),
      ];
      if (yon) iceri(...govde);
      else goster(null, ...govde);
    };
    const cikis = () => {
      const not = el('p', { class: 'hata', role: 'status' });
      const evet = dugme(iki('Çıkış yap', 'Sign out'), async () => {
        evet.disabled = true;
        // Gönderilmemiş çalışma kaybolmasın: önce hesaba yazılır
        await Promise.resolve(esitliyor);
        if (hesap && !(await esitle())) {
          evet.disabled = false;
          not.textContent = iki('Son çalışman hesabına gönderilemedi. İnternete bağlanıp yeniden dene.', 'Couldn’t send your latest work to your account. Go online and try again.');
          return;
        }
        try {
          if (window.DileGelBulut) await window.DileGelBulut.cikis();
        } catch (e) { /* oturum zaten kapalı olabilir */ }
        hesap = null;
        profil = null;
        zincirler = null;
        yanlar = {};
        S = Kayit.bos();
        await sesleriSil();
        yaz(true);
        // Giriş tek yerde yapılır: Günebakan'ın karşılamasına dönülür
        location.replace('../');
      });
      const kapat = sayfa(iki('Çıkış yap', 'Sign out'), el('h2', {}, iki('Çıkış yapılsın mı?', 'Sign out?')), el('p', { class: 'sola' }, iki('Günebakan’dan ve öteki yan uygulamalardan da çıkılır. Çalışman hesabında kalır, bu cihazdan silinir. Ses kayıtların yalnızca burada durduğu için kalıcı olarak silinir.', 'This also signs you out of Günebakan and the other side apps. Your work stays in your account and is removed from this device. Your voice recordings are only kept here, so they’re deleted for good.')), el('div', { class: 'yigin' }, evet, dugme(iki('Vazgeç', 'Cancel'), () => kapat(), 'dugme bos')), not);
    };
    const bastan = () => {
      const kapat = sayfa(iki('Dersi baştan al', 'Restart the lesson'), el('h2', {}, iki('Dersi baştan alalım mı?', 'Restart the lesson?')), el('p', { class: 'sola' }, iki('Konuşmayı ilk adımdan yeniden yaparsın. Öğrendiğin kelimeler ve haftanın halkası durur.', 'You do the conversation again from the first step. The words you learned and this week’s ring stay.')), el('div', { class: 'yigin' }, dugme(iki('Baştan al', 'Start over'), () => {
        // Çalışılan günler haftanın halkasında kalır
        const h = hafta();
        S.hafta[haftaAdi()] = { n: (h.n || 0) + 1, adim: [], once: [...new Set([...(h.once || []), ...h.adim])] };
        S.gun = null;
        yaz();
        kapat();
        eve();
      }), dugme(iki('Vazgeç', 'Cancel'), () => kapat(), 'dugme bos')));
    };
    ciz('ileri');
  }

  // ---- konuşmanın beş adımı ----
  function adimAc(i, son, yer = { al: () => 0, koy: () => {} }) {
    sonOran = 0;
    [dinle, kur, soyleAdim, degistir, konus][i](iki(`${i + 1}. gün`, `Day ${i + 1}`), son, yer);
  }
  /** Üç şıklı anlama sorusu. Yanlış şık elenir, doğrusu bulununca `bilince` çağrılır */
  const anlamaSorusu = (soru, siklar, bilince) => {
    const dogru = siklar[0];
    const ing = / (the|is|did|does|do|she|he|her|his) /i.test(` ${soru} `);
    const kutu = el('div', { class: 'secenek kucukS' }, karis(siklar).map((m) => {
      const b = dugme([el('span', {}, m)], () => {
        if (kutu.dataset.bitti) return;
        if (m !== dogru) {
          b.classList.add('yanlis');
          b.disabled = true;
          return;
        }
        kutu.dataset.bitti = '1';
        b.classList.add('dogru');
        b.insertAdjacentHTML('beforeend', ikon('tik', 24));
        setTimeout(bilince, 700);
      }, '', { 'data-w': m, lang: ing ? 'en' : Dock.dil() });
      return b;
    }));
    return el('div', { class: 'anlama' }, el('b', { class: 'anlamaS', lang: ing ? 'en' : Dock.dil() }, soru), kutu);
  };
  /** Türkçesi A1-B1'de açık gelir, B2'den sonra istenince açılır. İngilizce arayüzde Türkçesi yoktur, düğmesi de çıkmaz */
  const turkceAcik = () => Dock.dil() === 'en' || Kayit.SEVIYELER.indexOf(seviye()) < 3;

  function dinle(gun, son, yer) {
    let acik = yer.al() > 0 || sesYok();
    const satir = H.konusma.map((l) => {
      const b = el('button', { type: 'button', class: `balon ${l.k}`, on: () => { isaret(-1); de(l.en, 0.6); } });
      return b;
    });
    const doldur = (tr) => H.konusma.forEach((l, i) => {
      satir[i].classList.toggle('kapali', !acik);
      satir[i].setAttribute('aria-label', acik ? l.en : iki(`${i + 1}. cümle, yavaş dinle`, `Sentence ${i + 1}, listen slowly`));
      // Kapalıyken cümlenin yerinde uzunluğu kadar çizgi durur
      satir[i].replaceChildren(...(acik ? [el('b', { lang: 'en' }, l.en), tr && l.tr && el('span', {}, l.tr)].filter(Boolean) : [el('i', { style: `width:${38 * Math.min(6, Math.max(2, Math.round(l.en.length / 11))) - 8}px` })]));
    });
    const kutu = el('div', { class: 'konusma' }, satir);
    const isaret = (i) => satir.forEach((s, j) => s.classList.toggle('acik', i === j));
    const orta = el('div', { class: 'orta' }, kutu, sesUyari());
    const alt = el('div', { class: 'alt' });
    let sorusu = null;
    const oynat = async () => {
      const bitti = await dizi(...H.konusma.map((l, i) => async () => { isaret(i); await soyle(l.en, 0.85); isaret(-1); await new Promise((r) => setTimeout(r, 350)); }));
      isaret(-1);
      if (bitti && kutu.isConnected && !acik && !sorusu) sor();
    };
    const sor = () => {
      sorusu = anlamaSorusu(H.anlam.soru, H.anlam.sik, () => { acik = true; yer.koy(1); ac(); });
      alt.replaceChildren(sorusu, calDugme(oynat, 'yazi calYazi', iki('Bir daha dinle', 'Listen again'), 18));
      sorusu.classList.add('belir');
      sorusu.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    const ac = () => {
      let tr = turkceAcik();
      doldur(tr);
      const trDugme = !tr && dugme('Türkçesini göster', () => { tr = true; doldur(true); trDugme.remove(); }, 'yazi');
      alt.replaceChildren(...[el('p', { class: 'sessiz' }, iki('Bir cümleye dokunursan yavaş söyler.', 'Tap a sentence to hear it slowly.')), trDugme, el('div', { class: 'iki' }, calDugme(oynat, 'dugme bos', iki('Yazıyla dinle', 'Listen with the text'), 20), dugme(iki('Bitir', 'Finish'), son))].filter(Boolean));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    sus();
    doldur(false);
    iceri(ust(H.ad, gun), orta, alt);
    if (acik) ac();
    else alt.replaceChildren(calDugme(oynat, 'cal', '', 34, 'currentColor', { 'aria-label': iki('Konuşmayı dinle', 'Listen to the conversation') }), el('p', { class: 'sessiz' }, iki('Önce yalnızca dinle, yazı sonra açılır.', 'Just listen first, the text opens later.')));
  }
  const kalipKarti = () => {
    const b = el('button', { type: 'button', class: 'kalipK' }, el('span', { class: 'kalipE' }, iki('Dersin kalıbı', 'The pattern')), el('b', { lang: 'en' }, H.kalip.en), el('span', {}, H.kalip.tr));
    b.addEventListener('click', () => calarken(b, () => de(H.kalip.en, 0.65)));
    return b;
  };
  function kur(gun, son, yer) {
    // 0. sıra kalıbın kendisi, sonra cümleler
    let i = yer.al();
    const kart = () => {
      yer.koy(i);
      if (i > H.kur.length) return son();
      if (i === 0) {
        sus();
        const k = kalipKarti();
        iceri(ust(H.ad, gun), cizgi(0), el('div', { class: 'orta ortala' }, k, sesUyari()), el('div', { class: 'alt' }, el('p', { class: 'sessiz' }, iki('Dokunursan yavaş söyler.', 'Tap to hear it slowly.')), dugme(iki('Cümleleri kur', 'Build the sentences'), () => { i = 1; kart(); })));
        calarken(k, () => de(H.kalip.en));
        return;
      }
      const s = H.kur[i - 1];
      const parca = s.en.replace(/[.,?!:“”]/g, '').split(' ').map((x, j) => (j || /^I('|$)/.test(x) ? x : x.toLowerCase()));
      let yanlis = 0;
      let bitti = false;
      const taslar = (() => {
        let k = karis(parca.map((x, j) => j));
        for (let t = 0; t < 8 && k.map((j) => parca[j]).join(' ') === parca.join(' '); t++) k = karis(k);
        return k.map((j) => el('button', { type: 'button', class: 'tas', lang: 'en', on: (e) => tasi(e.currentTarget) }, parca[j]));
      })();
      const yuva = el('div', { class: parca.length > 7 ? 'yuva sik' : 'yuva', role: 'group', 'aria-label': iki('Kurduğun cümle', 'The sentence you built') });
      const havuz = el('div', { class: parca.length > 7 ? 'taslar sik' : 'taslar' }, taslar);
      const not = el('p', { class: 'sessiz', 'aria-live': 'polite', style: 'min-height:24px' }, iki('Kelimelere sırayla dokun.', 'Tap the words in order.'));
      const alt = el('div', { class: 'alt' }, not, dugme(iki('Kalıba bak', 'See the pattern'), () => sayfa(iki('Dersin kalıbı', 'The pattern'), kalipKarti()), 'yazi'));
      const tasi = (t) => {
        if (bitti) return;
        // Taş yeni yerine uçar: önce taşınır, sonra eski yerinden kaydırılır
        const once = t.getBoundingClientRect();
        (t.parentNode === yuva ? havuz : yuva).append(t);
        const simdi = t.getBoundingClientRect();
        if (t.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) t.animate([{ transform: `translate(${once.x - simdi.x}px, ${once.y - simdi.y}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' });
        yuva.classList.remove('salla');
        if (havuz.children.length) return void (not.textContent = '');
        const benim = [...yuva.children].map((x) => x.textContent).join(' ');
        if (benim === parca.join(' ') || (s.baska || []).includes(benim)) {
          bitti = true;
          yuva.classList.add('tamam');
          const d = dugme(iki('Devam', 'Continue'), () => { i++; kart(); }, 'dugme belir');
          alt.replaceChildren(el('b', { lang: 'en', class: 'dogruCumle' }, el('span', { html: ikon('tik', 24, 'var(--deep)') }), s.en), d);
          de(s.en);
        } else {
          yanlis++;
          void yuva.offsetWidth;
          yuva.classList.add('salla');
          not.textContent = yanlis < 2 ? iki('Sıra tam olmadı. Yerini değiştirmek için kelimeye dokun.', 'The order isn’t right yet. Tap a word to move it.') : iki(`Doğrusu: ${s.en}`, `The right order: ${s.en}`);
        }
      };
      sus();
      iceri(ust(H.ad, gun), cizgi((i - 1) / H.kur.length), el('div', { class: 'orta' }, el('div', { class: 'cumle orta27' }, s.tr), yuva, havuz), alt);
    };
    kart();
  }
  const mikDugme = (bitince, olmadi, sn = 8) => {
    const b = el('button', { type: 'button', class: 'mik', 'aria-label': iki('Kaydet', 'Record'), html: ikon('mik', 36, 'currentColor') });
    // Çevredeki çizgi kaydın süresini gösterir
    const kutu = el('div', { class: 'mikKutu', style: `--sure:${sn}s` }, el('span', { html: '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="55" pathLength="1"/></svg>' }), b);
    b.addEventListener('click', () => kaydet(b, bitince, olmadi, sn));
    return kutu;
  };
  const MIKSIZ = iki('Mikrofon açılamadı. Kaydetmeden, sesli söyleyip devam edebilirsin.', 'Couldn’t open the microphone. You can say it out loud without recording and carry on.');
  /** Söyle, kaydet, aslıyla arka arkaya dinle. `ipucu` varsa İngilizcesi önce gizlidir, Türkçesinden söylenir */
  function soylet({ gun, oran, govde, en, okunus, son, gizli = false, asilAd = iki('Aslı', 'Original'), sn = 8 }) {
    let ses = null;
    const asil = calDugme(() => de(en, 0.75), '', asilAd);
    const sen = calDugme(() => dizi(() => cal(ses)), 'sen', iki('Sen', 'You'), 22, undefined, { disabled: true });
    const dinlet = el('div', { class: 'dinlet' }, asil, sen);
    const alt = el('div', { class: 'alt' });
    const oku = okunus && dugme('Okunuşunu göster', () => oku.replaceWith(el('p', { class: 'tr belir', style: 'color:var(--deep);margin-top:4px' }, okunus)), 'yazi', { style: 'margin-left:-12px' });
    const cevap = el('div', { class: 'cevapK' });
    const ac = () => {
      if (!gizli) return;
      gizli = false;
      cevap.replaceChildren(...[el('div', { class: 'cumle orta27 belir', lang: 'en', style: 'margin-top:16px' }, en), oku && el('div', {}, oku), dinlet].filter(Boolean));
    };
    const mik = mikDugme((blob) => {
      ses = blob;
      sen.disabled = false;
      ac();
      bitis(iki('İkisini karşılaştır. İstersen yeniden söyle.', 'Compare the two. Say it again if you like.'));
      calarken(sen, () => dizi(() => cal(blob))).then(() => calarken(asil, () => dizi(() => soyle(en))));
    }, () => { ac(); bitis(MIKSIZ); }, sn);
    const bitis = (yazi) => alt.replaceChildren(mik, el('p', { class: 'sessiz' }, yazi), dugme(iki('Devam', 'Continue'), son));
    alt.append(mik, el('p', { class: 'sessiz' }, iki('Dokun ve söyle. Bitince bir daha dokun.', 'Tap and speak. Tap again when you’re done.')), dugme(iki('Kaydetmeden söyledim', 'I said it without recording'), () => { if (!gizli) return son(); ac(); bitis(iki('Doğrusuna bak, bir de böyle söyle.', 'Look at the original and say it that way too.')); de(en); }, 'yazi'));
    if (gizli) cevap.append(dugme(iki('Takıldım, İngilizcesini göster', 'I’m stuck, show me'), () => { ac(); de(en); }, 'yazi', { style: 'margin:6px 0 0 -12px' }));
    else cevap.append(...[oku && el('div', {}, oku), dinlet].filter(Boolean));
    sus();
    iceri(ust(H.ad, gun), oran !== undefined && cizgi(oran), el('div', { class: 'orta' }, govde, cevap, sesUyari()), alt);
    if (!gizli) calarken(asil, () => de(en));
  }
  function soyleAdim(gun, son, yer) {
    let i = yer.al();
    const kart = () => {
      yer.koy(i);
      if (i >= H.soyle.length) return son();
      const s = H.soyle[i];
      soylet({ gun, oran: i / H.soyle.length, en: s.en, okunus: s.ok, gizli: true, sn: 12, govde: [el('p', { class: 'soru', style: 'margin-top:20px' }, iki('İngilizcesini söyle', 'Say it in English')), el('div', { class: 'cumle orta27', style: 'margin-top:4px' }, s.tr)], son: () => { i++; kart(); } });
    };
    kart();
  }
  /** Metinde haftanın kelimeleri altı çizili durur */
  const isaretliMetin = (y) => {
    const kacir = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (!y.isaret.length) return [y.metin];
    return y.metin.split(new RegExp(`\\b(${y.isaret.map(kacir).join('|')})\\b`)).map((p) => (y.isaret.includes(p) ? el('u', {}, p) : p));
  };
  function degistir(gun, son, yer) {
    const y = H.yeni;
    const metinEkrani = () => {
      sus();
      const dinleB = calDugme(() => de(y.metin), '', iki('Dinle', 'Listen'));
      const ceviri = el('p', { class: 'sola ceviri', hidden: true }, y.trc);
      const trB = dugme('Türkçesini göster', () => { ceviri.hidden = !ceviri.hidden; trB.textContent = ceviri.hidden ? 'Türkçesini göster' : 'Türkçesini gizle'; }, 'yazi', { hidden: true });
      const devam = el('div', { class: 'yigin' });
      const soru = anlamaSorusu(y.soru, y.sik, () => {
        trB.hidden = !y.trc;
        devam.replaceChildren(dugme(iki('Şimdi kendi cümleni kur', 'Now build your own sentence'), () => { yer.koy(1); kendi(); }, 'dugme belir'));
        devam.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
      iceri(ust(y.ad, gun), cizgi(0),
        el('div', { class: 'orta' },
          el('div', { class: 'metinK' }, el('p', { lang: 'en' }, isaretliMetin(y)), ceviri),
          el('div', { class: 'metinA' }, el('div', { class: 'dinlet' }, dinleB), trB),
          el('p', { class: 'sola kelimeN' }, iki('Altı çizili olanlar bu dersin kelimeleri.', 'The underlined words are from this lesson.')), soru),
        el('div', { class: 'alt' }, devam));
      calarken(dinleB, () => de(y.metin));
    };
    const kendi = () => (H.siparis ? siparis(gun, son) : kendiCumle(gun, son));
    if (yer.al() > 0) kendi();
    else metinEkrani();
  }
  /** Kendi cümlesi: kalıp durur, örnek istenince açılır, söyleyip kendini dinler */
  function kendiCumle(gun, son) {
    const K = H.kendi;
    let ses = null;
    const ornek = el('div', { class: 'cevapK' });
    const ornekB = dugme(iki('Örneği göster', 'Show an example'), () => {
      const o = el('button', { type: 'button', class: 'ornek belir', style: 'margin-top:16px' }, el('b', { lang: 'en' }, K.ornek));
      o.addEventListener('click', () => calarken(o, () => de(K.ornek, 0.65)));
      ornek.replaceChildren(o);
      calarken(o, () => de(K.ornek));
    }, 'yazi', { style: 'margin:8px 0 0 -12px' });
    ornek.append(ornekB);
    const sen = calDugme(() => dizi(() => cal(ses)), 'sen', iki('Sen', 'You'));
    const dinlet = el('div', { class: 'dinlet' });
    const alt = el('div', { class: 'alt' });
    const mik = mikDugme((blob) => {
      ses = blob;
      dinlet.replaceChildren(sen);
      bitis(iki('Kendini dinle. Kalıbı kullandın mı? İstersen yeniden söyle.', 'Listen to yourself. Did you use the pattern? Say it again if you like.'));
      calarken(sen, () => dizi(() => cal(blob)));
    }, () => bitis(MIKSIZ), 15);
    const bitis = (yazi) => alt.replaceChildren(mik, el('p', { class: 'sessiz' }, yazi), dugme(iki('Bitir', 'Finish'), son));
    alt.append(mik, el('p', { class: 'sessiz' }, iki('Dokun ve söyle. Bitince bir daha dokun.', 'Tap and speak. Tap again when you’re done.')), dugme(iki('Kaydetmeden söyledim', 'I said it without recording'), son, 'yazi'));
    sus();
    iceri(ust(iki('Kendi cümlen', 'Your own sentence'), gun), cizgi(0.6), el('div', { class: 'orta' }, el('div', { class: 'gorev' }, el('span', {}, iki('Sıra sende', 'Your turn')), el('b', {}, K.gorev)), el('div', { class: 'cumle orta27', lang: 'en' }, K.kalip.split('___').flatMap((p, i) => (i ? [el('span', { class: 'bosluk kisa' }, '\u00a0'), p] : [p]))), ornek, dinlet), alt);
  }
  /** A1: cümle parçalardan seçilerek kurulur */
  function siparis(gun, son) {
    const D = H.siparis;
    const bul = (l, x) => (l.find(([e]) => e === x) || [])[1];
    const buyut = (s) => s[0].toLocaleUpperCase('tr') + s.slice(1);
    const turkce = ([b, i, e]) => `${buyut(bul(D.boy, b))} boy ${e ? bul(D.ek, e) + ' ' : ''}bir ${bul(D.icecek, i)}`;
    const ingilizce = ([b, i, e]) => `Can I have a ${b} ${i}${e ? ' ' + e : ''}, please?`;
    const sec = ['small', 'tea', null];
    const cumle = el('div', { class: 'cumle', lang: 'en', style: 'margin-top:16px', 'aria-live': 'polite' });
    const tr = iki(el('p', { class: 'tr' }), null);
    const ekler = el('div', { class: 'grup' });
    const gruplar = [el('div', { class: 'grup' }), el('div', { class: 'grup' }), ekler];
    const git = dugme(iki('Bu cümleyi söyle', 'Say this sentence'), () => soylet({ gun, oran: 0.8, en: ingilizce(sec), govde: [cumle.cloneNode(true), tr && tr.cloneNode(true)], son }));
    const yenile = (degisen = -1) => {
      const [b, i, e] = sec;
      const parca = (t, n) => el('u', { class: n === degisen ? 'belir' : '' }, t);
      cumle.replaceChildren('Can I have a ', parca(b, 0), ' ', parca(i, 1), ...(e ? [' ', parca(e, 2)] : []), ', please?');
      if (tr) tr.textContent = `${turkce(sec)} alabilir miyim, lütfen?`;
      gruplar.forEach((g, n) => [...g.querySelectorAll('.cip')].forEach((c) => { const s = !!sec[n] && c.textContent === Dock.birarada(sec[n]); c.classList.toggle('sec', s); c.setAttribute('aria-pressed', String(s)); }));
      ekler.style.visibility = i === 'water' ? 'hidden' : '';
    };
    [[iki('Hangi boy?', 'What size?'), D.boy], [iki('Ne içeceksin?', 'What will you drink?'), D.icecek], [iki('Nasıl olsun?', 'How would you like it?'), D.ek]].forEach(([ad, l], n) => gruplar[n].append(el('b', {}, ad), el('div', {}, l.map(([x]) => dugme(x, () => {
      sec[n] = n === 2 && sec[2] === x ? null : x;
      if (sec[1] === 'water') sec[2] = null;
      yenile(n);
    }, 'cip', { lang: 'en' })))));
    yenile();
    sus();
    iceri(ust(iki('Kendi cümlen', 'Your own sentence'), gun), cizgi(0.6), el('div', { class: 'orta' }, el('div', { class: 'gorev' }, el('span', {}, iki('Sıra sende', 'Your turn')), el('b', {}, iki('Kendi siparişini kur', D.baslik))), cumle, tr, gruplar), el('div', { class: 'alt' }, git));
  }
  const sesAdi = (ek) => `${haftaAdi()}-hikaye-${ek}`;
  /** Aynı hikâye üç kez anlatılır, sonuncudan önce örnek dinlenir. Sonunda ilk ve son kayıt karşılaştırılır */
  function konus(gun, son, yer) {
    const K = H.konus;
    let tur = yer.al();
    const TURLAR = [iki('Rahat rahat', 'Take your time'), iki('Aynısını bir daha', 'The same story again'), iki('Örneği dinle, son kez anlat', 'Hear the example, tell again')];
    const liste = () => el('ol', { class: 'turlar' }, TURLAR.map((ad, i) => el('li', { class: i < tur ? 'oldu' : i === tur ? 'simdi' : '' }, el('span', { class: 'turNo', html: i < tur ? ikon('tik', 20) : String(i + 1) }), el('b', {}, ad), el('span', {}, iki(`${K.sure[i]} sn`, `${K.sure[i]} s`)))));
    const gorev = () => el('div', { class: 'gorev' }, el('span', {}, iki('Anlat', 'Tell')), el('b', {}, K.gorev));
    const ornekEkrani = () => {
      sus();
      const d = calDugme(() => de(K.ornek), '', iki('Örneği dinle', 'Listen to the example'));
      iceri(ust(iki('Kendi hikâyen', 'Your own story'), gun), cizgi(0.62), el('div', { class: 'orta' }, el('div', { class: 'metinK' }, el('p', { lang: 'en' }, K.ornek)), el('div', { class: 'dinlet' }, d)), el('div', { class: 'alt' }, el('p', { class: 'sessiz' }, iki('Bu bir örnek. Beğendiğin bir cümleyi kendi hikâyene al.', 'This is an example. Take a sentence you like into your own story.')), dugme(iki('Son kez anlat', 'Tell it one last time'), kart)));
      calarken(d, () => de(K.ornek));
    };
    const kart = () => {
      yer.koy(tur);
      if (tur >= 3) return karsilastir();
      const alt = el('div', { class: 'alt' });
      const sonraki = () => { tur++; if (tur === 2) { yer.koy(tur); ornekEkrani(); } else kart(); };
      const mik = mikDugme((blob) => {
        // İlk kayıt hiç silinmez ki aylar sonra bugünkü sesinle karşılaştırılabilsin
        if (tur === 0) {
          getir(sesAdi('ilk')).then((ilk) => { if (!ilk) sakla(sesAdi('ilk'), blob); });
          sakla(sesAdi('bir'), blob);
        }
        sakla(sesAdi('son'), blob);
        alt.replaceChildren(mik, el('p', { class: 'sessiz' }, iki('Kaydedildi. İstersen bu turu yeniden anlat.', 'Saved. Tell this round again if you like.')), dugme(tur < 2 ? iki('Sıradaki tur', 'Next round') : iki('Kayıtlarını dinle', 'Listen to your recordings'), sonraki));
      }, () => alt.replaceChildren(mik, el('p', { class: 'sessiz' }, iki('Mikrofon açılamadı. Kaydetmeden, sesli anlatıp devam edebilirsin.', 'Couldn’t open the microphone. You can tell it out loud without recording and carry on.')), dugme(iki('Anlattım', 'I told it'), sonraki)), K.sure[tur]);
      alt.append(mik, el('p', { class: 'sessiz' }, iki('Dokun ve anlat. Bitince bir daha dokun.', 'Tap and tell. Tap again when you’re done.')), dugme(iki('Kaydetmeden anlattım', 'I told it without recording'), sonraki, 'yazi'));
      sus();
      iceri(ust(iki('Kendi hikâyen', 'Your own story'), gun), cizgi(tur / 3), el('div', { class: 'orta' }, gorev(), liste(), el('div', { class: 'ipuclari' }, K.ipucu.map((x) => el('span', { lang: 'en' }, x)))), alt);
    };
    const karsilastir = async () => {
      const [bir, sonu] = await Promise.all([getir(sesAdi('bir')), getir(sesAdi('son'))]);
      // Kayıt yoksa karşılaştıracak bir şey de yoktur
      if (!bir || !sonu) return son();
      sus();
      const satir = (ad, not, blob) => el('div', { class: 'kiyas' }, calDugme(() => dizi(() => cal(blob)), 'cal ufak', '', 26, 'currentColor', { 'aria-label': iki(`${ad} dinle`, `Listen: ${ad}`) }), el('span', {}, el('b', {}, ad), el('span', {}, not)));
      iceri(ust(iki('Kendi hikâyen', 'Your own story'), gun), cizgi(1), el('div', { class: 'orta' }, el('p', { class: 'giris', style: 'margin-top:16px' }, iki('İkisini peş peşe dinle. Nerede daha az durakladın?', 'Listen to them one after the other. Where did you pause less?')), satir(iki('İlk anlatışın', 'Your first try'), iki('Bugün, birinci tur', 'Today, round one'), bir), satir(iki('Son anlatışın', 'Your last try'), iki('Bugün, üçüncü tur', 'Today, round three'), sonu)), el('div', { class: 'alt' }, dugme(iki('Bitir', 'Finish'), son)));
    };
    if (tur === 2) ornekEkrani();
    else kart();
  }
  async function hikayeDinle() {
    const [ilk, sonu] = await Promise.all([getir(sesAdi('ilk')), getir(sesAdi('son'))]);
    return dizi(...(sonu ? [ilk && (() => cal(ilk)), () => cal(sonu)].filter(Boolean) : [() => soyle(H.konus.ornek)]));
  }

  // ---- açılış ----
  if (synth) synth.getVoices();
  history.replaceState(null, '');
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { sus(); kaydiBirak(); } else if (S) esitle();
  });
  window.addEventListener('online', () => S && esitle());
  let acilan = bugun();
  window.addEventListener('focus', () => {
    // Uygulama açık kalıp gün dönerse ana ekran tazelenir
    if (S && acilan !== bugun() && evdeMi()) ana(null);
    acilan = bugun();
  });
  // Başka bir sekmede çalışıldıysa kayıt oradan alınır, üstüne yazılmaz
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY || !S) return;
    S = oku();
    haftayiKur();
    if (evdeMi()) ana(null);
  });
  // Sessiz bir parça ilk dokunuşta çalınır, oynatıcı sonraki sesler için açılmış olur
  document.addEventListener('click', () => {
    if (hoparlor.src) return;
    hoparlor.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
    hoparlor.play().catch(() => {});
  }, { capture: true, once: true });
  // İçerik program dosyasıyla gelir (veri.js), ilk çizim internet beklemez. Ses listesi arkadan yetişir
  C = icerikte(Dock.dil());
  document.title = AD;
  logoCizim = document.getElementById('logo').innerHTML;
  S = oku();
  Dock.yedekAl(KEY, S, Kayit);
  haftayiKur();
  ana(null);
  // Bugün'deki "Ders" doğrudan sıradaki adımı açar (?is=1)
  if (Dock.istek('is') && S.girdi && Kayit.seviye(S) && bitenGun() < H.gunler.length && !bugunBitti()) gunBasla();
  esitle();
  bulutuAc();
  fetch('ses/liste.json').then((c) => (c.ok ? c.json() : {})).catch(() => ({})).then((sesler) => {
    SESLER = sesler;
    hepsiniIndir();
  });
  // Yeni sürüm gelince yalnızca ana ekranda ya da kayıt beklenirken, açık sayfa yokken tazelenir
  Dock.surumIzle('/gunebakan/ingilizce/', () => !!S && !document.querySelector('.perde') && !!ekran.querySelector('[data-ev], [data-bekle]'));
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('/gunebakan/ingilizce/sw.js').catch(() => {});
})();
