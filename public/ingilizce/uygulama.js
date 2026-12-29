/* İngilizce: haftada bir konuşma, günde dört kelime. Kayıt yalnızca bu cihazda durur. */
(() => {
  'use strict';
  const KEY = 'ingilizce/v1';
  /** Boyanın yarıya inmesi için geçen gün. Her hatırlayışta bir sonrakine geçilir. */
  const YARI = [1, 3, 7, 16, 35, 80, 180];
  const BILDIGI = 3;
  const EN_COK_TEKRAR = 15;
  const ekran = document.getElementById('ekran');
  let C, H, S;

  // ---- kayıt ----
  const bugun = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const gunFarki = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 864e5);
  const oku = () => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && s.v === 1) return s;
    } catch (e) { /* bozuk ya da kapalı kayıt */ }
    return { v: 1, kelime: {}, adim: [], gun: null };
  };
  let yazamadi = false;
  const yaz = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
    } catch (e) {
      yazamadi = true;
    }
  };
  /** 1 taze, 0 silinmiş */
  const tazelik = (w) => {
    const k = S.kelime[w];
    return Math.pow(0.5, Math.max(0, gunFarki(k.t, bugun())) / YARI[k.d]);
  };
  const solanlar = () => Object.keys(S.kelime).filter((w) => C.kelimeler[w] && tazelik(w) <= 0.5).sort((a, b) => tazelik(a) - tazelik(b));
  const boya = (w, d) => {
    S.kelime[w] = { d: Math.max(0, Math.min(YARI.length - 1, d)), t: bugun() };
    yaz();
  };

  // ---- ses kaydı deposu ----
  const depo = () =>
    new Promise((ok, no) => {
      const r = indexedDB.open('ingilizce', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('ses');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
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
      t = setTimeout(son, 15000);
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
  /** Dokunur dokunmaz çalsın diye bütün sesler açılışta sırayla iner */
  const hepsiniIndir = async () => {
    const kalan = [...new Set(Object.values(SESLER))];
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
      if (url && (await oynat(url, hiz < 0.8 ? 0.72 : 1))) return;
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

  // ---- mikrofon ----
  let kayit = null;
  const kaydiBirak = () => {
    if (!kayit) return;
    const k = kayit;
    kayit = null;
    k.iptal = true;
    k.kapat();
  };
  const kaydet = async (dugme, bitince, olmadi) => {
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
    const sure = setTimeout(() => k.kapat(), 8000);
    rec.ondataavailable = (e) => e.data.size && parca.push(e.data);
    rec.onstop = () => {
      clearTimeout(sure);
      cancelAnimationFrame(kare);
      if (ctx) ctx.close().catch(() => {});
      birak();
      if (kayit === k) kayit = null;
      dugme.classList.remove('acik');
      dugme.style.removeProperty('--ses');
      dugme.setAttribute('aria-label', 'Kaydet');
      dugme.innerHTML = ikon('mik', 36, '#fff');
      if (k.iptal) return;
      if (parca.length) bitince(new Blob(parca, { type: rec.mimeType || parca[0].type }));
      else olmadi();
    };
    k.kapat = () => rec.state !== 'inactive' && rec.stop();
    rec.start();
    dugme.classList.add('acik');
    dugme.setAttribute('aria-label', 'Kaydı bitir');
    dugme.innerHTML = ikon('dur', 40, '#fff');
  };

  // ---- çizim ----
  const el = (tag, attrs = {}, ...cocuk) => {
    const e = document.createElement(tag);
    for (const [a, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (a === 'on') e.addEventListener('click', v);
      else if (a === 'html') e.innerHTML = v;
      else e.setAttribute(a, v === true ? '' : v);
    }
    e.append(...cocuk.flat().filter((c) => c !== null && c !== undefined && c !== false));
    return e;
  };
  const IKON = {
    cal: '<path d="M8 5.5l10.5 6.5L8 18.5z" fill="currentColor"/>',
    mik: '<path d="M12 3.5a3 3 0 0 1 3 3V12a3 3 0 0 1-6 0V6.500a3 3 0 0 1 3-3zM6 11.500a6 6 0 0 0 12 0M12 17.500V21"/>',
    dur: '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>',
    geri: '<path d="M14.500 5.500L8 12l6.500 6.500"/>',
  };
  const ikon = (k, z = 24, renk = 'currentColor') => `<svg width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" style="color:${renk}" aria-hidden="true">${IKON[k]}</svg>`;
  const dugme = (yazi, on, sinif = 'dugme', attrs = {}) => el('button', { class: sinif, type: 'button', on, ...attrs }, yazi);
  const goster = (...cocuk) => {
    ekran.replaceChildren(...cocuk.flat().filter(Boolean));
    window.scrollTo(0, 0);
  };
  let halkaCizim;
  /** done: dolu parça, simdi: noktalı parça, yeni: kendi kendine çizilen parça */
  const halka = (done, { simdi = -1, yeni = -1, orta = '' } = {}) => {
    const n = halkaCizim.p.length;
    const tam = done >= n;
    let o = '';
    if (tam) {
      const gec = yeni >= 0 ? ' style="animation-delay:.8s"' : '';
      const s = yeni >= 0 ? 'ciz' : '';
      o += `<circle cx="180" cy="180" r="124" fill="#BFDDE8" class="${yeni >= 0 ? 'bel' : ''}"${gec}/>`;
      o += halkaCizim.h.map((d, i) => `<path d="${d}" pathLength="1" class="${s}"${yeni >= 0 ? ` style="animation-delay:${0.9 + i * 0.4}s"` : ''} fill="none" stroke="#2F7F9E" stroke-width="${i ? 4 : 6.4}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
    }
    halkaCizim.p.forEach((d, i) => {
      const a0 = i * 72 + 9;
      const nokta = (a) => `${(180 + 140 * Math.sin((a * Math.PI) / 180)).toFixed(1)} ${(180 - 140 * Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
      const yay = `M${nokta(a0)}A140 140 0 0 1 ${nokta(a0 + 54)}`;
      if (i < done) o += `<path d="${d}" pathLength="1" class="${i === yeni ? 'ciz' : ''}" fill="none" stroke="#2A2418" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>`;
      else if (i === simdi) o += `<path d="${yay}" fill="none" stroke="#2F7F9E" stroke-width="17" stroke-linecap="round" stroke-dasharray=".1 32.8"/>`;
      else o += `<path d="${yay}" fill="none" stroke="#A79B80" stroke-width="7" stroke-linecap="round"/>`;
    });
    return el('div', { class: tam ? 'halka tam' : 'halka', role: 'img', 'aria-label': `${n} parçanın ${Math.min(done, n)} tanesi dolu` }, el('div', { html: `<svg viewBox="22 22 316 316" aria-hidden="true">${o}</svg>` }), orta && el('b', {}, orta));
  };
  const parcaBoya = (w, on) => {
    const a = tazelik(w);
    const b = el('i');
    b.style.opacity = Math.max(0.06, a * a * 0.95).toFixed(2);
    return el('button', { type: 'button', class: `boya${a <= 0.5 ? ' sol' : ''}${a < 0.2 ? ' bitik' : ''}`, on }, b, el('b', {}, w));
  };
  const ust = (yazi, sag) => {
    const g = el('button', { type: 'button', 'aria-label': 'Ana ekrana dön', on: ana, html: ikon('geri', 26) });
    return el('div', { class: 'ust' }, g, yazi, sag && el('span', {}, sag));
  };
  const cizgi = (oran) => {
    const i = el('i');
    i.style.width = `${Math.round(oran * 100)}%`;
    return el('div', { class: 'cizgi', 'aria-hidden': 'true' }, i);
  };
  const sesUyari = () => sesYok() && el('p', { class: 'uyari' }, 'Bu cihazda İngilizce konuşan bir ses bulunamadı. Cümleler yazıyla sürer.');
  const karis = (l) => {
    const a = [...l];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // ---- ana ekran ----
  const bitenGun = () => S.adim.length;
  const bugunBitti = () => S.adim[S.adim.length - 1] === bugun();
  function ana() {
    sus();
    kaydiBirak();
    const n = bitenGun();
    const tam = n >= H.gunler.length;
    const ad = H.ad.split(' ');
    const solan = solanlar();
    const hepsi = Object.keys(S.kelime).filter((w) => C.kelimeler[w]);
    const adimlar = H.gunler.map((g, i) =>
      dugme(g.adim, () => adimAc(i, ana), i < n ? 'oldu' : i === n ? 'simdi' : '', { disabled: i > n || (i === n && !tam), 'aria-label': i < n ? `${g.adim}, bitti. Tekrar aç` : i === n ? `${g.adim}, sıradaki` : `${g.adim}, henüz açılmadı` }),
    );
    const alt = [];
    if (tam) {
      alt.push(dugme('Konuşmayı tekrar et', () => adimAc(H.gunler.length - 1, ana)));
      alt.push(el('p', { class: 'sessiz' }, 'İkinci hafta henüz hazır değil. Kelimelerin solmaya devam eder, gelip boyayabilirsin.'));
    } else if (bugunBitti()) {
      alt.push(el('p', { class: 'sessiz' }, `Bugünlük tamam. Yarın: ${H.gunler[n].adim}.`), dugme('Sıradakini şimdi yap', gunBasla, 'dugme bos'));
    } else {
      const say = solan.length ? `${solan.length} solan kelime, 4 yeni kelime` : '4 yeni kelime';
      const surdu = S.gun && S.gun.n === n && S.gun.kelimeBitti;
      alt.push(dugme(surdu ? `Devam et: ${H.gunler[n].adim}` : `Bugün: ${H.gunler[n].adim}`, gunBasla));
      alt.push(el('p', { class: 'sessiz' }, surdu ? 'Kelimeler bitti, konuşma kaldı.' : `${say}, sonra konuşma. Yaklaşık 10 dakika`));
    }
    goster(
      el('div', { class: 'bas' }, el('h1', {}, 'İngilizce'), el('span', {}, '1. hafta')),
      halka(n, { simdi: n, orta: el('span', {}, ad[0], el('br'), ad.slice(1).join(' ')) }),
      el('div', { class: 'adimlar' }, adimlar),
      el('div', { class: 'alt', style: 'padding-top:0' }, alt),
      yazamadi && el('p', { class: 'uyari' }, 'Bu tarayıcı kayıt tutmaya izin vermiyor. Gizli sekmedeysen normal sekmede aç.'),
      hepsi.length > 0 &&
        el('section', { class: 'solan' },
          el('div', { class: 'satir' }, solan.length ? `Solan ${solan.length} kelime` : 'Kelimelerim', solan.length ? dugme('Boya', () => tekrar(ana), 'kucuk') : dugme('Hepsi', kelimelerim, 'kucuk')),
          el('div', { class: 'boyalar' }, (solan.length ? solan : hepsi.slice(-4)).slice(0, 6).map((w) => parcaBoya(w, () => kelimelerim(w)))),
          solan.length > 0 && dugme('Bütün kelimelerim', () => kelimelerim(), 'yazi', { style: 'margin:8px 0 0 -12px' })),
    );
  }

  // ---- günün akışı: solanlar, yeni kelimeler, konuşma ----
  function gunBasla() {
    const n = bitenGun();
    if (!S.gun || S.gun.n !== n) {
      S.gun = { n, kelime: [...H.gunler[n].kelime], kelimeBitti: false };
      yaz();
    }
    const konus = () => adimAc(n, () => gunBitti(n));
    const yeni = () => (S.gun.kelimeBitti ? konus() : yeniKelimeler(konus));
    if (solanlar().length && !S.gun.kelimeBitti) tekrar(yeni);
    else yeni();
  }
  function gunBitti(n) {
    sus();
    if (bitenGun() === n) {
      S.adim.push(bugun());
      S.gun = null;
      yaz();
    }
    const tam = bitenGun() >= H.gunler.length;
    goster(
      el('div', { class: 'bitti' },
        halka(n + 1, { yeni: n }),
        el('h1', {}, tam ? 'Halkan kapandı' : 'Bugünlük tamam'),
        el('p', { class: 'sessiz' }, tam ? 'Kahve söylemenin beş adımını da bitirdin.' : `Yarın: ${H.gunler[n + 1].adim}. Bugünün kelimeleri yarın solmaya başlar.`)),
      el('div', { class: 'alt' }, tam && dugme('Konuşmanı dinle', konusmaDinle, 'dugme bos'), dugme('Ana ekran', ana)),
    );
  }

  // ---- yeni kelimeler ----
  function yeniKelimeler(son) {
    const liste = S.gun.kelime;
    let i = 0;
    const yedek = () => H.yedek.find((w) => !S.kelime[w] && !liste.includes(w));
    const kart = () => {
      if (i >= liste.length) return liste.length ? alistir(liste, son) : tamam(son);
      const w = liste[i];
      const k = C.kelimeler[w];
      goster(
        ust('Yeni kelimeler', `${i + 1} / ${liste.length}`),
        el('div', { class: 'kelime' },
          el('div', { class: 'buyuk', lang: 'en' }, w),
          el('div', { class: 'anlam' }, k.tr),
          el('button', { type: 'button', class: 'ornek', on: () => de(k.en, 0.65) }, el('b', { lang: 'en' }, k.en), el('span', {}, k.trc)),
          dugme('Tekrar dinle', () => de(w, 0.75), 'yazi', { style: 'margin-left:-12px' }),
          sesUyari()),
        el('div', { class: 'alt' }, el('div', { class: 'iki' },
          dugme('Biliyorum', () => {
            // Bilinen kelimeyle vakit geçmez: seyrek sorulur, yerine yedekten yenisi gelir
            boya(w, BILDIGI);
            const y = yedek();
            if (y) liste[i] = y;
            else liste.splice(i, 1);
            yaz();
            kart();
          }, 'dugme bos'),
          dugme('Öğreneceğim', () => { i++; kart(); }))),
      );
      dizi(() => soyle(w, 0.8), () => soyle(k.en));
    };
    const tamam = (f) => {
      S.gun.kelimeBitti = true;
      yaz();
      f();
    };
    function alistir(ks, f) {
      const kuyruk = [...karis(ks).map((w) => ['duy', w]), ...karis(ks).map((w) => ['bosluk', w]), ...karis(ks).map((w) => ['hatirla', w])];
      const toplam = kuyruk.length;
      let biten = 0;
      const sonraki = () => {
        if (!kuyruk.length) {
          ks.forEach((w) => boya(w, 0));
          return tamam(f);
        }
        const [tur, w] = kuyruk.shift();
        const cevap = (dogru) => {
          if (dogru) biten++;
          else kuyruk.splice(Math.min(2, kuyruk.length), 0, [tur, w]);
          sonraki();
        };
        ({ duy: soruDuy, bosluk: soruBosluk, hatirla: soruHatirla })[tur](w, ks, biten / toplam, cevap);
      };
      sonraki();
    }
    kart();
  }
  const secenekler = (w, ks, metin) => {
    const havuz = karis([...ks.filter((x) => x !== w), ...karis(H.gunler.flatMap((g) => g.kelime)).filter((x) => x !== w && !ks.includes(x))].slice(0, 3));
    return karis([w, ...havuz]).map((x) => [x, metin(x)]);
  };
  /** Yanlışta doğrusu gösterilir, soru biraz sonra yeniden gelir */
  const sec = (w, ks, metin, dil, cevap, sonra) => {
    const kutu = el('div', { class: 'secenek' });
    const alt = el('div', { class: 'alt', style: 'min-height:74px' });
    secenekler(w, ks, metin).forEach(([x, m]) => {
      const b = dugme(m, () => {
        if (kutu.dataset.bitti) return;
        kutu.dataset.bitti = '1';
        [...kutu.children].forEach((c) => c.dataset.w === w && c.classList.add('dogru'));
        if (x !== w) b.classList.add('yanlis');
        sonra();
        alt.append(dugme(x === w ? 'Devam' : 'Tamam, tekrar sorulsun', () => cevap(x === w)));
        alt.scrollIntoView({ block: 'nearest' });
      }, '', { 'data-w': x, lang: dil });
      kutu.append(b);
    });
    return [kutu, alt];
  };
  function soruDuy(w, ks, oran, cevap) {
    const k = C.kelimeler[w];
    const yazi = el('div', { class: 'buyuk', lang: 'en' }, sesYok() ? w : '');
    const calan = el('button', { type: 'button', class: 'cal', 'aria-label': 'Tekrar dinle', on: () => de(w, 0.75), html: ikon('cal', 34, '#fff') });
    goster(ust('Alıştırma'), cizgi(oran), el('div', { class: 'kelime' }, el('p', { class: 'soru' }, 'Ne duydun?'), el('div', { style: 'display:flex;align-items:center;gap:18px;min-height:84px' }, calan, yazi), sesUyari()), sec(w, ks, (x) => C.kelimeler[x].tr, 'tr', cevap, () => { yazi.textContent = w; }));
    de(w, 0.85);
  }
  function soruBosluk(w, ks, oran, cevap) {
    const k = C.kelimeler[w];
    const [on, arka] = k.en.split(new RegExp(`\\b${w}\\b`, 'i'));
    const bos = el('span', { class: 'bosluk' }, '\u00a0');
    goster(ust('Alıştırma'), cizgi(oran), el('div', { class: 'kelime' }, el('p', { class: 'soru' }, 'Boşluğa hangisi gelir?'), el('div', { class: 'cumle', lang: 'en', style: 'margin-top:8px' }, on, bos, arka), el('p', { class: 'tr' }, k.trc)), sec(w, ks, (x) => x, 'en', cevap, () => { bos.textContent = on ? w : w[0].toUpperCase() + w.slice(1); de(k.en); }));
  }
  function soruHatirla(w, ks, oran, cevap, baslik = 'Alıştırma') {
    const k = C.kelimeler[w];
    const orta = el('div', { class: 'kelime' }, el('p', { class: 'soru' }, 'İngilizcesi neydi? Sesli söyle.'), el('div', { class: 'buyuk' }, k.tr));
    const alt = el('div', { class: 'alt' }, dugme('Göster', () => {
      orta.append(el('div', { class: 'ornek' }, el('b', { lang: 'en', style: 'font-size:30px' }, w), el('b', { lang: 'en', style: 'margin-top:6px' }, k.en), el('span', {}, k.trc)));
      alt.replaceChildren(el('div', { class: 'iki' }, dugme('Unutmuşum', () => cevap(false), 'dugme bos'), dugme('Hatırladım', () => cevap(true))));
      dizi(() => soyle(w, 0.8), () => soyle(k.en));
    }));
    sus();
    goster(ust(baslik), cizgi(oran), orta, alt);
  }

  // ---- solanları boya ----
  function tekrar(son) {
    const ks = solanlar().slice(0, EN_COK_TEKRAR);
    const kuyruk = ks.map((w) => ({ w, unuttu: false }));
    let biten = 0;
    const sonraki = () => {
      if (!kuyruk.length) {
        sus();
        return goster(
          el('div', { class: 'bitti' }, el('div', { class: 'boyalar', style: 'justify-content:center' }, ks.map((w) => parcaBoya(w, () => de(w)))), el('h1', {}, ks.length === 1 ? 'Kelime boyandı' : `${ks.length} kelime boyandı`), el('p', { class: 'sessiz' }, 'Hatırladıkların bu kez daha yavaş solacak.')),
          el('div', { class: 'alt' }, dugme('Devam', son)),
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
      }, 'Solan kelimeler');
    };
    sonraki();
  }
  function kelimelerim(acik) {
    sus();
    const hepsi = Object.keys(S.kelime).filter((w) => C.kelimeler[w]);
    const solan = solanlar();
    const taze = hepsi.filter((w) => !solan.includes(w));
    const kutu = el('div', { class: 'alt', style: 'position:sticky;bottom:0;background:#fff;padding-bottom:12px' });
    const ac = (w) => {
      const k = C.kelimeler[w];
      kutu.replaceChildren(el('button', { type: 'button', class: 'ornek', style: 'margin:0', on: () => dizi(() => soyle(w, 0.7), () => soyle(k.en, 0.7)) }, el('b', {}, el('span', { lang: 'en', style: 'font-size:24px;color:var(--ink)' }, w), '  ', k.tr), el('b', { lang: 'en', style: 'margin-top:4px;font-size:17px' }, k.en), el('span', {}, k.trc)));
      dizi(() => soyle(w, 0.8), () => soyle(k.en));
    };
    const grup = (ad, l) => l.length > 0 && [el('h2', {}, ad), el('div', { class: 'boyalar' }, l.map((w) => parcaBoya(w, () => ac(w))))];
    goster(ust('Kelimelerim', String(hepsi.length)), el('div', { class: 'orta' }, grup('Solmak üzere', solan), grup('Taze', taze)), kutu);
    if (typeof acik === 'string') ac(acik);
  }

  // ---- konuşmanın beş adımı ----
  function adimAc(i, son) {
    [dinle, kur, soyleAdim, degistir, konus][i](`${i + 1}. gün`, son);
  }
  function dinle(gun, son) {
    let tur = 0;
    const satir = H.konusma.map((l) => el('button', { type: 'button', class: `balon ${l.k}`, on: () => { isaret(-1); de(l.en, 0.6); } }, el('b', { lang: 'en' }, l.en), el('span', {}, l.tr)));
    const kutu = el('div', { class: 'konusma' }, satir);
    const isaret = (i) => satir.forEach((s, j) => s.classList.toggle('acik', i === j));
    const alt = el('div', { class: 'alt' });
    const oynat = async () => {
      const bitti = await dizi(...H.konusma.map((l, i) => async () => { isaret(i); await soyle(l.en, 0.85); isaret(-1); await new Promise((r) => setTimeout(r, 350)); }));
      isaret(-1);
      if (bitti && kutu.isConnected) { tur++; ciz(); }
    };
    const ciz = () => {
      const c = el('button', { type: 'button', class: 'cal', 'aria-label': 'Konuşmayı dinle', on: oynat, html: ikon('cal', 34, '#fff') });
      if (tur === 0) alt.replaceChildren(c, el('p', { class: 'sessiz' }, 'Konuşmayı dinle. Bir cümleye dokunursan yavaş söyler.'));
      else if (tur === 1) alt.replaceChildren(el('p', { class: 'sessiz' }, 'Şimdi Türkçesi olmadan anlamayı dene.'), dugme('Türkçesiz dinle', () => { kutu.classList.add('gizli'); oynat(); }));
      else {
        kutu.classList.remove('gizli');
        alt.replaceChildren(el('div', { class: 'iki' }, dugme('Bir daha dinle', oynat, 'dugme bos'), dugme('Bitir', son)));
      }
    };
    sus();
    goster(ust(H.ad, gun), el('div', { class: 'orta' }, kutu, sesUyari()), alt);
    ciz();
  }
  function kur(gun, son) {
    let i = 0;
    const kart = () => {
      if (i >= H.kur.length) return son();
      const s = H.kur[i];
      const parca = s.en.replace(/[.,?!]/g, '').split(' ').map((x, j) => (j || x === 'I' ? x : x.toLowerCase()));
      let yanlis = 0;
      let bitti = false;
      const taslar = (() => {
        let k = karis(parca.map((x, j) => j));
        for (let t = 0; t < 8 && k.map((j) => parca[j]).join(' ') === parca.join(' '); t++) k = karis(k);
        return k.map((j) => el('button', { type: 'button', class: 'tas', lang: 'en', on: (e) => tasi(e.currentTarget) }, parca[j]));
      })();
      const yuva = el('div', { class: 'yuva', 'aria-label': 'Kurduğun cümle' });
      const havuz = el('div', { class: 'taslar' }, taslar);
      const not = el('p', { class: 'sessiz', 'aria-live': 'polite', style: 'min-height:22px' }, 'Kelimelere sırayla dokun.');
      const alt = el('div', { class: 'alt' }, not);
      const tasi = (t) => {
        if (bitti) return;
        (t.parentNode === yuva ? havuz : yuva).append(t);
        if (havuz.children.length) return void (not.textContent = '');
        const benim = [...yuva.children].map((x) => x.textContent).join(' ');
        if (benim === parca.join(' ')) {
          bitti = true;
          yuva.classList.add('tamam');
          alt.replaceChildren(el('b', { lang: 'en', style: 'font-size:20px' }, s.en), dugme('Devam', () => { i++; kart(); }));
          de(s.en);
        } else {
          yanlis++;
          not.textContent = yanlis < 2 ? 'Sıra tam olmadı. Yerini değiştirmek için kelimeye dokun.' : `Doğrusu: ${s.en}`;
        }
      };
      sus();
      goster(ust(H.ad, gun), cizgi(i / H.kur.length), el('div', { class: 'orta' }, el('div', { class: 'cumle', style: 'font-size:27px' }, s.tr), yuva, havuz), alt);
    };
    kart();
  }
  /** Söyle, kaydet, aslıyla arka arkaya dinle. Söyle ve Değiştir adımlarında aynıdır. */
  function soylet({ baslik, gun, oran, govde, en, okunus, son }) {
    let ses = null;
    const asil = el('button', { type: 'button', on: () => de(en, 0.75), html: ikon('cal', 22) + 'Aslı' });
    const sen = el('button', { type: 'button', class: 'sen', disabled: true, on: () => ses && dizi(() => cal(ses)), html: ikon('cal', 22) + 'Sen' });
    const alt = el('div', { class: 'alt' });
    const mik = mikDugme((blob) => {
      ses = blob;
      sen.disabled = false;
      bitis('İkisini karşılaştır. İstersen yeniden söyle.');
      dizi(() => soyle(en), () => cal(blob));
    }, () => bitis('Mikrofon açılamadı. Kaydetmeden, sesli söyleyip devam edebilirsin.'));
    const bitis = (yazi) => alt.replaceChildren(mik, el('p', { class: 'sessiz' }, yazi), dugme('Devam', son));
    alt.append(mik, el('p', { class: 'sessiz' }, 'Dokun ve söyle. Bitince bir daha dokun.'), dugme('Kaydetmeden söyledim', son, 'yazi'));
    const oku = okunus && dugme('Okunuşunu göster', () => oku.replaceWith(el('p', { class: 'tr', style: 'color:var(--deep);margin-top:4px' }, okunus)), 'yazi', { style: 'margin-left:-12px' });
    goster(ust(baslik, gun), oran !== undefined && cizgi(oran), el('div', { class: 'orta' }, govde, oku && el('div', {}, oku), el('div', { class: 'dinlet' }, asil, sen), sesUyari()), alt);
    de(en);
  }
  const mikDugme = (bitince, olmadi) => {
    const b = el('button', { type: 'button', class: 'mik', 'aria-label': 'Kaydet', html: ikon('mik', 36, '#fff') });
    b.addEventListener('click', () => kaydet(b, bitince, olmadi));
    return b;
  };
  function soyleAdim(gun, son) {
    let i = 0;
    const kart = () => {
      if (i >= H.soyle.length) return son();
      const s = H.soyle[i];
      soylet({ baslik: H.ad, gun, oran: i / H.soyle.length, en: s.en, okunus: s.ok, govde: [el('div', { class: 'cumle', lang: 'en' }, s.en), el('p', { class: 'tr' }, s.tr)], son: () => { i++; kart(); } });
    };
    kart();
  }
  function degistir(gun, son) {
    const D = H.degistir;
    const bul = (l, x) => (l.find(([e]) => e === x) || [])[1];
    const buyut = (s) => s[0].toLocaleUpperCase('tr') + s.slice(1);
    const turkce = ([b, i, e]) => `${buyut(bul(D.boy, b))} boy ${e ? bul(D.ek, e) + ' ' : ''}bir ${bul(D.icecek, i)}`;
    const ingilizce = ([b, i, e]) => `Can I have a ${b} ${i}${e ? ' ' + e : ''}, please?`;
    let tur = 0;
    const kart = () => {
      if (tur > D.hedef.length) return son();
      const hedef = D.hedef[tur];
      const sec = tur % 2 ? ['small', 'tea', null] : ['large', 'coffee', null];
      const ciz = () => {
        const [b, i, e] = sec;
        const uydu = !hedef || hedef.every((x, n) => x === sec[n]);
        const cip = (n, l) => l.map(([x]) => dugme(x, () => {
          sec[n] = n === 2 && sec[2] === x ? null : x;
          if (sec[1] === 'water') sec[2] = null;
          ciz();
        }, sec[n] === x ? 'cip sec' : 'cip', { lang: 'en', 'aria-pressed': String(sec[n] === x) }));
        const grup = (ad, n, l) => el('div', { class: 'grup' }, el('b', {}, ad), el('div', {}, cip(n, l)));
        const cumle = el('div', { class: 'cumle', lang: 'en', style: 'margin-top:14px' }, 'Can I have a ', el('u', {}, b), ' ', el('u', {}, i), e && [' ', el('u', {}, e)], ', please?');
        const y = window.scrollY;
        goster(
          ust(H.ad, gun), cizgi(tur / (D.hedef.length + 1)),
          el('div', { class: 'orta' },
            el('div', { class: 'sira', style: 'align-self:flex-start;margin-top:18px' }, el('span', {}, hedef ? 'Bunu iste' : 'Sıra sende'), el('b', {}, hedef ? turkce(hedef) : 'Kendi siparişini kur')),
            cumle, el('p', { class: 'tr' }, `${turkce(sec)} alabilir miyim, lütfen?`),
            grup('Hangi boy?', 0, D.boy), grup('Ne içeceksin?', 1, D.icecek), i !== 'water' && grup('Nasıl olsun?', 2, D.ek)),
          el('div', { class: 'alt' }, dugme(uydu ? 'Bu cümleyi söyle' : 'Cümleyi istenene uydur', () => {
            soylet({ baslik: H.ad, gun, oran: (tur + 0.5) / (D.hedef.length + 1), en: ingilizce(sec), govde: [cumle, el('p', { class: 'tr' }, `${turkce(sec)} alabilir miyim, lütfen?`)], son: () => { tur++; kart(); } });
          }, 'dugme', { disabled: !uydu })),
        );
        window.scrollTo(0, y);
      };
      sus();
      ciz();
    };
    kart();
  }
  function konus(gun, son) {
    let i = 0;
    const kart = () => {
      if (i >= H.konus.length) return son();
      const t = H.konus[i];
      const soru = H.konusma[t.soru];
      const cevap = H.konusma[t.cevap];
      let ses = null;
      let kez = 0;
      const sor = () => de(soru.en, kez++ ? 0.65 : 0.9);
      const yazili = el('b', { lang: 'en' }, sesYok() ? soru.en : 'Barista soruyor');
      const yardim = el('div', { style: 'align-self:flex-end;text-align:right' });
      const goster1 = dugme('Takıldım, cümleyi göster', () => ac(), 'yazi', { style: 'margin-right:-12px' });
      const ac = () => {
        if (!goster1.isConnected) return;
        yardim.replaceChildren(el('div', { class: 'balon b', style: 'max-width:none;margin-top:12px' }, el('b', { lang: 'en' }, cevap.en), el('span', {}, cevap.tr)));
      };
      yardim.append(goster1);
      const dinlet = el('div', { class: 'dinlet', style: 'justify-content:flex-end' });
      const alt = el('div', { class: 'alt' });
      const mik = mikDugme((blob) => {
        ses = blob;
        // İlk kayıt hiç silinmez ki aylar sonra bugünkü sesinle karşılaştırılabilsin
        const id = `h1-${i}`;
        getir(id).then((ilk) => { if (!ilk) sakla(id, blob); });
        sakla(`${id}-son`, blob);
        bitis('Kendi sesini ve doğrusunu dinle.');
        dizi(() => cal(blob), () => soyle(cevap.en));
      }, () => bitis('Mikrofon açılamadı. Kaydetmeden, sesli söyleyip devam edebilirsin.'));
      const bitis = (yazi) => {
        ac();
        yazili.textContent = soru.en;
        dinlet.replaceChildren(el('button', { type: 'button', on: () => de(cevap.en, 0.75), html: ikon('cal', 22) + 'Doğrusu' }), ses ? el('button', { type: 'button', class: 'sen', on: () => dizi(() => cal(ses)), html: ikon('cal', 22) + 'Sen' }) : '');
        alt.replaceChildren(mik, el('p', { class: 'sessiz' }, yazi), dugme(i === H.konus.length - 1 ? 'Bitir' : 'Devam', () => { i++; kart(); }));
      };
      alt.append(mik, el('p', { class: 'sessiz' }, 'Dokun ve cevap ver. Bitince bir daha dokun.'), dugme('Kaydetmeden söyledim', () => bitis('Doğrusunu dinle.'), 'yazi'));
      goster(
        ust(H.ad, gun), cizgi(i / H.konus.length),
        el('div', { class: 'orta' },
          el('button', { type: 'button', class: 'soruyor', 'aria-label': 'Soruyu tekrar dinle', on: sor, html: ikon('cal', 28) }, yazili),
          el('div', { class: 'sira' }, el('span', {}, 'Sıra sende'), el('b', {}, t.ipucu)),
          yardim, dinlet, sesUyari()),
        alt,
      );
      sor();
    };
    kart();
  }
  async function konusmaDinle() {
    const kayitlar = await Promise.all(H.konus.map((_, i) => getir(`h1-${i}-son`)));
    const isler = [];
    H.konus.forEach((t, i) => {
      isler.push(() => soyle(H.konusma[t.soru].en));
      isler.push(() => (kayitlar[i] ? cal(kayitlar[i]) : soyle(H.konusma[t.cevap].en)));
    });
    dizi(...isler);
  }

  // ---- açılış ----
  if (synth) synth.getVoices();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { sus(); kaydiBirak(); }
  });
  let acilan = bugun();
  window.addEventListener('focus', () => {
    // Uygulama açık kalıp gün dönerse ana ekrandaki boyalar tazelenir
    if (acilan !== bugun() && ekran.querySelector('.adimlar')) ana();
    acilan = bugun();
  });
  // Sessiz bir parça ilk dokunuşta çalınır, oynatıcı sonraki sesler için açılmış olur
  document.addEventListener('click', () => {
    if (hoparlor.src) return;
    hoparlor.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
    hoparlor.play().catch(() => {});
  }, { capture: true, once: true });
  const sesListesi = fetch('ses/liste.json').then((c) => (c.ok ? c.json() : {})).catch(() => ({}));
  Promise.all(['icerik.json?v=2', 'halka.json?v=1'].map((f) => fetch(f).then((r) => { if (!r.ok) throw new Error(f); return r.json(); })))
    .then(async ([icerik, cizim]) => {
      C = icerik;
      H = C.haftalar[0];
      halkaCizim = cizim;
      SESLER = await sesListesi;
      S = oku();
      ana();
      hepsiniIndir();
    })
    .catch(() => goster(el('div', { class: 'bitti' }, el('h1', {}, 'Açılamadı'), el('p', { class: 'sessiz' }, 'İnternetini kontrol edip yeniden dene.'), dugme('Yeniden dene', () => location.reload()))));
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('/zincir/ingilizce/sw.js').catch(() => {});
})();
