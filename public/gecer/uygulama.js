/* Sigarayı Bırak: sigarayı bırakırken yanında. Kayıt cihazda durur, giriş yapılırsa Google hesabına da yazılır. */
(() => {
  'use strict';
  const { cogul, iki, kacinci, sayi } = Dock;
  const AD = Dock.ADLAR.gecer;
  const KEY = 'gecer/v1';
  /** Bir dalganın ekrandaki süresi. Çoğu istek birkaç dakikada diner (smokefree.gov) */
  const DALGA = Dock.DALGA;
  const KAYIT_SURESI = 60;
  const ekran = document.getElementById('ekran');
  let S;
  let logoCizim = '';

  // ---- sözler ----
  const TETIK = Kayit.TETIK;
  const DILIMLER = [iki('sabah 6 ile 9 arası', 'from 6 to 9 in the morning'), iki('sabah 9 ile 12 arası', 'from 9 to 12 in the morning'), iki('öğlen 12 ile 3 arası', 'from 12 to 3 in the afternoon'), iki('öğleden sonra 3 ile 6 arası', 'from 3 to 6 in the afternoon'), iki('akşam 6 ile 9 arası', 'from 6 to 9 in the evening'), iki('gece 9’dan sonra', 'after 9 at night')];
  /** bit: bu kadar gün geçince tamam sayılır (aralığın uzun ucu). Kaynaklar .claude/docs/proje/GECER.md içinde */
  const BEDEN = [
    [iki('20 dakika', '20 minutes'), iki('Nabız ve tansiyon düşmeye başlar.', 'Your heart rate and blood pressure start to drop.'), iki('DSÖ', 'WHO'), 1],
    [iki('12 saat ile birkaç gün', '12 hours to a few days'), iki('Kandaki karbonmonoksit normale döner.', 'The carbon monoxide in your blood drops to normal.'), iki('DSÖ, CDC', 'WHO, CDC'), 3],
    [iki('2 ile 12 hafta', '2 to 12 weeks'), iki('Dolaşım ve akciğer işlevi iyileşir.', 'Your circulation and lung function improve.'), iki('DSÖ', 'WHO'), 84],
    [iki('1 ile 12 ay', '1 to 12 months'), iki('Öksürük ve nefes darlığı azalır.', 'Coughing and shortness of breath decrease.'), iki('DSÖ, CDC', 'WHO, CDC'), 365],
    [iki('3 ile 6 yıl', '3 to 6 years'), iki('Kalp hastalığının ek riski yarıya iner. DSÖ’ye göre bu 1 yıl sürer.', 'The added risk of heart disease drops by half. WHO says this takes 1 year.'), 'CDC', 2192],
    [iki('10 ile 15 yıl', '10 to 15 years'), iki('Akciğer kanserinin ek riski yarıya iner.', 'The added risk of lung cancer drops by half.'), iki('DSÖ, CDC', 'WHO, CDC'), 5479],
    [iki('15 yıl', '15 years'), iki('Kalp hastalığı riski içmeyeninkine yaklaşır.', 'The risk of heart disease gets close to that of someone who doesn’t smoke.'), iki('DSÖ, CDC', 'WHO, CDC'), 5480],
  ];
  /** Ana ekrandaki kutular için tek satıra sığan adlar */
  const BEDEN_KISA = [iki('nabız', 'heart rate'), iki('temiz kan', 'clean blood'), iki('dolaşım', 'circulation'), iki('nefes', 'breathing'), iki('kalp', 'heart'), iki('akciğer', 'lungs'), iki('kalp', 'heart')];
  const DILIM_KISA = [iki('erken sabah', 'early mornings'), iki('sabah', 'mornings'), iki('öğlen', 'middays'), iki('ikindi', 'afternoons'), iki('akşam', 'evenings'), iki('gece', 'nights')];
  const KAYNAKLAR = [
    [iki('Dünya Sağlık Örgütü (DSÖ)', 'World Health Organization (WHO)'), 'https://www.who.int/news-room/q-a-detail/health-benefits-of-smoking-cessation'],
    [iki('CDC, ABD', 'CDC, USA'), 'https://www.cdc.gov/tobacco/about/benefits-of-quitting.html'],
  ];

  // ---- tarih ----
  const isoGun = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const bugun = () => isoGun(new Date());
  const utc = (g) => Date.parse(g + 'T00:00:00Z');
  const uzak = (g) => g.slice(0, 4) !== bugun().slice(0, 4) && Math.abs(Kayit.fark(bugun(), g)) >= 180;
  const tarih = (g) => `${Dock.gunYaz(utc(g))}${uzak(g) ? iki(` ${g.slice(0, 4)}`, `, ${g.slice(0, 4)}`) : ''}`;
  const tarihte = (g) => (uzak(g) ? iki(tarih(g), `on ${tarih(g)}`) : Dock.gundeYaz(utc(g)));
  const haftaSirasi = (g) => (new Date(utc(g)).getUTCDay() + 6) % 7;
  const haftaGunu = (g) => Dock.gunler()[haftaSirasi(g)];
  /** "4 Ocak Pazartesi" ya da "Monday, January 4" */
  const tamGun = (g) => iki(`${tarih(g)} ${haftaGunu(g)}`, `${haftaGunu(g)}, ${tarih(g)}`);
  const tl = (n) => `${sayi(Math.round(n))} TL`;

  // ---- kayıt ----
  const oku = () => {
    try {
      return Kayit.onar(JSON.parse(localStorage.getItem(KEY)));
    } catch (e) {
      return Kayit.bos();
    }
  };
  let yazamadi = false;
  let bekleyenEsitleme = 0;
  /** yalniz: hesaba gitmeyecek değişiklik (süren dalga gibi) */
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
  /** Her kaydın son değişme anı vardır, iki cihaz ona göre birleşir */
  const koy = (alan, k, v) => {
    S[alan][k] = { ...v, z: Date.now() };
    yaz();
  };
  const tek = (k) => S.tek[k] || {};
  const zincir = () => (tek('zincir').id ? tek('zincir') : null);
  const hedef = () => (tek('hedef').tl > 0 ? tek('hedef') : null);
  const gunYaz = (g, d) => {
    if (zincir()) S.bekleyen[g] = d === 1 ? 1 : 0;
    if (d !== 1 && g === bugun()) Dock.gunesSil();
    koy('gun', g, { d });
  };
  const nedenler = () => Object.entries(S.neden).filter(([, n]) => n.m && !n.sil).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const zorlar = () => Object.keys(TETIK).filter((t) => S.zor[t] && S.zor[t].sec);
  const planlar = () => Object.keys(TETIK).filter((t) => S.zor[t] && S.zor[t].plan).map((t) => [t, S.zor[t].plan]);
  const kimlik = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

  // ---- ses kaydı deposu (yalnızca bu cihaz) ----
  const depo = () =>
    new Promise((ok, no) => {
      const r = indexedDB.open('gecer', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('ses');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => no(r.error);
    });
  const depoda = async (kip, is) => {
    const db = await depo();
    return new Promise((ok, no) => {
      const t = db.transaction('ses', kip);
      const r = is(t.objectStore('ses'));
      t.oncomplete = () => { db.close(); ok(r.result); };
      t.onerror = t.onabort = () => { db.close(); no(t.error); };
    });
  };
  const sesSakla = (blob) => depoda('readwrite', (d) => d.put(blob, 'kendime'));
  const sesGetir = () => depoda('readonly', (d) => d.get('kendime')).catch(() => null);
  const sesSil = () => depoda('readwrite', (d) => d.delete('kendime')).catch(() => {});

  // ---- hoparlör ----
  const hoparlor = new Audio();
  let calanUrl = null;
  let calBitti = null;
  const sus = () => {
    hoparlor.pause();
    if (calanUrl) URL.revokeObjectURL(calanUrl);
    calanUrl = null;
    if (calBitti) calBitti();
    calBitti = null;
  };
  /** Kendi sesini çalar, bitince ya da susturulunca döner. Çalamazsa false */
  const kendimiCal = async () => {
    sus();
    const blob = await sesGetir();
    if (!blob) return false;
    calanUrl = URL.createObjectURL(blob);
    hoparlor.src = calanUrl;
    return new Promise((ok) => {
      calBitti = () => ok(true);
      hoparlor.onended = sus;
      hoparlor.onerror = () => { calBitti = null; ok(false); };
      hoparlor.play().catch(() => { calBitti = null; ok(false); });
    });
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
  const kaydet = async (dugme, { basladi, bitince, olmadi }) => {
    if (kayit) return kayit.kapat();
    sus();
    const k = (kayit = { iptal: false, kapat: () => { k.iptal = true; } });
    const vazgec = () => { if (kayit === k) kayit = null; };
    let akis;
    let rec;
    try {
      akis = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!k.iptal) rec = new MediaRecorder(akis);
    } catch (e) {
      vazgec();
      if (akis) akis.getTracks().forEach((t) => t.stop());
      if (!k.iptal) olmadi();
      return;
    }
    const birak = () => akis.getTracks().forEach((t) => t.stop());
    if (k.iptal) {
      vazgec();
      return birak();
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
    const sure = setTimeout(() => k.kapat(), KAYIT_SURESI * 1000);
    rec.ondataavailable = (e) => e.data.size && parca.push(e.data);
    rec.onstop = () => {
      clearTimeout(sure);
      cancelAnimationFrame(kare);
      if (ctx) ctx.close().catch(() => {});
      birak();
      vazgec();
      if (k.iptal) return;
      if (parca.length) bitince(new Blob(parca, { type: rec.mimeType || parca[0].type }));
      else olmadi();
    };
    k.kapat = () => rec.state !== 'inactive' && rec.stop();
    rec.start();
    basladi();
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
    geri: '<path d="M14.500 5.500L8 12l6.500 6.500"/>',
    ileri: '<path d="M9.500 5.500L16 12l-6.500 6.500"/>',
    kapat: '<path d="M6 6l12 12M18 6L6 18"/>',
    tik: '<path class="tik" pathLength="1" d="M5.500 12.500l4.200 4.200L18.500 7.500"/>',
    mik: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
    dur: '<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>',
    cal: '<path d="M8 5.500l10.500 6.500L8 18.500z" fill="currentColor"/>',
    arti: '<path d="M12 5.500v13M5.500 12h13"/>',
    eksi: '<path d="M5.500 12h13"/>',
  };
  /** Yalın işaretler. Anlam taşıyan simgeyi Dock.simge ve Dock.im çizer (ortak/simge.js) */
  const ikon = (k, z = 24) => `<svg class="ik" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON[k]}</svg>`;
  const dugme = (yazi, on, sinif = 'dugme', attrs = {}) => el('button', { class: sinif, type: 'button', on, ...attrs }, yazi);
  const ara171 = (sinif = 'dugme bos') => el('a', { class: sinif, href: 'tel:171', html: sinif.startsWith('kose') ? `${Dock.simge('tel', 28)}<span>${iki('171’i ara', 'Call 171')}</span>` : iki('171’i ara', 'Call 171') });

  // ---- ekranlar arası geçiş ----
  let icerde = false;
  let acikSayfa = null;
  let birakirken = null;
  /** yon: ileri, geri ya da null (aynı ekran yenilendi) */
  const goster = (yon, ...cocuk) => {
    if (birakirken) birakirken();
    birakirken = null;
    ekran.classList.remove('ileri', 'geri', 'renkli');
    ekran.replaceChildren(...cocuk.flat(2).filter(Boolean));
    // Alttaki çubuk ana ekranda, kayıt beklenirken ve bakılan iç ekranlarda (docklu) durur. Bir işin ortasında başka uygulamaya geçilmez
    const evde = !!ekran.querySelector('[data-ev]');
    ekran.classList.toggle('isikli', evde);
    const icte = !!ekran.querySelector('[data-dock]');
    const dockta = evde || icte || (!!ekran.querySelector('[data-bekle]') && Dock.dockVar());
    Dock.dockKoy(dockta ? { aktif: 'bugun', uygulama: 'gecer' } : null);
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
  const logo = () => el('span', { class: 'logo', html: logoCizim, 'aria-hidden': 'true' });
  /** hafta: ana ekranda logonun yerinde haftanın küçük halkası durur */
  const marka = (hafta) => el('h1', { class: 'marka' }, hafta || logo(), AD);
  /** Haftanın küçük halkası, ana ekranda uygulamanın adının yanında */
  const kHalka = (parca, sirada, etiket) => el('span', { class: 'kHalka', role: 'img', 'aria-label': etiket, html: Dock.halkaSvg(parca, { sirada, sade: true }) });
  /** İç ekranın başlığı docklu olursa altında dock durur */
  const docklu = (n) => ([n].flat()[0].setAttribute('data-dock', '1'), n);
  const ust = (yazi, sag, geri = eve) => el('div', { class: 'ust' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': iki('Geri', 'Back'), on: geri, html: ikon('geri', 26) }), el('h1', {}, yazi), sag && el('span', {}, sag));
  const serit = (baslik, yazi, on, sinif = 'serit', ad = null) => el('button', { type: 'button', class: sinif, on }, ad && Dock.im(ad), el('span', {}, el('b', {}, baslik), el('span', {}, yazi)), el('span', { html: ikon('ileri', 22) }));
  const kare = (baslik, yazi, on, ad) => el('button', { type: 'button', class: 'kare', on }, el('span', { html: Dock.simge(ad, 32) }), el('b', {}, baslik), el('span', {}, yazi));
  /** Haftanın halkası, çizimi ortak/halka.js. parca: 1 yapıldı. sirada: sıradaki parça, kor durur */
  const halka = (parca, sayi, alt, { sirada = -1, yeni = -1, sinif = '', etiket = '' } = {}) =>
    el('div', { class: `halka ${sinif}${parca.every((d) => d === 1) ? ' tam' : ''}`, role: 'img', 'aria-label': etiket || `${sayi} ${alt}` }, el('div', { html: Dock.halkaSvg(parca, { sirada, yeni }) }), el('div', { class: 'sayi', 'aria-hidden': 'true' }, el('b', {}, sayi), el('span', {}, alt)));
  /** Tek seçimli ya da çok seçimli etiketler */
  const cipler = (secili, degisti, cok = false) => {
    const kutu = el('div', { class: 'cipler', role: cok ? 'group' : 'radiogroup', 'aria-label': iki('Ne çektirdi', 'What triggered it') });
    const ozellik = cok ? 'aria-pressed' : 'aria-checked';
    for (const [k, [ad]] of Object.entries(TETIK)) {
      const c = dugme(ad, () => {
        const v = c.getAttribute(ozellik) !== 'true';
        if (!cok) [...kutu.children].forEach((x) => x.setAttribute(ozellik, 'false'));
        c.setAttribute(ozellik, String(v));
        degisti(k, v);
      }, 'cip', { ...(cok ? {} : { role: 'radio' }), [ozellik]: String(cok ? secili.includes(k) : secili === k) });
      kutu.append(c);
    }
    return kutu;
  };
  const sayac = (soru, birim, deger, { adim = 1, az = 1, cok = 99 }, degisti) => {
    const id = `s-${birim}-${soru.length}`;
    let v = deger;
    const kutu = el('input', { id, type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: '4', value: String(v), 'aria-describedby': `${id}-b` });
    const eksi = el('button', { type: 'button', 'aria-label': iki(`${soru} azalt`, `Decrease: ${soru}`), html: ikon('eksi') });
    const arti = el('button', { type: 'button', 'aria-label': iki(`${soru} artır`, `Increase: ${soru}`), html: ikon('arti') });
    const koyv = (x, elle) => {
      v = Math.max(az, Math.min(cok, x));
      if (!elle) kutu.value = String(v);
      kutu.style.width = `${Math.max(1, kutu.value.length) + 0.4}ch`;
      eksi.disabled = v <= az;
      arti.disabled = v >= cok;
      degisti(v);
    };
    eksi.addEventListener('click', () => koyv(v % adim ? v - (v % adim) : v - adim));
    arti.addEventListener('click', () => koyv(v % adim ? v + adim - (v % adim) : v + adim));
    kutu.addEventListener('focus', () => kutu.select());
    kutu.addEventListener('input', () => { kutu.value = kutu.value.replace(/\D/g, ''); koyv(Number(kutu.value) || az, true); });
    kutu.addEventListener('blur', () => koyv(v));
    kutu.addEventListener('keydown', (e) => e.key === 'Enter' && kutu.blur());
    koyv(v);
    return el('div', { class: 'say' }, el('label', { for: id }, soru), el('div', {}, eksi, el('div', {}, kutu, el('span', { id: `${id}-b` }, birim)), arti));
  };
  const metinAlani = (deger, ipucu, attrs = {}) => {
    const a = el('textarea', { class: 'alan', rows: '2', maxlength: '160', placeholder: ipucu, ...attrs });
    a.value = deger || '';
    return a;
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
    unavailable: iki('İnternet yok. Kaydın bu cihazda duruyor, bağlanınca gönderilir.', 'No internet. Your data stays on this device and is sent once you’re online.'),
  };
  const neden = (e) => {
    const kod = (e && e.code) || '';
    if (kod === 'auth/popup-closed-by-user' || kod === 'auth/cancelled-popup-request') return '';
    if (!navigator.onLine) return NEDEN.unavailable;
    return NEDEN[kod.replace('firestore/', '')] || iki(`Google’a bağlanılamadı. Kaydın bu cihazda duruyor.${kod ? ` (${kod})` : ''}`, `Couldn’t connect to Google. Your data stays on this device.${kod ? ` (${kod})` : ''}`);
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
  const kaynak = () => (S.uid ? (hesap && S.uid === hesap.uid && window.GecerBulut) || null : hesap ? null : Dock.yerel('gecer'));
  /** Zincire işlensin mi, daha seçilmedi */
  const bagSor = () => !S.tek.zincir && !!S.tek.birak && !!kaynak();
  /** Hesaptaki kayıtla buradakini birleştirir, farkı ve bekleyen işaretleri gönderir */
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
      const birak = S.tek.birak && S.tek.birak.g;
      const karar = Dock.bagKarari({ uygulama: 'gecer', zincirler, ozet: uzak.ozet, z: tek('zincir').z, secildi: !!S.tek.zincir });
      if (karar) {
        const ayni = zincir() && karar.zincir && zincir().id === karar.zincir.id;
        S.tek.zincir = { ...(karar.zincir ? { id: karar.zincir.id, ad: karar.zincir.name } : { id: '', ad: '' }), z: karar.z };
        if (!ayni) {
          S.bekleyen = karar.zincir ? Object.fromEntries(Kayit.temiz(S).map((g) => [g, 1])) : {};
          S.bilinen = null;
        }
      }
      const z = zincir() && zincirler.find((c) => c.id === zincir().id);
      if (z && birak) {
        // Bırakma günü değiştiyse, henüz işaret yokken zincirin başlangıcı da değişir
        if (z.start !== birak && Dock.kendiZinciri('gecer', z)) {
          await B.baslat(uid, z.id, birak);
          z.start = birak;
        }
        const al = B.gelenler({ zincir: z, bilinen: S.bilinen, bekleyen: S.bekleyen, kendi: (g) => Kayit.gunDurumu(S, g), bas: birak > z.start ? birak : z.start, bugun: bugun() });
        for (const g of Object.keys(al)) S.gun[g] = { d: al[g], z: Date.now() };
      }
      const son = Kayit.agac(S);
      const degisti = !Kayit.ayni(once, son);
      yaz(true);
      if (!Kayit.ayni(son, uzak.kayit)) await B.yaz(uid, son);
      if (z) {
        const gunler = Object.entries(S.bekleyen);
        const gidecek = Object.fromEntries(gunler.filter(([g, v]) => g >= z.start && (!v || B.istenir(z, g))));
        if (Object.keys(gidecek).length) await B.isaretle(uid, z.id, gidecek, z.ortak, B.donusFarki(z, gidecek));
        for (const [g, v] of gunler) if (S.bekleyen[g] === v) delete S.bekleyen[g];
        S.bilinen = B.sonrasi(z, gidecek);
        yaz(true);
      }
      const yazilar = () => ({ haftalar: Kayit.haftalar(S), aylar: Kayit.aylar(S) });
      const ozet = { zincir: z ? z.id : '', ...Dock.dilIle('tr', yazilar), en: Dock.dilIle('en', yazilar), z: tek('zincir').z || 0 };
      if (!Dock.ozetGuncel(ozet, uzak.ozet, Kayit.ayni)) await B.ozetYaz(uid, ozet);
      hesapHata = '';
      if ((degisti || (bagSor() && !ekran.querySelector('[data-bag]'))) && evdeMi()) ana(null);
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
    const B = window.GecerBulut;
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
      // Başka bir hesabın kaydı bu hesaba karışmaz. Girişsiz tutulan kayıt ise hesaba taşınır.
      if (S.uid) {
        S = Kayit.bos();
        sesSil();
      }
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
      window.GecerBulut = window.BulutKur('gecer', 'gecer');
      window.GecerBulut.dinle(hesabaBaglan);
      window.GecerBulut.donus.then((d) => d && donusBitti(), donusBitti);
    }, { once: true });
    const s = el('script', { src: '../ortak/bulut.js?v=9', async: true });
    s.onerror = () => {
      s.remove();
      if (donuyor) donusBitti({ code: 'unavailable' });
    };
    document.head.append(s);
  };
  window.addEventListener('online', () => S && esitle());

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

  // ---- kurulum ----
  const pazartesi = (g, enAz) => {
    let x = Kayit.ekle(g, enAz);
    while (haftaSirasi(x)) x = Kayit.ekle(x, 1);
    return x;
  };
  /** Bırakma günü seçici: hazır günler, takvim ve "zaten bıraktım" */
  const gunSecici = (secili, degisti) => {
    const b = bugun();
    const p1 = pazartesi(b, 4);
    const p2 = Kayit.ekle(p1, 7);
    const kutu = el('div', { class: 'yigin', role: 'radiogroup', 'aria-label': iki('Bırakma günü', 'Quit day'), style: 'margin-top:20px' });
    const kalan = (g) => { const n = Kayit.fark(b, g); return n <= 0 ? '' : iki(`${n} gün var`, `in ${cogul(n, 'day')}`); };
    const takvim = Dock.takvim(iki('Tarih seç', 'Pick a date'), b);
    const satirlar = [];
    const sec = (d, g, kip) => {
      satirlar.forEach((x) => { x.classList.toggle('sec', x === d); x.setAttribute('aria-checked', String(x === d)); });
      if (kip) {
        takvim.min = kip === 'ileri' ? b : Kayit.ekle(b, -730);
        takvim.max = kip === 'ileri' ? Kayit.ekle(b, 90) : b;
        if (!takvim.value || takvim.value < takvim.min || takvim.value > takvim.max) takvim.value = kip === 'ileri' ? p1 : b;
        d.after(takvim);
        degisti(takvim.value, kip === 'geri');
        takvim.onchange = () => { if (takvim.value >= takvim.min && takvim.value <= takvim.max) degisti(takvim.value, kip === 'geri'); else degisti(null, false); };
      } else {
        takvim.remove();
        degisti(g, false);
      }
    };
    const satir = (yazi, yan, g, kip) => {
      const d = el('button', { type: 'button', class: 'sira', role: 'radio', 'aria-checked': 'false', on: () => sec(d, g, kip) }, el('span', {}, yazi), yan && el('span', { class: 'sola' }, yan));
      satirlar.push(d);
      kutu.append(d);
      return d;
    };
    const hazir = [satir(tamGun(p1), kalan(p1), p1), satir(tamGun(p2), kalan(p2), p2), satir(iki('Bugün', 'Today'), '', b)];
    const baska = satir(iki('Başka bir gün', 'Another day'), '', null, 'ileri');
    satir(iki('Zaten bıraktım', 'I’ve already quit'), '', null, 'geri');
    const i = [p1, p2, b].indexOf(secili);
    if (secili && i < 0 && secili > b) { takvim.value = secili; sec(baska, null, 'ileri'); } else sec(hazir[Math.max(0, i)], [p1, p2, b][Math.max(0, i)]);
    return kutu;
  };
  /** Zaten bırakmış olanın önceki günleri içilmemiş sayılır */
  const birakGunuYaz = (g, zaten) => {
    if (zaten) for (let x = g; x < bugun(); x = Kayit.ekle(x, 1)) if (Kayit.gunDurumu(S, x) === null) S.gun[x] = { d: 1, z: Date.now() };
    koy('tek', 'birak', { g });
  };
  function kurulum(adim = 1, k = { g: null, zaten: false, adet: 20, tl: 130, paket: 20 }, yon = 'ileri') {
    const geri = () => (adim > 1 ? kurulum(adim - 1, k, 'geri') : location.assign('../'));
    const bas = (t) => ust(t, `${adim} / 3`, geri);
    if (adim === 1) {
      const ileri = dugme(iki('Devam', 'Continue'), () => kurulum(2, k));
      const secici = gunSecici(k.g, (g, zaten) => { k.g = g; k.zaten = zaten; ileri.disabled = !g; });
      goster(yon, bas(iki('Bırakma günün', 'Your quit day')), el('div', { class: 'orta' }, el('h2', { class: 'buyukBaslik' }, iki('Hangi gün bırakıyorsun?', 'Which day are you quitting?')), el('p', { class: 'sola', style: 'margin-top:6px' }, iki('Birkaç gün hazırlık iyi gelir: nedenlerini yazar, zor anların için plan yaparsın.', 'A few days to prepare helps: you write your reasons and plan for your hard moments.')), secici), el('div', { class: 'alt' }, ileri, el('a', { class: 'gizlilik', href: '../gizlilik/' }, iki('Gizlilik', 'Privacy'))));
    } else if (adim === 2) {
      goster(yon, bas(iki('Sigara ve harcama', 'Smoking costs')), el('div', { class: 'orta', style: 'padding-top:6px' },
        sayac(k.zaten ? iki('Günde kaç tane içiyordun?', 'How many did you smoke a day?') : iki('Günde kaç tane içiyorsun?', 'How many do you smoke a day?'), iki('adet', 'cigarettes'), k.adet, { cok: 100 }, (v) => { k.adet = v; }),
        sayac(k.zaten ? iki('Bir paketi kaça alıyordun?', 'How much was a pack?') : iki('Bir paketi kaça alıyorsun?', 'How much is a pack?'), 'TL', k.tl, { adim: 5, az: 1, cok: 9999 }, (v) => { k.tl = v; }),
        sayac(iki('Pakette kaç tane var?', 'How many are in a pack?'), iki('tane', 'cigarettes'), k.paket, { cok: 50 }, (v) => { k.paket = v; }),
        el('p', { class: 'sola', style: 'margin-top:20px' }, iki('Fiyat değişince güncellersin. Eski günlerin hesabı aynı kalır.', 'You can update the price when it changes. Earlier days keep their own price.'))),
        el('div', { class: 'alt' }, dugme(iki('Devam', 'Continue'), () => kurulum(3, k))));
    } else {
      goster(yon, bas(iki('Son soru', 'Last question')), el('div', { class: 'orta' }, el('h2', { class: 'buyukBaslik' }, iki('Düzenli ilaç kullanıyor musun?', 'Do you take any regular medication?')), ilacSorusu(k.zaten), el('p', { class: 'sola', style: 'margin-top:16px' }, iki('Cevabın kaydedilmez, hiçbir yere gönderilmez.', 'Your answer isn’t saved or sent anywhere.'))),
        el('div', { class: 'alt' }, dugme(iki('Başla', 'Start'), () => {
          S.sigara[k.zaten ? k.g : bugun()] = { tl: k.tl, adet: k.adet, paket: k.paket, z: Date.now() };
          birakGunuYaz(k.g, k.zaten);
          ana('ileri');
        }), el('p', { class: 'sessiz' }, iki('Bu uygulama hekim yerine geçmez.', 'This app doesn’t replace a doctor.'))));
    }
  }
  const ilacSorusu = (birakti) => {
    const cevap = el('div', { role: 'status' });
    const sec = (v) => {
      evet.setAttribute('aria-pressed', String(v));
      hayir.setAttribute('aria-pressed', String(!v));
      cevap.replaceChildren(v
        ? el('div', { class: 'uyari' }, el('b', {}, birakti ? iki('Bıraktığını hekimine söyle.', 'Tell your doctor that you’ve quit.') : iki('Bırakmadan önce hekimine söyle.', 'Tell your doctor before you quit.')), iki('Sigara bırakılınca bazı ilaçların dozu değişebilir. Örneğin teofilin, varfarin, klozapin ve olanzapin. İlacını kendin kesme, dozunu kendin değiştirme.', 'The dose of some medicines may need to change when you quit smoking. Examples are theophylline, warfarin, clozapine and olanzapine. Don’t stop your medicine or change the dose yourself.'))
        : el('div', { class: 'uyari' }, iki('Hamileysen, kalp hastalığın ya da ruh sağlığınla ilgili bir tedavin varsa yine hekiminle konuş.', 'If you’re pregnant, have heart disease or are being treated for your mental health, talk to your doctor too.')));
    };
    const evet = dugme(iki('Evet', 'Yes'), () => sec(true), 'dugme', { 'aria-pressed': 'false' });
    const hayir = dugme(iki('Hayır', 'No'), () => sec(false), 'dugme', { 'aria-pressed': 'false' });
    return el('div', {}, el('div', { class: 'iki', style: 'margin-top:16px' }, evet, hayir), cevap);
  };

  // ---- ana ekran ----
  /** Docktaki kendi halkası */
  const HAZIRLIK = [
    [iki('Bırakma nedenlerini yaz', 'Write your reasons for quitting'), () => nedenler().length > 0, () => nedenlerim()],
    [iki('Zor anlarını seç, plan yap', 'Pick your hard moments, make a plan'), () => zorlar().length > 0, () => zorSec()],
    [iki('Kendine bir ses bırak', 'Record a message for yourself'), () => S.ses, () => sesim()],
    [iki('Destek al: 171 ve poliklinik', 'Get support: 171 and a clinic'), () => !!tek('destek').d, () => destek()],
    [iki('Evdeki sigarayı ve çakmağı at', 'Throw out cigarettes and lighters'), () => !!tek('at').d, () => { koy('tek', 'at', { d: tek('at').d ? 0 : 1 }); ana(null); }],
  ];
  const hazirlikListesi = () =>
    el('ul', { class: 'bugun' }, HAZIRLIK.map(([t, bitti, on]) => {
      const b = bitti();
      return el('li', { class: b ? 'oldu' : '' }, el('button', { type: 'button', on }, el('span', { class: b ? 'kutucuk dolu' : 'kutucuk', html: b ? ikon('tik', 20) : '' }), el('span', {}, t), b && el('span', { class: 'gizliYazi' }, iki(', bitti', ', done'))));
    }));
  const kumbaraYazi = () => {
    const h = hedef();
    const b = Kayit.biriken(S);
    if (Kayit.kacinci(S, bugun()) < 0 && b <= 0) return iki(`Bırakınca günde ${tl(Kayit.gunluk(S, bugun()))}`, `${tl(Kayit.gunluk(S, bugun()))} a day once you quit`);
    return h && b >= h.tl ? iki(`${h.ad}: hedefin hazır`, `${h.ad}: your goal is ready`) : iki(`${tl(b)} birikti`, `${tl(b)} saved`);
  };
  const haritaYazi = () => {
    const h = Kayit.harita(S, bugun());
    return h.toplam >= 5 ? iki(`En çok ${DILIM_KISA[h.en]}`, `Mostly ${DILIM_KISA[h.en]}`) : h.toplam ? iki(`7 günde ${h.toplam} kez`, `${cogul(h.toplam, 'time')} in 7 days`) : iki('Son 7 gün sakin', 'Last 7 days were calm');
  };
  const gecenGun = () => Math.max(0, Kayit.fark(Kayit.sonSigara(S, bugun()), bugun()));
  const bedenSirada = () => BEDEN.findIndex((x) => gecenGun() < x[3]);
  const bagSatiri = () => {
    const s = serit(iki('Zincirine de işlensin mi?', 'Mark your chain too?'), iki('Zincirini sen seçersin', 'You choose the chain'), () => zincirSec(() => ana(null)), 'serit', 'zincir');
    s.dataset.bag = '1';
    return s;
  };
  /** Ana ekranın başı: kaçıncı gün olduğu. Uzun sayı küçülür, tek satırda kalır */
  const gunSayi = (sayi, alt, etiket) => el('div', { class: 'gunSayi', role: 'img', 'aria-label': etiket }, el('b', { style: `--k:${Math.min(1, 2.7 / (sayi.length * 0.62 + 0.3)).toFixed(2)}` }, sayi), el('span', {}, alt));
  /** Son yedi günde gelip geçen istekler tek çizgide: her gün bir tepe, boyu o gün direndiğin an kadar. Ucundaki ışık bugündür */
  const direnc = () => {
    const h = Kayit.istekGunleri(S);
    const l = Array.from({ length: 7 }, (_, i) => h[Kayit.ekle(bugun(), i - 6)] || 0);
    const cok = Math.max(...l);
    const t = Math.min(20, 104 / Math.max(1, cok));
    const y = (x) => 150 - l.reduce((s, n, i) => s + n * t * Math.exp(-(((x - 33 - i * 46) / 15) ** 2)), 0);
    const yol = (a, b) => { let d = ''; for (let x = a; x <= b; x += 3) d += `${d ? 'L' : 'M'}${x} ${y(x).toFixed(1)}`; return d; };
    const ust = cok ? 26 : 116;
    const kutu = `viewBox="0 ${ust} 390 ${176 - ust}" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"`;
    return [
      el('div', { class: 'direnc', role: 'img', 'aria-label': cok ? iki(`Son yedi günde direndiğin anlar: ${l.join(', ')}`, `Moments you resisted over the last seven days: ${l.join(', ')}`) : iki('Son yedi günde kayıtlı istek yok', 'No cravings recorded in the last seven days'), html: `<svg class="isik" ${kutu}><path d="${yol(-12, 309)}" stroke="var(--sea)" stroke-width="7"/></svg><svg ${kutu}><path d="${yol(309, 402)}" stroke="var(--g-template)" stroke-width="6"/><path d="${yol(-12, 309)}" stroke="var(--sea)" stroke-width="6"/><circle cx="309" cy="${y(309).toFixed(1)}" r="11" fill="var(--g-acik)" stroke="none"/></svg>` }),
      el('p', { class: 'sola' }, cok ? iki('Son yedi gün, direndiğin anlar', 'Last seven days, the moments you resisted') : iki('Canın çekip direndiğinde burada bir dalga yükselir.', 'When you resist a craving, a wave rises here.')),
    ];
  };
  const haftaHalka = (b) => { const p = Kayit.halka(S, b); const d = p.filter((x) => x === 1).length; return kHalka(p, Kayit.siradaki(S, b), iki(`Bu hafta ${d} gün direndin`, `${cogul(d, 'day')} resisted this week`)); };
  function ana(yon = 'geri') {
    sus();
    kaydiBirak();
    if (acikSayfa) acikSayfa();
    if (!S.girdi) return ilkAcilis(yon);
    if (!S.tek.birak || !Object.keys(S.sigara).length) return kurulum(1, undefined, yon || 'ileri');
    const b = bugun();
    const n = Kayit.kacinci(S, b);
    const bas = el('div', { class: 'bas', 'data-ev': b }, marka(haftaHalka(b)), el('span', { class: 'basSag' }, el('button', { type: 'button', class: 'basKonu', 'aria-label': iki(`Kumbara: ${kumbaraYazi()}`, `Savings: ${kumbaraYazi()}`), on: () => kumbara() }, tl(Math.max(0, Kayit.biriken(S)))), el('button', { type: 'button', class: 'yuvarlak', 'aria-label': iki('Ayarlar', 'Settings'), on: ayarlar, html: Dock.simge('ayar', 28) })));
    const kapali = S.uid && oturumBelli && !hesap && serit(iki('Oturumun kapandı', 'You’ve been signed out'), iki('Kaydın yalnızca bu cihazda', 'Kept only on this device'), ayarlar, 'serit renk', 'kilit');
    const uyari = yazamadi && el('p', { class: 'uyari' }, iki('Bu tarayıcı kayıt tutmaya izin vermiyor. Gizli sekmedeysen normal sekmede aç.', 'This browser doesn’t allow saving data. If you’re in a private tab, open it in a normal one.'));
    if (n < 0) {
      const kalanIs = HAZIRLIK.filter(([, bitti]) => !bitti());
      return goster(yon, bas,
        gunSayi(String(-n), iki('gün kaldı', n === -1 ? 'day left' : 'days left'), iki(`Bırakma gününe ${-n} gün kaldı`, `${cogul(-n, 'day')} left until your quit day`)),
        el('div', { class: 'basBilgi' }, el('b', {}, iki('Hazırlık', 'Preparation')), el('span', {}, iki(`Bırakma günü ${tarih(S.tek.birak.g)}`, `Quit day: ${tarih(S.tek.birak.g)}`))),
        hazirlikListesi(),
        kalanIs.length ? dugme(kalanIs[0][0], kalanIs[0][2]) : el('p', { class: 'ortali' }, el('b', {}, iki('Hazırsın.', 'You’re ready.'))),
        uyari,
        kapali,
        serit(iki('Dalgayı dene', 'Try the wave'), iki('Bırakmadan önce bir kez gör', 'See it once before you quit'), () => dalgaAc(true), 'serit', 'dalga'));
    }
    const d = Kayit.gunDurumu(S, b);
    const eksik = Kayit.unutulan(S, b);
    const bos = Kayit.bosGunler(S, b);
    const gunSatiri = d === null
      ? dugme(iki('Direndim', 'I resisted'), () => (Dock.geceMi() && eksik && Kayit.fark(eksik, b) === 1 ? geceSor(b) : icmedim(b)), 'dugme bos')
      : el('button', { type: 'button', class: 'durum', on: () => gunSayfasi(b) }, el('span', { class: d ? 'kutucuk dolu' : 'kutucuk acik', html: d ? ikon('tik', 20) : '' }), el('div', {}, el('b', {}, d ? iki('Bugün direndin', 'You resisted today') : iki('Bugün içtin', 'You smoked today')), el('span', {}, d ? iki('Yarın yine buradayız', 'We’ll be here again tomorrow') : iki('Yarın yeni bir parça', 'Tomorrow is a new piece'))), el('span', {}, iki('Değiştir', 'Change')));
    const sira = bedenSirada();
    goster(yon, bas,
      gunSayi(iki(`${n}.`, kacinci(n)), iki('gün', 'day'), iki(`Bırakalı ${n}. gün`, `Day ${n} since you quit`)),
      direnc(),
      el('div', { class: 'yigin', style: 'margin-top:20px' }, dugme(iki('Canım çekti', 'I have a craving'), () => dalgaAc(false), 'dugme cekti'), gunSatiri),
      uyari,
      kapali,
      Kayit.geriDondu(S, b) && serit(iki('Yeni bir gün seçelim mi?', 'Shall we pick a new day?'), iki('Yeniden başlamak normal', 'Starting again is normal'), () => gunDegistir(), 'serit renk', 'takvim'),
      bos.length > 2 ? serit(iki(`${bos.length} gün işaretlenmedi`, `${bos.length} days aren’t marked`), iki('Hepsini tek seferde işaretle', 'Mark them all at once'), () => topluIsaret(bos), 'serit renk', 'takvim') : eksik && serit(iki(`${Kayit.fark(eksik, b) === 1 ? 'Dün' : haftaGunu(eksik)} işaretlenmedi`, `${Kayit.fark(eksik, b) === 1 ? 'Yesterday' : haftaGunu(eksik)} isn’t marked`), iki('Direndin mi, içtin mi?', 'Did you resist or smoke?'), () => gunSayfasi(eksik), 'serit renk', 'takvim'),
      // Harita beş kayıttan önce bir şey söyleyemez, o zamana kadar yer kaplamaz
      Object.keys(S.istek).length >= 5
        ? el('div', { class: 'kareler' }, kare(iki('Bedenim', 'My body'), sira < 0 ? iki('Hepsi geçti', 'All done') : iki(`Sırada ${BEDEN_KISA[sira]}`, `Next: ${BEDEN_KISA[sira]}`), bedenim, 'nabiz'), kare(iki('Zor anların', 'Hard moments'), haritaYazi(), zorAnlar, 'dalga'))
        : serit(iki('Bedenim', 'My body'), sira < 0 ? iki('Hepsi geçti', 'All done') : iki(`Sırada ${BEDEN_KISA[sira]}`, `Next: ${BEDEN_KISA[sira]}`), bedenim, 'serit', 'nabiz'),
      bagSor() && bagSatiri(),
      d !== 0 && el('div', { style: 'text-align:center;margin-top:auto;padding-top:12px' }, dugme(iki('Sigara içtim', 'I smoked'), () => ictim(b), 'yazi')));
  }

  // ---- günün işareti ----
  /** Halka kapanınca arada bir kendi eski sözü (ortak/soz.js). Yoksa null */
  const eskiSoz = (g) => {
    const s = zincir() && Dock.eskiSoz({ zincir: zincir().id, hafta: Kayit.pazartesi(g), liste: Dock.sozListesi(zincirler || [], yanlar, zincir().id, cumleler) });
    return s && el('div', { class: 'eskiSoz' }, el('span', {}, Dock.sozYeri(s)), el('b', {}, `“${s.m}”`));
  };
  function icmedim(g) {
    const ilk = Kayit.gunDurumu(S, g) !== 1;
    gunYaz(g, 1);
    if (g !== bugun()) return ana(null);
    const toplam = Kayit.temiz(S).length;
    const parca = Kayit.halka(S, g);
    const z = zincir();
    const yazi = el('span', {}, iki('İşaretleniyor', 'Marking'));
    const gunes = z && Dock.gunesKoy(z.id, g);
    const bagla = z
      ? el('div', { class: 'gunebakan', role: 'status' }, gunes ? el('i', { html: gunes.svg }) : el('img', { src: '../icon-192.png?v=4', alt: '' }), el('span', {}, el('b', {}, iki('Direndim', 'I resisted')), yazi, gunes && el('span', { class: 'kalan' }, gunes.yazi)))
      : bagSor() && dugme(iki('Zincirine de işlensin', 'Mark my chain too'), () => zincirSec(() => ana(null)), 'yazi', { style: 'margin-top:16px' });
    iceri(el('div', { class: 'bitti' },
      halka(parca, String(toplam), iki('gün direndin', toplam === 1 ? 'day resisted' : 'days resisted'), { sirada: Kayit.siradaki(S, g), yeni: ilk ? Kayit.fark(Kayit.haftaBasi(S, g), g) : -1, sinif: 'genis' }),
      el('h1', {}, parca.every((d) => d === 1) ? iki('Halkan kapandı', 'Your ring is closed') : toplam > 1 ? iki('Bugün de direndin', 'You resisted today too') : iki('Bugün direndin', 'You resisted today')),
      (ilk && parca.every((d) => d === 1) && eskiSoz(g)) || el('p', { style: 'font-size:calc(18px * var(--g-y1, 1));margin-top:8px' }, iki(`Kumbarana ${tl(Kayit.gunluk(S, g))} girdi.`, `${tl(Kayit.gunluk(S, g))} went into your savings.`)),
      bagla),
      el('div', { class: 'alt' }, dugme(iki('Tamam', 'OK'), eve)));
    ekran.classList.add('renkli');
    if (z) {
      clearTimeout(bekleyenEsitleme);
      Promise.resolve(esitliyor).then(() => esitle()).then((oldu) => { yazi.textContent = oldu && !(g in S.bekleyen) ? iki('Günebakan’da işaretlendi', 'Marked in Günebakan') : iki('İnternet gelince Günebakan’da işaretlenecek', 'Will be marked in Günebakan once you’re online'); });
    }
  }
  /** Gece yarısı geçti ve dün boş: "bugün" dünü de anlatabilir */
  function geceSor(b) {
    const dun = Kayit.ekle(b, -1);
    const kapat = sayfa(iki('Hangi gün için?', 'Which day?'), el('h2', {}, iki('Hangi gün için?', 'Which day?')), el('p', {}, iki('Gece yarısı geçti, direndiğin gün hangisi?', 'It’s past midnight. Which day did you resist?')), el('div', { class: 'yigin' },
      dugme(iki(`Dün, ${tamGun(dun)}`, `Yesterday, ${tamGun(dun)}`), () => { kapat(); icmedim(dun); }),
      dugme(iki(`Bugün, ${tamGun(b)}`, `Today, ${tamGun(b)}`), () => { kapat(); icmedim(b); }, 'dugme bos')));
  }
  /** Bugünü ya da unutulan günü düzeltme */
  function gunSayfasi(g) {
    const ad = g === bugun() ? iki('Bugün', 'Today') : Kayit.fark(g, bugun()) === 1 ? iki('Dün', 'Yesterday') : tamGun(g);
    const d = Kayit.gunDurumu(S, g);
    const kapat = sayfa(ad, el('h2', {}, iki(`${ad} içtin mi?`, `Did you smoke ${g === bugun() ? 'today' : Kayit.fark(g, bugun()) === 1 ? 'yesterday' : `on ${ad}`}?`)), el('div', { class: 'yigin' },
      d !== 1 && dugme(iki('Direndim', 'I resisted'), () => { kapat(); icmedim(g); }),
      d !== 0 && dugme(iki('İçtim', 'I smoked'), () => { kapat(); ictim(g); }, 'dugme bos'),
      d !== null && dugme(iki('İşareti kaldır', 'Remove the mark'), () => { gunYaz(g, null); kapat(); ana(null); }, 'dugme bos')));
  }
  /** Uygulama birkaç gün açılmadıysa: içilen günlere dokunulur, kalanlar içilmemiş sayılır */
  function topluIsaret(gunler) {
    const icti = new Set();
    const kaydet = dugme(iki('Hepsinde direndim', 'I resisted on all of them'), () => {
      gunler.forEach((g) => gunYaz(g, icti.has(g) ? 0 : 1));
      kapat();
      ana(null);
    });
    const liste = el('div', { class: 'gunler', role: 'group', 'aria-label': iki('İçtiğin günler', 'Days you smoked') }, gunler.map((g) => {
      const d = el('button', { type: 'button', class: 'cip', 'aria-pressed': 'false', on: () => {
        if (icti.has(g)) icti.delete(g);
        else icti.add(g);
        d.setAttribute('aria-pressed', String(icti.has(g)));
        kaydet.textContent = icti.size ? (icti.size === gunler.length ? iki('Hepsinde içtim', 'I smoked on all of them') : iki(`${icti.size} gün içtim, kaydet`, `I smoked on ${cogul(icti.size, 'day')}, save`)) : iki('Hepsinde direndim', 'I resisted on all of them');
      } }, iki(`${tarih(g)} ${Dock.kisaGunler()[haftaSirasi(g)]}`, `${Dock.kisaGunler()[haftaSirasi(g)]}, ${tarih(g)}`));
      return d;
    }));
    const kapat = sayfa(iki('İşaretlenmeyen günler', 'Unmarked days'), el('h2', {}, iki('Bu günlerde içtin mi?', 'Did you smoke on these days?')), el('p', {}, iki('İçtiğin günlere dokun. Dokunmadıkların içmediğin gün olarak işaretlenir.', 'Tap the days you smoked. The ones you don’t tap are marked as smoke-free.')), liste, kaydet);
  }
  function ictim(g) {
    let t = null;
    const etiket = el('label', { class: 'etiket', for: 'plan' }, iki('Bir dahaki sefere ne yaparsın?', 'What will you do next time?'));
    const plan = metinAlani('', iki('Örneğin: önce dışarı çıkıp yürürüm', 'For example: go outside and walk first'), { id: 'plan' });
    const dunku = g !== bugun();
    const devam = dugme(iki('Kaldığım yerden devam', 'Carry on from where I was'), () => {
      const saat = new Date().getHours();
      // Geçmiş günün saati bilinmez, haritaya yazılmaz
      if (!dunku) S.istek[kimlik()] = { g, s: saat, n: t, sn: 0, son: 'icti', z: Date.now() };
      if (t && plan.value.trim()) S.zor[t] = { sec: true, plan: plan.value.trim(), z: Date.now() };
      S.dalga = null;
      gunYaz(g, 0);
      kapat();
      if (icerde) eve();
      else ana(null);
    });
    const temiz = Kayit.temiz(S).filter((x) => x !== g).length;
    const kapat = sayfa(iki('Sigara içtim', 'I smoked'), el('h2', {}, iki('Bir sigara, sıfırdan başlamak değil', 'One cigarette doesn’t mean starting over')),
      el('p', {}, temiz ? iki(`Direndiğin ${temiz} gün yerinde, kumbaran da. ${dunku ? 'O günün' : 'Bugünün'} parçası boş kalır.`, `You keep the ${cogul(temiz, 'day')} you resisted and your savings. ${dunku ? 'That day’s' : 'Today’s'} piece stays empty.`) : iki('Bırakmayı deneyen çok kişi bunu yaşar. Yarın yeni bir parça.', 'Many people who try to quit go through this. Tomorrow is a new piece.')),
      el('b', { class: 'etiket' }, iki('Ne oldu?', 'What happened?')),
      cipler(null, (k, v) => { t = v ? k : null; plan.value = (t && S.zor[t] && S.zor[t].plan) || plan.value; }),
      etiket, plan,
      el('div', { class: 'yigin' }, devam, ara171()));
  }

  // ---- canım çekti ----
  const dalgaCizimi = (h) => {
    const G = Dock.DALGA_EN, YUK = Dock.DALGA_BOY, egri = (a, b) => Dock.dalgaEgrisi(a, b, h);
    const yol = `<path d="M${egri(0, G)}" fill="none" stroke="var(--sea)" stroke-width="9"/>`;
    const svg = (ic, ek = '') => `<svg${ek} viewBox="0 0 ${G} ${YUK}" preserveAspectRatio="none" aria-hidden="true">${ic}</svg>`;
    const kutu = el('div', { class: 'dalga', html: `${svg(`<defs><clipPath id="dg"><rect width="0" height="${YUK}"/></clipPath></defs><g clip-path="url(#dg)">${yol}</g>`, ' class="isik"')}${svg(`<path d="M${egri(0, G)}" fill="none" stroke="var(--g-template)" stroke-width="9"/><g clip-path="url(#dg)">${yol}</g>`)}<i></i>` });
    const kare = kutu.querySelector('#dg rect');
    const nk = kutu.querySelector('i');
    /** p: 0 ile 1 arası, noktanın yolu */
    const git = (p) => {
      const x = Dock.dalgaNokta(p);
      kare.setAttribute('width', x.toFixed(1));
      nk.style.left = `${((x / G) * 100).toFixed(2)}%`;
      nk.style.top = `${((Dock.dalgaTepe(x, h) / YUK) * 100).toFixed(2)}%`;
    };
    return [kutu, git];
  };
  /** Haftalar ilk sayılan dalgadan başlar: hiç dokunulmamış hafta sakin geçmiş gibi durmasın */
  const dalgaHaftalari = () => {
    const h = Kayit.istekGunleri(S), b = S.tek.birak ? S.tek.birak.g : bugun();
    const ilk = Object.keys(h).sort().find((g) => g >= b);
    return Dock.dalgaHaftalari(h, ilk || bugun(), bugun());
  };
  /** Haftaların dalgaları, yan yana. Boyu o hafta gelen istek. Tek hafta bir şey anlatmaz, null döner */
  const haftaDalgasi = () => {
    const l = dalgaHaftalari();
    if (l.length < 2 || !l.some((x) => x.n)) return null;
    const w = Dock.dalgaDizisi(l.map((x) => x.n), 342, 120);
    return el('div', { class: 'haftalar', role: 'img', 'aria-label': iki(`Son ${l.length} haftada gelen dalgalar: ${l.map((x) => x.n).join(', ')}`, `Waves over the last ${l.length} weeks: ${l.map((x) => x.n).join(', ')}`) },
      el('div', { class: 'sayilar' }, l.map((x) => el('b', {}, String(x.n)))),
      el('div', { class: 'haftaCizgi', html: ['<svg class="isik"', '<svg'].map((s) => `${s} viewBox="0 0 342 120" aria-hidden="true"><path d="${w.cizgi}" fill="none" stroke="var(--sea)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`).join('') }),
      el('div', { class: 'uclar' }, el('span', { class: 'sola' }, iki(`${tarih(l[0].hafta)} haftası`, `week of ${tarih(l[0].hafta)}`)), el('span', { class: 'sola' }, iki('bu hafta', 'this week'))));
  };
  function dalgaAc(prova) {
    sus();
    // Yarıda kalan dalga (sayfa kapanıp açıldıysa) kaldığı yerden sürer
    let w = !prova && S.dalga && Date.now() - S.dalga.t < Dock.DALGA_BEKLER ? S.dalga : { t: Date.now(), tur: Date.now(), n: 1 };
    const sakla = () => { if (!prova) { S.dalga = w; yaz(true); } };
    sakla();
    const [cizim, git] = dalgaCizimi(Dock.dalgaBoyu(w.n));
    const baslik = el('h2', { class: 'buyukBaslik', 'aria-live': 'polite', style: 'font-size:calc(28px * var(--g-y2, 1))' });
    const govde = el('p', { style: 'font-size:calc(17px * var(--g-y1, 1));margin-top:8px;min-height:4.3em' });
    const sure = el('p', { class: 'sure' });
    let evre = -1;
    // Dalganın ortasında kendi yazdığı neden, her dalgada sıradaki
    const n1 = nedenler();
    const nedeni = n1.length ? n1[(Object.keys(S.istek).length + w.n - 1) % n1.length][1].m : '';
    const SOZ = [
      [iki('Kal, izle', 'Stay and watch'), iki('İsteği bastırmaya çalışma. Ağzında mı, ellerinde mi, ona bak. Çoğu istek birkaç dakikada diner.', 'Don’t try to push the craving away. Is it in your mouth, in your hands? Notice it. Most cravings ease within a few minutes.')],
      [iki('İzle, geçiyor', 'Watch, it’s passing'), nedeni ? iki(`“${nedeni}” Bunu bırakırken sen yazdın.`, `“${nedeni}” You wrote this when you decided to quit.`) : iki('Nefesini yavaşça ver. Şu an başka bir şey yapman gerekmiyor.', 'Breathe out slowly. You don’t need to do anything else right now.')],
      [iki('Geçti mi?', 'Did it pass?'), iki('Geçtiyse dokun. Sürüyorsa bir tur daha buradayız.', 'If it passed, tap. If not, we’re here for another round.')],
    ];
    if (w.n > 1) SOZ[0] = [iki('Yeni bir dalga', 'A new wave'), w.n > 2 ? iki('Yer değiştir, birini ara. 171 günün her saati açık.', 'Move somewhere else, call someone. 171 is open at any hour.') : iki('Bu kez yerini değiştir: kalk, su iç, biraz yürü.', 'This time, move: get up, drink some water, walk a little.')];
    const cekme = () => {
      const p = (Date.now() - w.tur) / 1000 / DALGA;
      const dk = Math.floor((Date.now() - w.t) / 60e3);
      git(p);
      const e = p < 0.4 ? 0 : p < 1 ? 1 : 2;
      if (e !== evre) {
        evre = e;
        [baslik.textContent, govde.textContent] = SOZ[e];
      }
      const yazi = dk < 1 ? iki('Az önce başladı', 'Just started') : iki(`${dk} dakikadır buradasın`, `You’ve been here for ${cogul(dk, 'minute')}`);
      if (sure.textContent !== yazi) sure.textContent = yazi;
    };
    const bitir = () => {
      const sn = Math.round((Date.now() - w.t) / 1000);
      if (prova) return provaBitti();
      gecti(sn);
    };
    const kapatDugmesi = el('button', { type: 'button', class: 'yuvarlak', 'aria-label': iki('Kapat', 'Close'), style: 'margin-left:auto', on: () => { S.dalga = null; yaz(true); eve(); }, html: ikon('kapat') });
    const icerik = [
      el('div', { class: 'ust', style: 'margin-left:0' }, el('h1', {}, prova ? iki('Deneme', 'Practice') : iki('Dalga', 'Wave')), kapatDugmesi),
      baslik, govde, cizim, sure,
      el('div', { class: 'koseler' },
        el('button', { type: 'button', class: 'kose', on: sesDinle, html: `${Dock.simge('mik', 28)}<span>${iki('Sesimi dinle', 'Hear my voice')}</span>` }),
        el('button', { type: 'button', class: 'kose', on: nedenGoster, html: `${Dock.simge('kalp', 28)}<span>${iki('Nedenlerim', 'My reasons')}</span>` }),
        el('button', { type: 'button', class: 'kose', on: yuruyus, html: `${Dock.simge('yuru', 28)}<span>${iki('Kısa yürüyüş', 'Short walk')}</span>` }),
        ara171(w.n > 2 ? 'kose vur' : 'kose')),
      el('div', { class: 'alt', style: 'padding-top:12px;gap:2px' }, dugme(iki('Geçti', 'It passed'), bitir),
        dugme(iki('Hâlâ sürüyor', 'Still going'), () => { w = { ...w, tur: Date.now(), n: w.n + 1 }; sakla(); if (prova) return provaBitti(); dalgaAc(false); }, 'yazi')),
    ];
    iceri(...icerik);
    ekran.classList.add('renkli');
    cekme();
    const saat = setInterval(cekme, 200);
    birakirken = () => { clearInterval(saat); sus(); };
  }
  function provaBitti() {
    iceri(el('div', { class: 'bitti' }, el('span', { class: 'logo', style: 'width:150px;height:150px', html: logoCizim, 'aria-hidden': 'true' }), el('h1', {}, iki('Böyle çalışıyor', 'This is how it works')), el('p', { style: 'font-size:calc(18px * var(--g-y1, 1));margin-top:8px' }, iki('Canın çektiğinde “Canım çekti”ye bas, istek dinene kadar burada kal.', 'When you have a craving, tap “I have a craving” and stay here until it eases.'))), el('div', { class: 'alt' }, dugme(iki('Tamam', 'OK'), eve)));
    ekran.classList.add('renkli');
  }
  function sesDinle() {
    if (!S.ses) {
      const kapat = sayfa(iki('Sesim', 'My voice'), el('h2', {}, iki('Henüz bir ses bırakmadın', 'You haven’t recorded a message yet')), el('p', {}, iki('İstersen şimdi kendine birkaç söz söyle. Konuşmak da dalgayı geçirir.', 'If you like, say a few words to yourself now. Talking helps the wave pass too.')), el('div', { class: 'yigin' }, dugme(iki('Şimdi kaydet', 'Record now'), () => { kapat(); sesim(() => dalgaAc(false)); })));
      return;
    }
    const d = el('p', { class: 'ortali', role: 'status' }, iki('Çalıyor', 'Playing'));
    sayfa(iki('Sesim', 'My voice'), el('h2', {}, iki('Bunu kendine sen söyledin', 'You said this to yourself')), d, el('div', { class: 'yigin' }, dugme(iki('Yeniden çal', 'Play again'), () => calSoz(), 'dugme bos')));
    const calSoz = async () => {
      d.textContent = iki('Çalıyor', 'Playing');
      d.textContent = (await kendimiCal()) ? iki('Bitti', 'Finished') : iki('Çalınamadı. Kaydı Ayarlar’dan yenileyebilirsin.', 'Couldn’t play it. You can record it again in Settings.');
    };
    calSoz();
  }
  function nedenGoster() {
    const n = nedenler();
    const p = planlar();
    sayfa(iki('Nedenlerim', 'My reasons'), el('h2', {}, n.length ? iki('Bu yüzden bırakıyorsun', 'This is why you’re quitting') : iki('Nedenini hatırla', 'Remember your reason')),
      n.length ? el('ul', { class: 'liste duz' }, n.map(([, x]) => el('li', {}, x.m))) : el('p', {}, iki('Henüz yazmadın. Dalga geçince Ayarlar’dan ekleyebilirsin.', 'You haven’t written any yet. You can add them in Settings once the wave passes.')),
      p.length > 0 && [el('b', { class: 'etiket' }, iki('Planın', 'Your plan')), el('ul', { class: 'liste duz' }, p.map(([t, x]) => el('li', {}, el('span', {}, el('b', {}, `${TETIK[t][0]}: `), x))))]);
  }
  function yuruyus() {
    sayfa(iki('Kısa yürüyüş', 'Short walk'), el('h2', {}, iki('Kalk, 10 dakika yürü', 'Get up and walk for 10 minutes')), el('p', {}, iki('Kısa hareket sigara isteğini azaltıyor, etkisi yürüyüşten sonra da bir süre sürüyor. Dışarı çıkamıyorsan evin içinde yürü ya da merdiven in.', 'A short walk eases the craving, and the effect lasts a while after it. If you can’t go out, walk around the house or take the stairs.')), el('p', { class: 'sola', style: 'margin-top:12px' }, iki('Telefonu cebine koy. Dönünce “Geçti”ye bas.', 'Put your phone in your pocket. When you’re back, tap “It passed”.')), el('div', { class: 'yigin' }, dugme(iki('Çıkıyorum', 'I’m going'), () => acikSayfa && acikSayfa())));
  }
  function gecti(sn) {
    S.dalga = null;
    const id = kimlik();
    const kayitli = { g: bugun(), s: new Date().getHours(), n: null, sn, son: 'gecti' };
    koy('istek', id, kayitli);
    let t = null;
    const hd = haftaDalgasi();
    const [cizim, git] = dalgaCizimi(150);
    const hepsi = Object.values(S.istek);
    const gecen = hepsi.filter((x) => x.son === 'gecti').length;
    const az = Dock.dalgaSozu(dalgaHaftalari());
    const dk = Math.round(sn / 60);
    const bitir = () => { if (t) koy('istek', id, { ...kayitli, n: t }); eve(); };
    iceri(!hd && cizim, el('div', { class: 'orta' }, el('h1', { style: `font-size:calc(38px * var(--g-y2, 1));line-height:1.1;margin-top:${hd ? 44 : 24}px` }, iki('Geçti', 'It passed')), el('p', { style: 'font-size:calc(18px * var(--g-y1, 1));margin-top:6px' }, dk < 1 ? iki('Bir dakikadan kısa sürdü.', 'It took less than a minute.') : iki(`${dk} dakika sürdü.`, `It took ${cogul(dk, 'minute')}.`)),
      hd && [hd, el('b', { style: 'display:block;margin-top:16px;font-size:calc(18px * var(--g-y1, 1))' }, gecen === hepsi.length ? iki(`${gecen} dalganın hepsi geçti.`, `All ${gecen} waves passed.`) : iki(`${hepsi.length} dalganın ${gecen} tanesi geçti.`, `${gecen} of ${hepsi.length} waves passed.`)), az && el('p', { style: 'margin-top:2px' }, az)],
      el('h2', { style: 'margin-top:28px;font-size:calc(18px * var(--g-y1, 1))' }, iki('Ne çektirdi?', 'What triggered it?')), cipler(null, (k, v) => { t = v ? k : null; tamam.textContent = t ? iki('Kaydet', 'Save') : iki('Tamam', 'OK'); })));
    const tamam = dugme(iki('Tamam', 'OK'), bitir);
    ekran.append(el('div', { class: 'alt' }, tamam));
    ekran.classList.add('renkli');
    git(1);
  }

  // ---- kumbara ----
  function kumbara(yon = 'ileri') {
    const b = Math.max(0, Kayit.biriken(S));
    const h = hedef();
    const oran = h ? Math.min(1, b / h.tl) : 0;
    const v = Kayit.varis(S, bugun());
    const x = Kayit.sigaraOl(S, bugun());
    const tam = h && b >= h.tl;
    // Son düzlük: hedefin son onda birinde halkada kalan para yazar, biriken altta durur
    const az = h && !tam && b >= h.tl * 0.9;
    const orta = az ? tl(Math.ceil(h.tl - b)) : tl(b);
    const halkaSvg = `<svg class="hedef" viewBox="0 0 360 360" role="img" aria-label="${h ? iki(`${tl(b)}, hedefin ${tl(h.tl)}`, `${tl(b)}, your goal is ${tl(h.tl)}`) : iki(`${tl(b)} birikti`, `${tl(b)} saved`)}"><circle cx="180" cy="180" r="135" fill="none" stroke="var(--g-template)" stroke-width="20"/>${h ? `<circle class="yol" cx="180" cy="180" r="135" fill="none" stroke="var(--sea)" stroke-width="20" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" transform="rotate(-90 180 180)"${oran > 0 ? '' : ' visibility="hidden"'}/>` : ''}<text x="180" y="${h ? 180 : 192}" text-anchor="middle" font-weight="500" font-size="${orta.length > 9 ? 44 : 54}" fill="var(--ink)">${orta}</text>${h ? `<text x="180" y="218" text-anchor="middle" font-size="25" fill="var(--mute)">${az ? iki('kaldı', 'to go') : iki(`hedefin ${tl(h.tl)}`, `goal ${tl(h.tl)}`)}</text>` : ''}</svg>`;
    const kutu = el('div', { html: halkaSvg });
    const govde = [docklu(ust(iki('Kumbara', 'Savings'))), el('div', { class: 'orta' }, kutu,
      el('p', { class: 'ortali' }, h ? [el('b', {}, h.ad), el('br'), tam ? iki('Hedefin hazır.', 'Your goal is ready.') : az ? iki(`${tl(b)} birikti${v ? `, bu gidişle ${tarihte(v)}` : ''}`, `${tl(b)} saved${v ? `, at this rate by ${tarih(v)}` : ''}`) : v ? iki(`Bu gidişle ${tarihte(v)}`, `At this rate, by ${tarih(v)}`) : ''] : iki('Biriken para neye gitsin?', 'What should the money go to?')),
      el('div', { class: 'kayitlar' },
        el('div', {}, el('span', {}, iki('Günde biriken', 'Saved per day')), el('b', {}, tl(Kayit.gunluk(S, bugun())))),
        el('div', {}, el('span', {}, iki('Paket fiyatı', 'Pack price')), el('b', {}, tl(x.tl))),
        el('div', {}, el('span', {}, iki('İçilmeyen sigara', 'Cigarettes not smoked')), el('b', {}, sayi(Math.round(Kayit.icilmeyen(S))))),
        Object.entries(S.harcama).filter(([, y]) => y.tl > 0).sort((p, q) => (p[0] < q[0] ? -1 : 1)).map(([, y]) => el('div', {}, el('span', { class: 'kisaAd' }, `${tarih(y.g)}, ${y.ad}`), el('b', {}, `−${tl(y.tl)}`)))),
      el('p', { class: 'sola', style: 'margin-top:12px' }, iki('Yalnızca “Direndim” dediğin günler sayılır.', 'Only the days you marked as “I resisted” count.'))),
      el('div', { class: 'alt' },
        tam ? dugme(iki('Aldım', 'I got it'), () => { koy('harcama', kimlik(), { ad: h.ad, tl: h.tl, g: bugun() }); koy('tek', 'hedef', { ad: '', tl: 0 }); kumbara(null); }) : dugme(h ? iki('Hedefi değiştir', 'Change the goal') : iki('Hedef koy', 'Set a goal'), hedefSec, h ? 'dugme bos' : 'dugme'),
        dugme(iki('Fiyatı güncelle', 'Update the price'), () => sigaraSayfasi(() => kumbara(null)), 'dugme bos')),
    ];
    if (yon) iceri(...govde);
    else goster(null, ...govde);
    const yol = kutu.querySelector('.yol');
    if (yol) requestAnimationFrame(() => requestAnimationFrame(() => yol.setAttribute('stroke-dashoffset', String(100 - Math.max(2, oran * 100)))));
  }
  function hedefSec() {
    const h = hedef();
    const ad = el('input', { class: 'alan', type: 'text', maxlength: '40', id: 'hedefAd', placeholder: iki('Örneğin: hafta sonu gezisi', 'For example: a weekend trip'), autocomplete: 'off' });
    ad.value = h ? h.ad : '';
    let t = h ? h.tl : 5000;
    const kapat = sayfa(iki('Hedef', 'Goal'), el('h2', {}, iki('Biriken para neye gitsin?', 'What should the money go to?')), el('label', { class: 'gizliYazi', for: 'hedefAd' }, iki('Hedefin adı', 'Name of the goal')), ad, sayac(iki('Ne kadar?', 'How much?'), 'TL', t, { adim: 500, az: 50, cok: 999999 }, (v) => { t = v; }),
      el('div', { class: 'yigin' }, dugme(iki('Kaydet', 'Save'), () => { koy('tek', 'hedef', { ad: ad.value.trim() || iki('Hedefim', 'My goal'), tl: t }); kapat(); kumbara(null); }), h && dugme(iki('Hedefi kaldır', 'Remove the goal'), () => { koy('tek', 'hedef', { ad: '', tl: 0 }); kapat(); kumbara(null); }, 'dugme bos')));
    document.querySelector('.sayfa .say input').maxLength = 6;
  }
  function sigaraSayfasi(sonra) {
    const x = { ...Kayit.sigaraOl(S, bugun()) };
    const kapat = sayfa(iki('Sigara fiyatı', 'Cigarette price'), el('h2', {}, iki('Paket fiyatı değişti mi?', 'Has the pack price changed?')), el('p', { class: 'sola' }, iki('Yeni fiyat bugünden başlar, eski günler aynı kalır.', 'The new price starts today, earlier days stay the same.')),
      sayac(iki('Bir paket', 'One pack'), 'TL', x.tl, { adim: 5, az: 1, cok: 9999 }, (v) => { x.tl = v; }),
      sayac(iki('Bırakmadan önce günde', 'Per day before quitting'), iki('adet', 'cigarettes'), x.adet, { cok: 100 }, (v) => { x.adet = v; }),
      el('div', { class: 'yigin' }, dugme(iki('Kaydet', 'Save'), () => {
        koy('sigara', bugun(), { tl: x.tl, adet: x.adet, paket: x.paket });
        kapat();
        sonra();
      })));
  }

  // ---- bedenim ----
  function bedenim() {
    const b = bugun();
    const son = Kayit.sonSigara(S, b);
    const sira = bedenSirada();
    iceri(docklu(ust(iki('Bedenim', 'My body'), iki(`${gecenGun() + 1}. gün`, `Day ${gecenGun() + 1}`))),
      el('p', { class: 'sola', style: 'margin-top:8px' }, iki(`Süreler ${son === S.tek.birak.g ? 'bıraktığın günden' : 'son sigarandan'} sayılır. Bunlar ortalama, sende farklı olabilir.`, `Times count from ${son === S.tek.birak.g ? 'the day you quit' : 'your last cigarette'}. These are averages, yours may differ.`)),
      el('ol', { class: 'beden' }, BEDEN.map(([ne, yazi, kaynak], i) => el('li', { class: sira < 0 || i < sira ? 'oldu' : i === sira ? 'sirada' : '' }, el('i', { html: sira < 0 || i < sira ? ikon('tik', 18) : '', 'aria-hidden': 'true' }), el('div', {}, el('b', {}, ne), `${yazi} `, el('small', {}, kaynak))))),
      el('p', { class: 'sola' }, iki('Sağlığınla ilgili sorularını hekimine sor.', 'Ask your doctor any questions about your health.')),
      el('div', { style: 'display:flex;flex-wrap:wrap;gap:0 20px' }, KAYNAKLAR.map(([t, u]) => el('a', { class: 'kaynak', href: u, target: '_blank', rel: 'noopener' }, t))));
  }

  // ---- zor anların ----
  /** Bildirim bu cihazda açık mı? Aboneliği Günebakan açar (push.web.ts), burada yalnızca bakılır */
  const bildirimAcikMi = async () => {
    if (!('serviceWorker' in navigator) || !('Notification' in window) || Notification.permission !== 'granted') return false;
    const r = await navigator.serviceWorker.getRegistration('/gunebakan/');
    return !!(r && r.pushManager && (await r.pushManager.getSubscription()));
  };
  function zorAnlar() {
    const h = Kayit.harita(S, bugun());
    const yeter = h.toplam >= 5;
    const saat = h.en === null ? null : Kayit.DILIM[h.en];
    const p = planlar();
    const kare = [el('span'), ...Kayit.DILIM.map((x) => el('em', {}, String(x).padStart(2, '0')))];
    h.kare.forEach((r, i) => {
      kare.push(el('em', {}, Dock.kisaGunler()[haftaSirasi(h.gunler[i])]));
      r.forEach((v) => kare.push(el('u', { class: v > 1 ? 'iki2' : v ? 'bir' : '' })));
    });
    // Bildirimi açık olana anahtar, olmayana takvim dosyası
    const haberYeri = el('div', { style: 'margin-top:8px' });
    const haber = !!(S.tek.haber && S.tek.haber.d);
    const haberCiz = (acik) => {
      const onu = yeter && `${String(saat - 1).padStart(2, '0')}${iki('.', ':')}45`;
      haberYeri.replaceChildren(...(S.uid && (haber || (acik && yeter))
        ? [Dock.ayarSatiri({ ad: 'zil', baslik: iki('Önceden haber ver', 'Warn me in advance'), not: yeter ? iki(`Her gün ${onu}’te gelir`, `Every day at ${onu}`) : iki('Bu hafta sakin, gelmez', 'Calm week, it won’t come'), acik: haber, on: (d) => koy('tek', 'haber', { d: d ? 1 : 0 }) })]
        : yeter ? [el('a', { class: 'serit', href: `hatirlat/${iki('', 'en/')}${saat}.ics`, target: '_blank', rel: 'noopener' }, Dock.im('zil'), el('span', {}, el('b', {}, iki('Önceden haber ver', 'Warn me in advance')), el('span', {}, iki(`Her gün ${onu}’te takviminden`, `In your calendar at ${onu}`))), el('span', { html: ikon('ileri', 22) }))] : []));
    };
    haberCiz(false);
    bildirimAcikMi().then(haberCiz, () => {});
    const hd = haftaDalgasi();
    // Son iki haftada uygulama da kullanıldıysa azalan istektir, kayıt değil
    const surdu = Kayit.temiz(S).filter((g) => Kayit.fark(g, bugun()) < 21).length >= 8;
    const azaldi = Dock.seyreldi(dalgaHaftalari(), surdu);
    iceri(docklu(ust(iki('Zor anların', 'Hard moments'), hd ? null : iki('son 7 gün', 'last 7 days'))),
      el('h2', { class: 'buyukBaslik' }, azaldi ? iki('Dalgaların seyrekleşiyor', 'Your waves are getting rarer') : yeter ? iki(`En çok ${DILIMLER[h.en]}${h.tetik && TETIK[h.tetik][1] ? `, çoğu ${TETIK[h.tetik][1]}` : ''}`, `Mostly ${DILIMLER[h.en]}${h.tetik && TETIK[h.tetik][1] ? `, usually ${TETIK[h.tetik][1]}` : ''}`) : Object.keys(S.istek).length >= 5 ? iki('Son 7 gün sakin geçti', 'The last 7 days were calm') : iki('Haritan birkaç günde belirir', 'Your map will appear in a few days')),
      hd,
      hd && el('h2', { style: 'margin-top:24px' }, iki('Son 7 gün', 'Last 7 days')),
      el('p', { class: 'ana' }, h.toplam ? iki(`${h.toplam} kez canın çekti, ${h.gecti} kez geçti.`, `${cogul(h.toplam, 'craving')}, ${h.gecti} passed.`) : iki('“Canım çekti”ye her bastığında saati buraya işlenir.', 'Each time you tap “I have a craving”, the hour is added here.')),
      el('div', { class: 'harita', role: 'img', 'aria-label': h.toplam ? iki(`Son yedi günde ${h.toplam} istek, en çok ${DILIMLER[h.en]}`, `${cogul(h.toplam, 'craving')} in the last seven days, mostly ${DILIMLER[h.en]}`) : iki('Henüz istek yok', 'No cravings yet') }, kare),
      el('div', { class: 'anahtar', 'aria-hidden': 'true' }, el('u'), iki('yok', 'none'), el('u', { class: 'bir' }), '1', el('u', { class: 'iki2' }), iki('2 ve üstü', '2 or more')),
      haberYeri,
      el('h2', { style: 'margin-top:24px' }, iki('Planın', 'Your plan')),
      p.length ? el('ul', { class: 'liste duz', style: 'margin-top:8px' }, p.map(([t, x]) => el('li', {}, el('span', {}, el('b', {}, `${TETIK[t][0]}: `), x)))) : el('p', { class: 'sola' }, iki('Henüz plan yazmadın.', 'You haven’t written a plan yet.')),
      el('div', { class: 'alt' }, dugme(p.length ? iki('Planı değiştir', 'Change the plan') : iki('Plan yap', 'Make a plan'), () => zorSec(zorAnlar), 'dugme bos')));
  }
  /** Zor anları seçme ve her birine plan yazma */
  function zorSec(sonra = eve) {
    const alanlar = el('div');
    const ciz = () => alanlar.replaceChildren(...zorlar().map((t) => {
      const a = metinAlani(S.zor[t].plan, iki('Örneğin: kalkıp 10 dakika yürürüm', 'For example: get up and walk for 10 minutes'), { id: `plan-${t}` });
      a.addEventListener('input', () => koy('zor', t, { sec: true, plan: a.value.trim() }));
      return el('div', {}, el('label', { class: 'etiket', for: `plan-${t}` }, iki(`${TETIK[t][0]}: ne yaparsın?`, `${TETIK[t][0]}: what will you do?`)), a);
    }));
    ciz();
    iceri(ust(iki('Zor anların', 'Hard moments'), null, sonra), el('div', { class: 'orta' }, el('h2', { class: 'buyukBaslik' }, iki('Canın en çok ne zaman çekiyor?', 'When do you get the most cravings?')), cipler(zorlar(), (k, v) => { koy('zor', k, { sec: v, plan: (S.zor[k] && S.zor[k].plan) || '' }); ciz(); }, true), alanlar), el('div', { class: 'alt' }, dugme(iki('Tamam', 'OK'), sonra)));
  }

  // ---- nedenlerim ----
  function nedenlerim() {
    const kutu = el('ul', { class: 'liste' });
    // Silinenin yerinde "Geri al" durur, ekrandan çıkınca kaybolur
    const silinen = new Set();
    const satirlar = () => Object.entries(S.neden).filter(([k, n]) => n.m && (!n.sil || silinen.has(k))).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const ciz = (odak) => {
      kutu.replaceChildren(...satirlar().map(([k, n]) => (n.sil
        ? el('li', { class: 'geriAl' }, el('span', { role: 'status' }, iki('Neden silindi', 'Reason deleted')), dugme(iki('Geri al', 'Undo'), () => { silinen.delete(k); koy('neden', k, { m: n.m }); ciz(); }, 'kucuk', { 'data-k': k }))
        : el('li', {}, el('span', {}, n.m), el('button', { type: 'button', class: 'yuvarlak', 'aria-label': iki(`${n.m} nedenini sil`, `Delete the reason: ${n.m}`), html: ikon('kapat', 20), on: () => { silinen.add(k); koy('neden', k, { m: n.m, sil: true }); ciz(k); } })))));
      if (odak) kutu.querySelector(`[data-k="${odak}"]`).focus({ preventScroll: true });
    };
    const alan = metinAlani('', iki('Örneğin: merdiven çıkarken nefesim yetsin', 'For example: so I can climb the stairs without running out of breath'), { 'aria-label': iki('Yeni neden', 'New reason') });
    const ekleDugme = dugme(iki('Ekle', 'Add'), () => {
      const m = alan.value.trim();
      if (!m) return alan.focus();
      koy('neden', kimlik(), { m });
      alan.value = '';
      ciz();
    }, 'dugme bos', { style: 'margin-top:12px' });
    ciz();
    iceri(docklu(ust(iki('Nedenlerin', 'Your reasons'))), el('div', { class: 'orta' }, el('h2', { class: 'buyukBaslik' }, iki('Neden bırakıyorsun?', 'Why are you quitting?')), el('p', { class: 'ana' }, iki('Canın çektiğinde bunları okursun.', 'You’ll read these when you have a craving.')), kutu, alan, ekleDugme),
      el('div', { class: 'alt' }, dugme(iki('Tamam', 'OK'), () => { if (alan.value.trim()) ekleDugme.click(); eve(); })));
  }

  // ---- kendi sesin ----
  function sesim(sonra = eve) {
    const durum = el('p', { class: 'ortali', role: 'status' });
    const hata = el('p', { class: 'hata', role: 'status', style: 'text-align:center' });
    const mik = el('button', { type: 'button', class: 'mik' });
    const altta = el('div', { class: 'yigin', style: 'margin-top:16px' });
    // Silinen kayıt bu ekrandan çıkana kadar geri alınabilir
    let silinen = null;
    const ciz = () => {
      mik.classList.remove('acik');
      mik.style.removeProperty('--ses');
      mik.innerHTML = ikon('mik', 40);
      mik.setAttribute('aria-label', S.ses ? iki('Yeniden kaydet', 'Record again') : iki('Kaydet', 'Record'));
      durum.textContent = S.ses ? iki('Sesin hazır.', 'Your message is ready.') : silinen ? iki('Kayıt silindi.', 'Recording deleted.') : iki('Dokun ve konuş', 'Tap and talk');
      altta.replaceChildren(...[
        S.ses && dugme(iki('Dinle', 'Listen'), async (e) => { const d = e.currentTarget; d.disabled = true; hata.textContent = (await kendimiCal()) ? '' : iki('Kayıt çalınamadı.', 'Couldn’t play the recording.'); d.disabled = false; }, 'dugme bos'),
        S.ses && dugme(iki('Sil', 'Delete'), async () => { sus(); silinen = await sesGetir(); await sesSil(); S.ses = false; yaz(true); ciz(); }, 'yazi', { style: 'align-self:center' }),
        !S.ses && silinen && dugme(iki('Geri al', 'Undo'), async () => { try { await sesSakla(silinen); S.ses = true; silinen = null; yaz(true); ciz(); } catch (e) { hata.textContent = iki('Kayıt geri alınamadı.', 'Couldn’t bring the recording back.'); } }, 'dugme bos'),
      ].filter(Boolean));
    };
    mik.addEventListener('click', () => {
      hata.textContent = '';
      kaydet(mik, {
        basladi: () => { mik.classList.add('acik'); mik.innerHTML = ikon('dur', 44); mik.setAttribute('aria-label', iki('Kaydı bitir', 'Finish recording')); durum.textContent = iki('Dinliyorum, bitince dokun', 'I’m listening, tap when you’re done'); altta.replaceChildren(); },
        bitince: async (blob) => {
          try {
            await sesSakla(blob);
            silinen = null;
            S.ses = true;
            yaz(true);
          } catch (e) {
            hata.textContent = iki('Kayıt saklanamadı. Gizli sekmedeysen normal sekmede dene.', 'Couldn’t save the recording. If you’re in a private tab, try a normal one.');
          }
          ciz();
        },
        olmadi: () => { ciz(); hata.textContent = iki('Mikrofon açılamadı. Tarayıcı ayarlarından izin verip yeniden dene.', 'Couldn’t open the microphone. Allow it in your browser settings and try again.'); },
      });
    });
    ciz();
    iceri(ust(iki('Sesin', 'Your voice'), null, sonra), el('div', { class: 'orta' }, el('h2', { class: 'buyukBaslik' }, iki('Güçlü bir anında kendine ne söylersin?', 'What would you tell yourself at a strong moment?')), el('p', { class: 'ana' }, iki('Canın çektiğinde bunu kendi sesinden dinlersin. En çok bir dakika.', 'When you have a craving, you’ll hear this in your own voice. One minute at most.')), el('div', { class: 'mikKutu' }, mik), durum, hata, altta),
      el('div', { class: 'alt' }, el('p', { class: 'sessiz' }, iki('Sesin yalnızca bu cihazda kalır.', 'Your voice stays only on this device.')), dugme(iki('Tamam', 'OK'), sonra)));
    birakirken = () => { kaydiBirak(); sus(); };
  }

  // ---- destek ----
  function destek() {
    const hat = (b, y, tel) => el('a', { class: 'serit', href: `tel:${tel}` }, el('span', {}, el('b', {}, b), el('span', {}, y)), el('span', { html: Dock.simge('tel', 32) }));
    iceri(docklu(ust(iki('Destek al', 'Get support'))), el('div', { class: 'orta' },
      el('p', { class: 'ana' }, iki('Hekimin uygun gördüğü ilaçlar bırakma şansını artırır. Bunlara tek başına başlama.', 'Medicines your doctor recommends raise your chance of quitting. Don’t start them on your own.')),
      hat(iki('171’i ara', 'Call 171'), iki('Danışma hattı, her gün 24 saat', 'Quitline in Turkey, 24 hours a day'), '171'),
      hat(iki('Poliklinik randevusu', 'Quit clinic appointment'), iki('182’yi ara ya da MHRS’den al', 'Call 182 or book on MHRS'), '182'),
      el('h2', { style: 'margin-top:28px;font-size:calc(18px * var(--g-y1, 1))' }, iki('Düzenli ilaç kullanıyor musun?', 'Do you take any regular medication?')), ilacSorusu(Kayit.kacinci(S, bugun()) > 0),
      el('p', { class: 'sola', style: 'margin-top:16px' }, iki('Cevabın kaydedilmez. Bu uygulama hekim yerine geçmez.', 'Your answer isn’t saved. This app doesn’t replace a doctor.'))),
      el('div', { class: 'alt' }, dugme(iki('Tamam', 'OK'), () => { if (!tek('destek').d) koy('tek', 'destek', { d: 1 }); eve(); })));
  }

  // ---- ayarlar ----
  function gunDegistir(sonra = () => ana(null)) {
    let k = { g: null, zaten: false };
    const kaydetD = dugme(iki('Kaydet', 'Save'), () => { birakGunuYaz(k.g, k.zaten); kapat(); sonra(); });
    const kapat = sayfa(iki('Bırakma günü', 'Quit day'), el('h2', {}, iki('Bırakma günün', 'Your quit day')), el('p', { class: 'sola' }, iki('Direndiğin günler ve kumbaran silinmez.', 'The days you resisted and your savings aren’t deleted.')), gunSecici(S.tek.birak.g, (g, zaten) => { k = { g, zaten }; kaydetD.disabled = !g; }), el('div', { class: 'yigin' }, kaydetD));
  }
  function zincirSec(sonra) {
    if (!S.uid && !kaynak()) {
      const hata = el('p', { class: 'hata', role: 'status' });
      const g = dugme(iki('Google ile giriş yap', 'Sign in with Google'), () => { g.disabled = true; girisYap((oldu) => { g.disabled = false; if (oldu) { kapat0(); zincirSec(sonra); } else hata.textContent = hesapHata; }); });
      const kapat0 = sayfa('Günebakan', el('h2', {}, iki('Önce giriş yap', 'Sign in first')), el('p', { class: 'sola' }, iki('Zincirlerinin burada görünmesi için Günebakan’da kullandığın Google hesabıyla gir.', 'To see your chains here, sign in with the Google account you use in Günebakan.')), el('div', { class: 'yigin' }, g), hata);
      return;
    }
    const kutu = el('div', { class: 'yigin' }, el('p', { class: 'sola' }, iki('Zincirlerin getiriliyor', 'Getting your chains')));
    const kapat = sayfa('Günebakan', el('h2', {}, iki('Hangi zincir işaretlensin?', 'Which chain should be marked?')), kutu);
    const doldur = () => {
      const l = (zincirler || []).filter((c) => !c.archived && c.quit);
      const bagla = (z) => {
        koy('tek', 'zincir', z || { id: '', ad: '' });
        S.bekleyen = z ? Object.fromEntries(Kayit.temiz(S).map((g) => [g, 1])) : {};
        S.bilinen = null;
        yaz(true);
        kapat();
        Promise.resolve(esitliyor).then(() => esitle()).then(sonra);
      };
      kutu.replaceChildren(...[
        ...l.map((c) => {
          const sec = zincir() && zincir().id === c.id;
          return el('button', { type: 'button', class: sec ? 'sira sec' : 'sira', 'aria-pressed': String(!!sec), on: () => bagla({ id: c.id, ad: c.name }) }, el('span', {}, c.name), sec && el('span', { html: ikon('tik', 22) }));
        }),
        l.length > 0 && el('p', { class: 'sola' }, iki('Direndiğin günler o zincirde de işaretlenir.', 'The days you resist are marked in that chain too.')),
        !l.length && el('p', { class: 'sola' }, zincirler ? iki('Günebakan’da bırakma zincirin yok.', 'You don’t have a quitting chain in Günebakan.') : hesapHata || iki('Zincirler getirilemedi. İnternetini kontrol et.', 'Couldn’t get your chains. Check your internet.')),
        zincirler && !l.some((c) => c.id.startsWith('yan-gecer')) && dugme(iki('Yeni Sigara zinciri aç', 'Start a new Smoking chain'), async () => {
          const B = kaynak();
          try {
            const yeni = { ...B.yeniZincir({ uygulama: 'gecer', ad: iki('Sigara', 'Smoking'), birakma: true, hafta: 7, saat: '21:30', bas: tek('birak').g || bugun() }), id: Dock.yeniKimlik('gecer', zincirler) };
            await B.zincirAc(S.uid, yeni);
            bagla({ id: yeni.id, ad: yeni.name });
          } catch (e) { kutu.append(el('p', { class: 'hata' }, neden(e || {}))); }
        }, 'dugme bos'),
        zincir() ? dugme(iki('Bağlantıyı kaldır', 'Remove the link'), () => bagla(null), 'dugme bos') : bagSor() && dugme(iki('Zincire işlenmesin', 'Don’t mark a chain'), () => bagla(null), 'yazi', { style: 'align-self:center' }),
      ].filter(Boolean));
    };
    // Giriş yeni yapıldıysa hesap bağlantısı bir an sonra gelir
    const bekle = (n) => (kaynak() || n <= 0 ? Promise.resolve() : new Promise((ok) => setTimeout(ok, 150)).then(() => bekle(n - 1)));
    bekle(20).then(() => Promise.resolve(esitliyor)).then(() => esitle()).then(doldur);
  }
  /** Resim, ad soyad ve e-posta. Resim açılmazsa yerine güneş gelir */
  function kisiKarti() {
    const B = window.GecerBulut;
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
      const x = Kayit.sigaraOl(S, bugun());
      const govde = [
        docklu(Dock.ayarBasi(eve)),
        el('div', { class: 'orta', 'data-ayar': '1' },
          Dock.ayarKarti(S.uid && (hesap || !oturumBelli)
            ? [kisiKarti(), el('p', { class: 'sola', style: 'margin-top:12px' }, iki('Kaydın hesabında durur. Kendi sesin yalnızca bu cihazda kalır. Adını ve resmini Günebakan’dan değiştirirsin.', 'Your data is kept in your account. Your own voice stays only on this device. You can change your name and picture in Günebakan.')), dugme(iki('Çıkış yap', 'Sign out'), cikis, 'kucuk')]
            : [el('b', {}, S.uid ? iki('Oturumun kapandı', 'You’ve been signed out') : iki('Kaydın yalnızca bu cihazda', 'Your data is only on this device')), el('p', {}, S.uid ? iki('Girince buradaki kaydın hesabına gider.', 'When you sign in, the data here goes to your account.') : iki(`${Dock.kayip()} Günebakan’da kullandığın hesapla girersen hesabında da durur.`, `${Dock.kayip()} If you sign in with the account you use in Günebakan, it’s kept there too.`)), giris], hata),
          Dock.ayarSatiri({ ad: 'zincir', baslik: iki('Günebakan zinciri', 'Günebakan chain'), not: zincir() ? zincir().ad : iki('Bağlı değil, dokunup seç', 'Not linked, tap to choose'), kisa: true, on: () => zincirSec(() => ciz(null)) }),
          Dock.ayarSatiri({ ad: 'takvim', baslik: iki('Bırakma günü', 'Quit day'), not: tamGun(S.tek.birak.g), on: () => gunDegistir(() => ciz(null)) }),
          Dock.ayarSatiri({ ad: 'etiket', baslik: iki('Sigara fiyatı', 'Cigarette price'), not: iki(`Günde ${x.adet} adet, paketi ${tl(x.tl)}`, `${x.adet} a day, ${tl(x.tl)} a pack`), on: () => sigaraSayfasi(() => ciz(null)) }),
          Dock.ayarSatiri({ ad: 'kalp', baslik: iki('Nedenlerim', 'My reasons'), not: nedenler().length ? iki(`${nedenler().length} neden yazdın`, `You wrote ${cogul(nedenler().length, 'reason')}`) : iki('Neden bırakıyorsun?', 'Why are you quitting?'), on: nedenlerim }),
          Dock.ayarSatiri({ ad: 'dalga', baslik: iki('Zor anlarım ve planım', 'My hard moments and plan'), not: zorlar().length ? iki(`${zorlar().length} zor an seçtin`, `You chose ${cogul(zorlar().length, 'hard moment')}`) : iki('Henüz seçmedin', 'Not chosen yet'), on: () => zorSec() }),
          Dock.ayarSatiri({ ad: 'mik', baslik: iki('Sesim', 'My voice'), not: S.ses ? iki('Kendine bıraktığın ses hazır', 'Your message is ready') : iki('Kendine bir ses bırak', 'Record a message for yourself'), on: () => sesim() }),
          Dock.ayarSatiri({ ad: 'tel', baslik: iki('Destek al', 'Get support'), not: iki('171, poliklinik ve ilaçlar', '171, clinic and medicines'), on: destek }),
          Dock.ayarSatiri({ ad: 'kilit', baslik: iki('Gizlilik', 'Privacy'), not: iki('Hangi bilgi nerede durur', 'Which data is kept where'), href: '../gizlilik/' }),
          el('p', { class: 'sola', style: 'margin-top:16px' }, iki('Bu uygulama hekim yerine geçmez.', 'This app doesn’t replace a doctor.')),
        ),
      ];
      if (yon) iceri(...govde);
      else goster(null, ...govde);
    };
    const cikis = () => {
      const not = el('p', { class: 'hata', role: 'status' });
      const evet = dugme(iki('Çıkış yap', 'Sign out'), async () => {
        evet.disabled = true;
        // Gönderilmemiş kayıt kaybolmasın: önce hesaba yazılır
        await Promise.resolve(esitliyor);
        if (!(await esitle())) {
          evet.disabled = false;
          not.textContent = iki('Son kaydın hesabına gönderilemedi. İnternete bağlanıp yeniden dene.', 'Couldn’t send your latest data to your account. Go online and try again.');
          return;
        }
        try {
          await window.GecerBulut.cikis();
        } catch (e) { /* oturum zaten kapalı olabilir */ }
        clearTimeout(bekleyenEsitleme);
        hesap = null;
        profil = null;
        zincirler = null;
        yanlar = {};
        S = Kayit.bos();
        await sesSil();
        yaz(true);
        // Giriş tek yerde yapılır: Günebakan'ın karşılamasına dönülür
        location.replace('../');
      });
      const kapat = sayfa(iki('Çıkış yap', 'Sign out'), el('h2', {}, iki('Çıkış yapılsın mı?', 'Sign out?')), el('p', { class: 'sola' }, iki(`Günebakan’dan ve öteki yan uygulamalardan da çıkılır. Kaydın hesabında kalır, bu cihazdan silinir.${S.ses ? ' Kendi sesin yalnızca burada durduğu için kalıcı olarak silinir.' : ''}`, `This also signs you out of Günebakan and the other side apps. Your data stays in your account and is removed from this device.${S.ses ? ' Your own voice is only kept here, so it’s deleted for good.' : ''}`)), el('div', { class: 'yigin' }, evet, dugme(iki('Vazgeç', 'Cancel'), () => kapat(), 'dugme bos')), not);
    };
    ciz('ileri');
  }

  // ---- açılış ----
  /** Uygulama açık kalıp gün değişirse ana ekran yenilenir */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !S) return;
    const ev = ekran.querySelector('[data-ev]');
    if (ev && !acikSayfa && ev.dataset.ev !== bugun()) ana(null);
    esitle();
  });
  document.title = AD;
  logoCizim = document.getElementById('logo').innerHTML;
  S = oku();
  Dock.yedekAl(KEY, S, Kayit);
  ana(null);
  // Dalganın ortasında kapanıp açıldıysa doğrudan oraya döner
  // Günebakan'daki "Canım çekti" de doğrudan dalgayı açar (?dalga=1). Adres temizlenir ki yenileyince yeniden açılmasın
  const istendi = Dock.istek('dalga');
  if (S.tek.birak && ((istendi && S.tek.birak.g <= bugun()) || (S.dalga && Date.now() - S.dalga.t < Dock.DALGA_BEKLER))) dalgaAc(false);
  esitle();
  bulutuAc();
  // Yeni sürüm gelince yalnızca ana ekranda ya da kayıt beklenirken, açık sayfa yokken tazelenir
  Dock.surumIzle('/gunebakan/gecer/', () => !!S && !document.querySelector('.perde') && !!ekran.querySelector('[data-ev], [data-bekle]'));
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('/gunebakan/gecer/sw.js').catch(() => {});
})();
