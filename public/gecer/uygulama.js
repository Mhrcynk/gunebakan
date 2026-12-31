/* Geçer: sigarayı bırakırken yanında. Kayıt cihazda durur, giriş yapılırsa Google hesabına da yazılır. */
(() => {
  'use strict';
  const AD = 'Geçer';
  const KEY = 'gecer/v1';
  /** Bir dalganın ekrandaki süresi. Çoğu istek birkaç dakikada diner (smokefree.gov) */
  const DALGA = Dock.DALGA;
  const KAYIT_SURESI = 60;
  const ekran = document.getElementById('ekran');
  let S;
  let logoCizim = '';

  // ---- sözler ----
  const TETIK = Kayit.TETIK;
  const DILIMLER = ['sabah 6 ile 9 arası', 'sabah 9 ile 12 arası', 'öğlen 12 ile 3 arası', 'öğleden sonra 3 ile 6 arası', 'akşam 6 ile 9 arası', 'gece 9’dan sonra'];
  /** bit: bu kadar gün geçince tamam sayılır (aralığın uzun ucu). Kaynaklar .claude/docs/proje/GECER.md içinde */
  const BEDEN = [
    ['20 dakika', 'Nabız ve tansiyon düşmeye başlar.', 'DSÖ', 1],
    ['12 saat ile birkaç gün', 'Kandaki karbonmonoksit normale döner.', 'DSÖ, CDC', 3],
    ['2 ile 12 hafta', 'Dolaşım ve akciğer işlevi iyileşir.', 'DSÖ', 84],
    ['1 ile 12 ay', 'Öksürük ve nefes darlığı azalır.', 'DSÖ, CDC', 365],
    ['3 ile 6 yıl', 'Kalp hastalığının ek riski yarıya iner. DSÖ’ye göre bu 1 yıl sürer.', 'CDC', 2192],
    ['10 ile 15 yıl', 'Akciğer kanserinin ek riski yarıya iner.', 'DSÖ, CDC', 5479],
    ['15 yıl', 'Kalp hastalığı riski içmeyeninkine yaklaşır.', 'DSÖ, CDC', 5480],
  ];
  const BEDEN_KISA = ['nabız ve tansiyon', 'karbonmonoksit', 'dolaşım ve akciğer', 'öksürük ve nefes', 'kalp', 'akciğer', 'kalp'];
  const KAYNAKLAR = [
    ['Dünya Sağlık Örgütü (DSÖ)', 'https://www.who.int/news-room/q-a-detail/health-benefits-of-smoking-cessation'],
    ['CDC, ABD', 'https://www.cdc.gov/tobacco/about/benefits-of-quitting.html'],
  ];

  // ---- tarih ----
  const isoGun = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const bugun = () => isoGun(new Date());
  const AYLAR = 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split(' ');
  const EKLER = 'ta ta ta da ta da da ta de de da ta'.split(' ');
  const KISA = 'Paz Pzt Sal Çar Per Cum Cmt'.split(' ');
  const GUNLER = 'Pazar Pazartesi Salı Çarşamba Perşembe Cuma Cumartesi'.split(' ');
  const utc = (g) => new Date(g + 'T00:00:00Z');
  const tarih = (g) => `${utc(g).getUTCDate()} ${AYLAR[utc(g).getUTCMonth()]}${g.slice(0, 4) === bugun().slice(0, 4) || Math.abs(Kayit.fark(bugun(), g)) < 180 ? '' : ` ${g.slice(0, 4)}`}`;
  const tarihte = (g) => (g.slice(0, 4) !== bugun().slice(0, 4) && Math.abs(Kayit.fark(bugun(), g)) >= 180 ? tarih(g) : `${tarih(g)}’${EKLER[utc(g).getUTCMonth()]}`);
  const haftaGunu = (g) => GUNLER[utc(g).getUTCDay()];
  const tl = (n) => `${Math.round(n).toLocaleString('tr-TR')} TL`;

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
  /** Yalın işaretler. Anlam taşıyan simge boyalıdır, Dock.simge ve Dock.im çizer (ortak/simge.js) */
  const ikon = (k, z = 24) => `<svg class="ik" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON[k]}</svg>`;
  const dugme = (yazi, on, sinif = 'dugme', attrs = {}) => el('button', { class: sinif, type: 'button', on, ...attrs }, yazi);
  const ara171 = (sinif = 'dugme bos') => el('a', { class: sinif, href: 'tel:171', html: sinif.startsWith('kose') ? `${Dock.simge('tel', 28)}<span>171’i ara</span>` : '171’i ara' });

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
    // Alttaki çubuk ana ekranda, karşılamada ve bakılan iç ekranlarda (docklu) durur. Bir işin ortasında başka uygulamaya geçilmez
    const evde = !!ekran.querySelector('[data-ev]');
    const icte = !!ekran.querySelector('[data-dock]');
    const dockta = evde || icte || (!!ekran.querySelector('[data-karsila]') && Dock.dockVar());
    Dock.dockKoy(dockta ? { aktif: 'uygulamalar', uygulama: 'gecer' } : null);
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
  const logo = (z) => el('span', { class: 'logo', style: `width:${z}px;height:${z}px`, html: logoCizim, 'aria-hidden': 'true' });
  const marka = (z) => el('h1', { class: 'marka', style: `font-size:${z}px` }, logo(Math.round(z * 1.45)), AD);
  /** İç ekranın başlığı docklu olursa altında dock durur */
  const docklu = (n) => ([n].flat()[0].setAttribute('data-dock', '1'), n);
  const ust = (yazi, sag, geri = eve) => el('div', { class: 'ust' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Geri', on: geri, html: ikon('geri', 26) }), el('h1', {}, yazi), sag && el('span', {}, sag));
  const serit = (baslik, yazi, on, sinif = 'serit', ad = null) => el('button', { type: 'button', class: sinif, on }, ad && Dock.im(ad), el('span', {}, el('b', {}, baslik), el('span', {}, yazi)), el('span', { html: ikon('ileri', 22) }));
  const kare = (baslik, yazi, on, ad) => el('button', { type: 'button', class: 'kare', on }, el('span', { html: Dock.simge(ad, 38) }), el('b', {}, baslik), el('span', {}, yazi));
  /** Haftanın halkası, çizimi ortak/halka.js. parca: 1 dolu, 0 noktalı, null ince çizgi. bugun: renkli parça */
  const halka = (parca, sayi, alt, { bugun: gun = -1, yeni = -1, sinif = '', etiket = '' } = {}) =>
    el('div', { class: `halka ${sinif}${parca.every((d) => d === 1) ? ' tam' : ''}`, role: 'img', 'aria-label': etiket || `${sayi} ${alt}` }, el('div', { html: Dock.halkaSvg(parca, { bugun: gun, yeni, renk: 'var(--sea)', acik: 'var(--dolu)', tarama: 'var(--dsea)' }) }), el('div', { class: 'sayi', 'aria-hidden': 'true' }, el('b', {}, sayi), el('span', {}, alt)));
  /** Tek seçimli ya da çok seçimli etiketler */
  const cipler = (secili, degisti, cok = false) => {
    const kutu = el('div', { class: 'cipler', role: cok ? 'group' : 'radiogroup', 'aria-label': 'Ne çektirdi' });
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
    const eksi = el('button', { type: 'button', 'aria-label': `${soru} azalt`, html: ikon('eksi') });
    const arti = el('button', { type: 'button', 'aria-label': `${soru} artır`, html: ikon('arti') });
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
  let esitliyor = null;
  let hesapHata = '';
  /** Google'dan yeni dönüldü, giriş tamamlanıyor (ana ekran simgesinden giriş) */
  let donuyor = location.hash.startsWith('#giris&');
  const NEDEN = {
    'auth/popup-blocked': 'Tarayıcı giriş penceresini engelledi. Açılır pencereye izin verip yeniden dene.',
    'auth/network-request-failed': 'İnternet bağlantısı yok. Bağlanınca yeniden dene.',
    'auth/unauthorized-domain': 'Google ile giriş bu adreste çalışmıyor.',
    'permission-denied': 'Google kaydına ulaşılamadı. Çıkış yapıp yeniden gir.',
    unavailable: 'İnternet yok. Kaydın bu cihazda duruyor, bağlanınca gönderilir.',
  };
  const neden = (e) => {
    const kod = (e && e.code) || '';
    if (kod === 'auth/popup-closed-by-user' || kod === 'auth/cancelled-popup-request') return '';
    if (!navigator.onLine) return NEDEN.unavailable;
    return NEDEN[kod.replace('firestore/', '')] || `Google’a bağlanılamadı. Kaydın bu cihazda duruyor.${kod ? ` (${kod})` : ''}`;
  };
  const donusBitti = async (e) => {
    donuyor = false;
    if (e) hesapHata = neden(e);
    else {
      // Hesap bilgisi dinleyiciden bir an sonra gelir, hesaptaki kayıt inince ekran açılır
      for (let i = 0; i < 20 && !hesap; i++) await new Promise((ok) => setTimeout(ok, 100));
      await Promise.resolve(esitliyor);
    }
    if (!ekran.querySelector('[data-karsila]')) {
      if (e && hesapHata) sayfa('Giriş', el('h2', {}, 'Giriş yapılamadı'), el('p', {}, hesapHata));
      return;
    }
    if (e) return karsila(null);
    ana('ileri');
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
        if (Object.keys(gidecek).length) await B.isaretle(uid, z.id, gidecek, z.ortak);
        for (const [g, v] of gunler) if (S.bekleyen[g] === v) delete S.bekleyen[g];
        S.bilinen = B.sonrasi(z, gidecek);
        yaz(true);
      }
      const ozet = { zincir: z ? z.id : '', haftalar: Kayit.haftalar(S), aylar: Kayit.aylar(S), z: tek('zincir').z || 0 };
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
      hesapHata = navigator.onLine ? 'Giriş hazırlanıyor, birkaç saniye sonra yeniden dokun.' : NEDEN.unavailable;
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
      S.girdi = true;
      yaz(true);
    }
    // Günebakan'da açık olan oturum burada da açıktır: karşılama beklemeden geçilir
    esitle().then(() => ekran.querySelector('[data-karsila]') && ana('ileri'));
  };
  const bulutuAc = () => {
    window.addEventListener('bulut-hazir', () => {
      window.GecerBulut = window.BulutKur('gecer', 'gecer');
      window.GecerBulut.dinle(hesabaBaglan);
      window.GecerBulut.donus.then((d) => d && donusBitti(), donusBitti);
    }, { once: true });
    const s = el('script', { src: '../ortak/bulut.js?v=4', async: true });
    s.onerror = () => {
      s.remove();
      if (donuyor) donusBitti({ code: 'unavailable' });
    };
    document.head.append(s);
  };
  window.addEventListener('online', () => S && esitle());

  // ---- karşılama ----
  function karsila(yon = 'ileri') {
    const hata = el('p', { class: 'hata', role: 'status' }, hesapHata);
    const g = dugme(donuyor ? 'Giriş yapılıyor' : 'Google ile giriş yap', async () => {
      g.disabled = true;
      await girisYap(async (oldu) => {
        // Hesapta kayıt varsa kurulum sorulmadan ana ekran açılsın
        if (oldu) await Promise.resolve(esitliyor);
        g.disabled = false;
        if (oldu) {
          S.girdi = true;
          yaz(true);
          ana('ileri');
        } else hata.textContent = hesapHata;
      });
    });
    g.disabled = donuyor;
    // Günebakan'da nasıl gireceğini zaten seçti, burada yeniden sorulmaz. Girişliyse önce hesabındaki kayda bakılır
    const icerden = Dock.dockVar() && !donuyor;
    const basla = dugme('Başla', async () => {
      if (Dock.hesapVar()) {
        basla.disabled = true;
        basla.textContent = 'Kaydına bakılıyor';
        for (let i = 0; i < 30 && !hesap; i++) await new Promise((ok) => setTimeout(ok, 100));
        await Promise.resolve(esitliyor);
        if (!ekran.querySelector('[data-karsila]')) return;
      }
      S.girdi = true;
      yaz(true);
      ana('ileri');
    });
    goster(yon,
      el('div', { class: 'bitti', 'data-karsila': '1' }, el('div', { class: 'buyukLogo', html: logoCizim, 'aria-hidden': 'true' }), el('h1', { style: 'font-size:calc(44px * var(--g-y2, 1));line-height:1.1' }, AD), el('p', { style: 'font-size:calc(19px * var(--g-y1, 1));margin-top:8px' }, 'Canın çeker, büyür, sonra geçer.'), Dock.vaatler([['dalga', 'İstek gelince dalgayı izle, geçsin.'], ['kumbara', 'İçmediğin gün kumbaran dolsun.'], ['nabiz', 'Bedeninin toparlanışını gör.']])),
      el('div', { class: 'yigin' }, icerden ? basla : [g, dugme('Girişsiz dene', () => { S.girdi = true; yaz(true); ana('ileri'); }, 'dugme bos')]),
      hata,
      !icerden && el('p', { class: 'sessiz', style: 'margin-top:8px' }, 'Giriş yaparsan kaydın hesabında durur.'), el('a', { class: 'gizlilik', href: '../gizlilik/' }, 'Gizlilik'));
    ekran.classList.add('renkli');
  }

  // ---- kurulum ----
  const pazartesi = (g, enAz) => {
    let x = Kayit.ekle(g, enAz);
    while (utc(x).getUTCDay() !== 1) x = Kayit.ekle(x, 1);
    return x;
  };
  /** Bırakma günü seçici: hazır günler, takvim ve "zaten bıraktım" */
  const gunSecici = (secili, degisti) => {
    const b = bugun();
    const p1 = pazartesi(b, 4);
    const p2 = Kayit.ekle(p1, 7);
    const kutu = el('div', { class: 'yigin', role: 'radiogroup', 'aria-label': 'Bırakma günü', style: 'margin-top:18px' });
    const kalan = (g) => { const n = Kayit.fark(b, g); return n <= 0 ? '' : `${n} gün hazırlık`; };
    const takvim = Dock.takvim('Tarih seç', b);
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
    const hazir = [satir(`${tarih(p1)} ${haftaGunu(p1)}`, kalan(p1), p1), satir(`${tarih(p2)} ${haftaGunu(p2)}`, kalan(p2), p2), satir('Bugün', '', b)];
    const baska = satir('Başka bir gün', '', null, 'ileri');
    satir('Zaten bıraktım', '', null, 'geri');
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
    const geri = () => (adim > 1 ? kurulum(adim - 1, k, 'geri') : (S.uid ? null : (S.girdi = false, yaz(true), karsila())));
    const bas = (t) => (adim === 1 && S.uid ? el('div', { class: 'ust', style: 'margin-left:0;min-height:44px' }, el('h1', {}, t), el('span', {}, `${adim} / 3`)) : ust(t, `${adim} / 3`, geri));
    if (adim === 1) {
      const ileri = dugme('Devam', () => kurulum(2, k));
      const secici = gunSecici(k.g, (g, zaten) => { k.g = g; k.zaten = zaten; ileri.disabled = !g; });
      goster(yon, bas('Bırakma günün'), el('div', { class: 'orta' }, el('h2', { class: 'buyukBaslik' }, 'Hangi gün bırakıyorsun?'), el('p', { class: 'sola', style: 'margin-top:6px' }, 'Birkaç gün hazırlık iyi gelir: nedenlerini yazar, zor anların için plan yaparsın.'), secici), el('div', { class: 'alt' }, ileri));
    } else if (adim === 2) {
      goster(yon, bas('Sigara ve harcama'), el('div', { class: 'orta', style: 'padding-top:6px' },
        sayac(k.zaten ? 'Günde kaç tane içiyordun?' : 'Günde kaç tane içiyorsun?', 'adet', k.adet, { cok: 100 }, (v) => { k.adet = v; }),
        sayac(k.zaten ? 'Bir paketi kaça alıyordun?' : 'Bir paketi kaça alıyorsun?', 'TL', k.tl, { adim: 5, az: 1, cok: 9999 }, (v) => { k.tl = v; }),
        sayac('Pakette kaç tane var?', 'tane', k.paket, { cok: 50 }, (v) => { k.paket = v; }),
        el('p', { class: 'sola', style: 'margin-top:18px' }, 'Fiyat değişince güncellersin. Eski günlerin hesabı aynı kalır.')),
        el('div', { class: 'alt' }, dugme('Devam', () => kurulum(3, k))));
    } else {
      goster(yon, bas('Son soru'), el('div', { class: 'orta' }, el('h2', { class: 'buyukBaslik' }, 'Düzenli ilaç kullanıyor musun?'), ilacSorusu(k.zaten), el('p', { class: 'sola', style: 'margin-top:14px' }, 'Cevabın kaydedilmez, hiçbir yere gönderilmez.')),
        el('div', { class: 'alt' }, dugme('Başla', () => {
          S.sigara[k.zaten ? k.g : bugun()] = { tl: k.tl, adet: k.adet, paket: k.paket, z: Date.now() };
          birakGunuYaz(k.g, k.zaten);
          ana('ileri');
        }), el('p', { class: 'sessiz' }, 'Bu uygulama hekim yerine geçmez.')));
    }
  }
  const ilacSorusu = (birakti) => {
    const cevap = el('div', { role: 'status' });
    const sec = (v) => {
      evet.setAttribute('aria-pressed', String(v));
      hayir.setAttribute('aria-pressed', String(!v));
      cevap.replaceChildren(v
        ? el('div', { class: 'uyari' }, el('b', {}, birakti ? 'Bıraktığını hekimine söyle.' : 'Bırakmadan önce hekimine söyle.'), 'Sigara bırakılınca bazı ilaçların dozu değişebilir. Örneğin teofilin, varfarin, klozapin ve olanzapin. İlacını kendin kesme, dozunu kendin değiştirme.')
        : el('div', { class: 'uyari' }, 'Hamileysen, kalp hastalığın ya da ruh sağlığınla ilgili bir tedavin varsa yine hekiminle konuş.'));
    };
    const evet = dugme('Evet', () => sec(true), 'dugme', { 'aria-pressed': 'false' });
    const hayir = dugme('Hayır', () => sec(false), 'dugme', { 'aria-pressed': 'false' });
    return el('div', {}, el('div', { class: 'iki', style: 'margin-top:16px' }, evet, hayir), cevap);
  };

  // ---- ana ekran ----
  /** Docktaki kendi halkası */
  const HAZIRLIK = [
    ['Bırakma nedenlerini yaz', () => nedenler().length > 0, () => nedenlerim()],
    ['Zor anlarını seç, plan yap', () => zorlar().length > 0, () => zorSec()],
    ['Kendine bir ses bırak', () => S.ses, () => sesim()],
    ['Destek al: 171 ve poliklinik', () => !!tek('destek').d, () => destek()],
    ['Evdeki sigarayı ve çakmağı at', () => !!tek('at').d, () => { koy('tek', 'at', { d: tek('at').d ? 0 : 1 }); ana(null); }],
  ];
  const hazirlikListesi = () =>
    el('ul', { class: 'bugun' }, HAZIRLIK.map(([t, bitti, on]) => {
      const b = bitti();
      return el('li', { class: b ? 'oldu' : '' }, el('button', { type: 'button', on }, el('span', { class: b ? 'kutucuk dolu' : 'kutucuk', html: b ? ikon('tik', 20) : '' }), el('span', {}, t), b && el('span', { class: 'gizliYazi' }, ', bitti')));
    }));
  const kumbaraYazi = () => {
    const h = hedef();
    const b = Kayit.biriken(S);
    if (Kayit.kacinci(S, bugun()) < 0 && b <= 0) return `Bırakınca günde ${tl(Kayit.gunluk(S, bugun()))}`;
    return h && b >= h.tl ? `${h.ad}: hedefin hazır` : `${tl(b)} birikti`;
  };
  const haritaYazi = () => {
    const h = Kayit.harita(S, bugun());
    return h.toplam >= 5 ? `En çok ${DILIMLER[h.en]}` : h.toplam ? `Son 7 günde ${h.toplam} kez canın çekti` : 'Son 7 günde canın hiç çekmedi';
  };
  const gecenGun = () => Math.max(0, Kayit.fark(Kayit.sonSigara(S, bugun()), bugun()));
  const bedenSirada = () => BEDEN.findIndex((x) => gecenGun() < x[3]);
  const bagSatiri = () => {
    const s = serit('Zincirine de işlensin mi?', 'Hangi zincir olduğunu sen seçersin', () => zincirSec(() => ana(null)), 'serit', 'zincir');
    s.dataset.bag = '1';
    return s;
  };
  function ana(yon = 'geri') {
    sus();
    kaydiBirak();
    if (acikSayfa) acikSayfa();
    if (!S.girdi) return karsila();
    if (!S.tek.birak || !Object.keys(S.sigara).length) return kurulum(1, undefined, yon || 'ileri');
    const b = bugun();
    const n = Kayit.kacinci(S, b);
    const bas = el('div', { class: 'bas', 'data-ev': b }, marka(25), el('span', { class: 'basSag' }, el('button', { type: 'button', class: 'basKonu', 'aria-label': `Kumbara: ${kumbaraYazi()}`, on: () => kumbara(), html: `${Dock.simge('kumbara', 30)}<span>${tl(Math.max(0, Kayit.biriken(S)))}</span>` }), el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Ayarlar', on: ayarlar, html: Dock.simge('ayar', 32) })));
    const kapali = S.uid && oturumBelli && !hesap && serit('Oturumun kapandı', 'Kaydın bu cihazda duruyor, hesabına gitmiyor', ayarlar, 'serit renk', 'kilit');
    const uyari = yazamadi && el('p', { class: 'uyari' }, 'Bu tarayıcı kayıt tutmaya izin vermiyor. Gizli sekmedeysen normal sekmede aç.');
    if (n < 0) {
      const kalanIs = HAZIRLIK.filter(([, bitti]) => !bitti());
      return goster(yon, bas,
        halka(Kayit.halka(S, b), String(-n), 'gün kaldı', { etiket: `Bırakma gününe ${-n} gün kaldı` }),
        el('div', { class: 'basBilgi' }, el('b', {}, 'Hazırlık'), el('span', {}, `Bırakma günü ${tarih(S.tek.birak.g)}`)),
        hazirlikListesi(),
        kalanIs.length ? dugme(kalanIs[0][0], kalanIs[0][2]) : el('p', { class: 'ortali' }, el('b', {}, 'Hazırsın.')),
        uyari,
        kapali,
        serit('Dalgayı dene', 'Bırakmadan önce bir kez gör', () => dalgaAc(true), 'serit', 'dalga'));
    }
    const d = Kayit.gunDurumu(S, b);
    const eksik = Kayit.unutulan(S, b);
    const bos = Kayit.bosGunler(S, b);
    const gunSatiri = d === null
      ? dugme('Bugün içmedim', () => (Dock.geceMi() && eksik && Kayit.fark(eksik, b) === 1 ? geceSor(b) : icmedim(b)), 'dugme bos')
      : el('button', { type: 'button', class: 'durum', on: () => gunSayfasi(b) }, el('span', { class: d ? 'kutucuk dolu' : 'kutucuk acik', html: d ? ikon('tik', 20) : '' }), el('div', {}, el('b', {}, d ? 'Bugün içmedin' : 'Bugün içtin'), el('span', {}, d ? 'Yarın yine buradayız' : 'Yarın yeni bir parça')), el('span', {}, 'Değiştir'));
    const sira = bedenSirada();
    goster(yon, bas,
      halka(Kayit.halka(S, b), `${n}.`, 'gün', { bugun: d === 1 ? Kayit.fark(Kayit.haftaBasi(S, b), b) : -1, etiket: `Bırakalı ${n}. gün` }),
      el('div', { class: 'yigin', style: 'margin-top:20px' }, dugme('Canım çekti', () => dalgaAc(false), 'dugme cekti'), gunSatiri),
      uyari,
      kapali,
      Kayit.geriDondu(S, b) && serit('Yeni bir gün seçelim mi?', 'Son üç gün içtin. Yeniden başlamak normal.', () => gunDegistir(), 'serit renk', 'takvim'),
      bos.length > 2 ? serit(`${bos.length} gün işaretlenmedi`, 'Hepsini tek seferde işaretle', () => topluIsaret(bos), 'serit renk', 'takvim') : eksik && serit(`${Kayit.fark(eksik, b) === 1 ? 'Dün' : `${haftaGunu(eksik)} günü`} işaretlenmedi`, 'İçtin mi, içmedin mi?', () => gunSayfasi(eksik), 'serit renk', 'takvim'),
      // Harita beş kayıttan önce bir şey söyleyemez, o zamana kadar yer kaplamaz
      Object.keys(S.istek).length >= 5
        ? el('div', { class: 'kareler' }, kare('Bedenim', sira < 0 ? 'Bütün aşamalar geçti' : `Sırada ${BEDEN_KISA[sira]}`, bedenim, 'nabiz'), kare('Zor anların', haritaYazi(), zorAnlar, 'dalga'))
        : serit('Bedenim', sira < 0 ? 'Bütün aşamalar geçti' : `Sırada ${BEDEN_KISA[sira]} var`, bedenim, 'serit', 'nabiz'),
      bagSor() && bagSatiri(),
      d !== 0 && el('div', { style: 'text-align:center;margin-top:auto;padding-top:12px' }, dugme('Sigara içtim', () => ictim(b), 'yazi')));
  }

  // ---- günün işareti ----
  function icmedim(g) {
    const ilk = Kayit.gunDurumu(S, g) !== 1;
    gunYaz(g, 1);
    if (g !== bugun()) return ana(null);
    const toplam = Kayit.temiz(S).length;
    const parca = Kayit.halka(S, g);
    const z = zincir();
    const yazi = el('span', {}, 'İşaretleniyor');
    const gunes = z && Dock.gunesKoy(z.id, g);
    const bagla = z
      ? el('div', { class: 'gunebakan', role: 'status' }, gunes ? el('i', { html: gunes.svg }) : el('img', { src: '../icon-192.png?v=3', alt: '' }), el('span', {}, el('b', {}, 'Direndim'), yazi, gunes && el('span', { class: 'kalan' }, gunes.yazi)))
      : bagSor() && dugme('Zincirine de işlensin', () => zincirSec(() => ana(null)), 'yazi', { style: 'margin-top:14px' });
    iceri(el('div', { class: 'bitti' },
      halka(parca, String(toplam), 'gün içmedin', { bugun: Kayit.fark(Kayit.haftaBasi(S, g), g), yeni: ilk ? Kayit.fark(Kayit.haftaBasi(S, g), g) : -1, sinif: 'genis' }),
      el('h1', {}, parca.every((d) => d === 1) ? 'Halkan kapandı.' : toplam > 1 ? 'Bugün de içmedin.' : 'Bugün içmedin.'),
      el('p', { style: 'font-size:calc(18px * var(--g-y1, 1));margin-top:8px' }, `Kumbarana ${tl(Kayit.gunluk(S, g))} girdi.`),
      bagla),
      el('div', { class: 'alt' }, dugme('Tamam', eve)));
    ekran.classList.add('renkli');
    if (z) {
      clearTimeout(bekleyenEsitleme);
      Promise.resolve(esitliyor).then(() => esitle()).then((oldu) => { yazi.textContent = oldu && !(g in S.bekleyen) ? 'Günebakan’da işaretlendi' : 'İnternet gelince Günebakan’da işaretlenecek'; });
    }
  }
  /** Gece yarısı geçti ve dün boş: "bugün" dünü de anlatabilir */
  function geceSor(b) {
    const dun = Kayit.ekle(b, -1);
    const kapat = sayfa('Hangi gün için?', el('h2', {}, 'Hangi gün için?'), el('p', {}, 'Gece yarısı geçti, içmediğin gün hangisi?'), el('div', { class: 'yigin' },
      dugme(`Dün, ${tarih(dun)} ${haftaGunu(dun)}`, () => { kapat(); icmedim(dun); }),
      dugme(`Bugün, ${tarih(b)} ${haftaGunu(b)}`, () => { kapat(); icmedim(b); }, 'dugme bos')));
  }
  /** Bugünü ya da unutulan günü düzeltme */
  function gunSayfasi(g) {
    const ad = g === bugun() ? 'Bugün' : Kayit.fark(g, bugun()) === 1 ? 'Dün' : `${tarih(g)} ${haftaGunu(g)}`;
    const d = Kayit.gunDurumu(S, g);
    const kapat = sayfa(ad, el('h2', {}, `${ad} içtin mi?`), el('div', { class: 'yigin' },
      d !== 1 && dugme('İçmedim', () => { kapat(); icmedim(g); }),
      d !== 0 && dugme('İçtim', () => { kapat(); ictim(g); }, 'dugme bos'),
      d !== null && dugme('İşareti kaldır', () => { gunYaz(g, null); kapat(); ana(null); }, 'dugme bos')));
  }
  /** Uygulama birkaç gün açılmadıysa: içilen günlere dokunulur, kalanlar içilmemiş sayılır */
  function topluIsaret(gunler) {
    const icti = new Set();
    const kaydet = dugme('Hiç içmedim', () => {
      gunler.forEach((g) => gunYaz(g, icti.has(g) ? 0 : 1));
      kapat();
      ana(null);
    });
    const liste = el('div', { class: 'gunler', role: 'group', 'aria-label': 'İçtiğin günler' }, gunler.map((g) => {
      const d = el('button', { type: 'button', class: 'cip', 'aria-pressed': 'false', on: () => {
        if (icti.has(g)) icti.delete(g);
        else icti.add(g);
        d.setAttribute('aria-pressed', String(icti.has(g)));
        kaydet.textContent = icti.size ? (icti.size === gunler.length ? 'Hepsinde içtim' : `${icti.size} gün içtim, kaydet`) : 'Hiç içmedim';
      } }, `${tarih(g)} ${KISA[utc(g).getUTCDay()]}`);
      return d;
    }));
    const kapat = sayfa('İşaretlenmeyen günler', el('h2', {}, 'Bu günlerde içtin mi?'), el('p', {}, 'İçtiğin günlere dokun. Dokunmadıkların içmediğin gün olarak işaretlenir.'), liste, kaydet);
  }
  function ictim(g) {
    let t = null;
    const etiket = el('label', { class: 'etiket', for: 'plan' }, 'Bir dahaki sefere ne yaparsın?');
    const plan = metinAlani('', 'Örneğin: önce dışarı çıkıp yürürüm', { id: 'plan' });
    const dunku = g !== bugun();
    const devam = dugme('Kaldığım yerden devam', () => {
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
    const kapat = sayfa('Sigara içtim', el('h2', {}, 'Bir sigara, sıfırdan başlamak değil.'),
      el('p', {}, temiz ? `İçmediğin ${temiz} gün yerinde, kumbaran da. ${dunku ? 'O günün' : 'Bugünün'} parçası boş kalır.` : 'Bırakmayı deneyen çok kişi bunu yaşar. Yarın yeni bir parça.'),
      el('b', { class: 'etiket' }, 'Ne oldu?'),
      cipler(null, (k, v) => { t = v ? k : null; plan.value = (t && S.zor[t] && S.zor[t].plan) || plan.value; }),
      etiket, plan,
      el('div', { class: 'yigin' }, devam, ara171()));
  }

  // ---- canım çekti ----
  const dalgaCizimi = (h) => {
    const G = Dock.DALGA_EN, YUK = Dock.DALGA_BOY, egri = (a, b) => Dock.dalgaEgrisi(a, b, h);
    let tara = '';
    for (let x = -260; x < 400; x += 20) tara += `M${x} ${YUK}L${x + YUK} 0`;
    const kutu = el('div', { class: 'dalga', html: `<svg viewBox="0 0 ${G} ${YUK}" preserveAspectRatio="none" aria-hidden="true"><defs><clipPath id="dc"><path d="M0 ${YUK}L${egri(0, G)}L${G} ${YUK}Z"/></clipPath><clipPath id="dg"><rect width="0" height="${YUK}"/></clipPath></defs><path d="M0 ${YUK}L${egri(0, G)}L${G} ${YUK}Z" fill="var(--tint)"/><g clip-path="url(#dg)"><g clip-path="url(#dc)"><path d="${tara}" stroke="var(--sea)" stroke-width="8"/></g></g><path d="M${egri(0, G)}" fill="none" stroke="var(--line)" stroke-width="5"/><g clip-path="url(#dg)"><path d="M${egri(0, G)}" fill="none" stroke="var(--ink)" stroke-width="7"/></g></svg><i></i>` });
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
    return el('div', { class: 'haftalar', role: 'img', 'aria-label': `Son ${l.length} haftada gelen dalgalar: ${l.map((x) => x.n).join(', ')}` },
      el('div', { class: 'sayilar' }, l.map((x) => el('b', {}, String(x.n)))),
      el('div', { html: `<svg viewBox="0 0 342 120" aria-hidden="true"><path d="${w.alan}" fill="var(--tint)"/><path d="${w.tara}" stroke="var(--sea)" stroke-width="3" stroke-linecap="round"/><path d="${w.cizgi}" fill="none" stroke="var(--ink)" stroke-width="5" stroke-linejoin="round"/></svg>` }),
      el('div', { class: 'uclar' }, el('span', { class: 'sola' }, `${tarih(l[0].hafta)} haftası`), el('span', { class: 'sola' }, 'bu hafta')));
  };
  function dalgaAc(prova) {
    sus();
    // Yarıda kalan dalga (sayfa kapanıp açıldıysa) kaldığı yerden sürer
    let w = !prova && S.dalga && Date.now() - S.dalga.t < Dock.DALGA_BEKLER ? S.dalga : { t: Date.now(), tur: Date.now(), n: 1 };
    const sakla = () => { if (!prova) { S.dalga = w; yaz(true); } };
    sakla();
    const [cizim, git] = dalgaCizimi(Dock.dalgaBoyu(w.n));
    const baslik = el('h2', { class: 'buyukBaslik', 'aria-live': 'polite', style: 'font-size:calc(29px * var(--g-y2, 1))' });
    const govde = el('p', { style: 'font-size:calc(17px * var(--g-y1, 1));margin-top:8px;min-height:4.3em' });
    const sure = el('p', { class: 'sure' });
    let evre = -1;
    // Dalganın ortasında kendi yazdığı neden, her dalgada sıradaki
    const n1 = nedenler();
    const nedeni = n1.length ? n1[(Object.keys(S.istek).length + w.n - 1) % n1.length][1].m : '';
    const SOZ = [
      ['Kal, izle.', 'İsteği bastırmaya çalışma. Ağzında mı, ellerinde mi, ona bak. Çoğu istek birkaç dakikada diner.'],
      ['İzle, geçiyor.', nedeni ? `“${nedeni}” Bunu bırakırken sen yazdın.` : 'Nefesini yavaşça ver. Şu an başka bir şey yapman gerekmiyor.'],
      ['Geçti mi?', 'Geçtiyse dokun. Sürüyorsa bir tur daha buradayız.'],
    ];
    if (w.n > 1) SOZ[0] = ['Yeni bir dalga.', w.n > 2 ? 'Yer değiştir, birini ara. 171 günün her saati açık.' : 'Bu kez yerini değiştir: kalk, su iç, biraz yürü.'];
    const cekme = () => {
      const p = (Date.now() - w.tur) / 1000 / DALGA;
      const dk = Math.floor((Date.now() - w.t) / 60e3);
      git(p);
      const e = p < 0.4 ? 0 : p < 1 ? 1 : 2;
      if (e !== evre) {
        evre = e;
        [baslik.textContent, govde.textContent] = SOZ[e];
      }
      const yazi = dk < 1 ? 'Az önce başladı' : `${dk} dakikadır buradasın`;
      if (sure.textContent !== yazi) sure.textContent = yazi;
    };
    const bitir = () => {
      const sn = Math.round((Date.now() - w.t) / 1000);
      if (prova) return provaBitti();
      gecti(sn);
    };
    const kapatDugmesi = el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Kapat', style: 'margin-left:auto', on: () => { S.dalga = null; yaz(true); eve(); }, html: ikon('kapat') });
    const icerik = [
      el('div', { class: 'ust', style: 'margin-left:0' }, el('h1', {}, prova ? 'Deneme' : 'Dalga'), kapatDugmesi),
      baslik, govde, cizim, sure,
      el('div', { class: 'koseler' },
        el('button', { type: 'button', class: 'kose', on: sesDinle, html: `${Dock.simge('mik', 28)}<span>Sesimi dinle</span>` }),
        el('button', { type: 'button', class: 'kose', on: nedenGoster, html: `${Dock.simge('kalp', 28)}<span>Nedenlerim</span>` }),
        el('button', { type: 'button', class: 'kose', on: yuruyus, html: `${Dock.simge('yuru', 28)}<span>Kısa yürüyüş</span>` }),
        ara171(w.n > 2 ? 'kose vur' : 'kose')),
      el('div', { class: 'alt', style: 'padding-top:12px;gap:2px' }, dugme('Geçti', bitir),
        dugme('Hâlâ sürüyor', () => { w = { ...w, tur: Date.now(), n: w.n + 1 }; sakla(); if (prova) return provaBitti(); dalgaAc(false); }, 'yazi')),
    ];
    iceri(...icerik);
    ekran.classList.add('renkli');
    cekme();
    const saat = setInterval(cekme, 200);
    birakirken = () => { clearInterval(saat); sus(); };
  }
  function provaBitti() {
    iceri(el('div', { class: 'bitti' }, el('span', { class: 'logo', style: 'width:150px;height:150px', html: logoCizim, 'aria-hidden': 'true' }), el('h1', {}, 'Böyle çalışıyor.'), el('p', { style: 'font-size:calc(18px * var(--g-y1, 1));margin-top:8px' }, 'Canın çektiğinde “Canım çekti”ye bas, istek dinene kadar burada kal.')), el('div', { class: 'alt' }, dugme('Tamam', eve)));
    ekran.classList.add('renkli');
  }
  function sesDinle() {
    if (!S.ses) {
      const kapat = sayfa('Sesim', el('h2', {}, 'Henüz bir ses bırakmadın'), el('p', {}, 'İstersen şimdi kendine birkaç söz söyle. Konuşmak da dalgayı geçirir.'), el('div', { class: 'yigin' }, dugme('Şimdi kaydet', () => { kapat(); sesim(() => dalgaAc(false)); })));
      return;
    }
    const d = el('p', { class: 'ortali', role: 'status' }, 'Çalıyor');
    sayfa('Sesim', el('h2', {}, 'Bunu kendine sen söyledin'), d, el('div', { class: 'yigin' }, dugme('Yeniden çal', () => calSoz(), 'dugme bos')));
    const calSoz = async () => {
      d.textContent = 'Çalıyor';
      d.textContent = (await kendimiCal()) ? 'Bitti' : 'Çalınamadı. Kaydı Ayarlar’dan yenileyebilirsin.';
    };
    calSoz();
  }
  function nedenGoster() {
    const n = nedenler();
    const p = planlar();
    sayfa('Nedenlerim', el('h2', {}, n.length ? 'Bu yüzden bırakıyorsun' : 'Nedenini hatırla'),
      n.length ? el('ul', { class: 'liste duz' }, n.map(([, x]) => el('li', {}, x.m))) : el('p', {}, 'Henüz yazmadın. Dalga geçince Ayarlar’dan ekleyebilirsin.'),
      p.length > 0 && [el('b', { class: 'etiket' }, 'Planın'), el('ul', { class: 'liste duz' }, p.map(([t, x]) => el('li', {}, el('span', {}, el('b', {}, `${TETIK[t][0]}: `), x))))]);
  }
  function yuruyus() {
    sayfa('Kısa yürüyüş', el('h2', {}, 'Kalk, 10 dakika yürü'), el('p', {}, 'Kısa hareket sigara isteğini azaltıyor, etkisi yürüyüşten sonra da bir süre sürüyor. Dışarı çıkamıyorsan evin içinde yürü ya da merdiven in.'), el('p', { class: 'sola', style: 'margin-top:10px' }, 'Telefonu cebine koy. Dönünce “Geçti”ye bas.'), el('div', { class: 'yigin' }, dugme('Çıkıyorum', () => acikSayfa && acikSayfa())));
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
    iceri(!hd && cizim, el('div', { class: 'orta' }, el('h1', { style: `font-size:calc(38px * var(--g-y2, 1));line-height:1.1;margin-top:${hd ? 44 : 24}px` }, 'Geçti.'), el('p', { style: 'font-size:calc(18px * var(--g-y1, 1));margin-top:6px' }, dk < 1 ? 'Bir dakikadan kısa sürdü.' : `${dk} dakika sürdü.`),
      hd && [hd, el('b', { style: 'display:block;margin-top:14px;font-size:calc(18px * var(--g-y1, 1))' }, gecen === hepsi.length ? `${gecen} dalganın hepsi geçti.` : `${hepsi.length} dalganın ${gecen} tanesi geçti.`), az && el('p', { style: 'margin-top:2px' }, az)],
      el('h2', { style: 'margin-top:26px;font-size:calc(19px * var(--g-y1, 1))' }, 'Ne çektirdi?'), cipler(null, (k, v) => { t = v ? k : null; tamam.textContent = t ? 'Kaydet' : 'Tamam'; })));
    const tamam = dugme('Tamam', bitir);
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
    const halkaSvg = `<svg class="hedef" viewBox="0 0 360 360" role="img" aria-label="${h ? `${tl(b)}, hedefin ${tl(h.tl)}` : `${tl(b)} birikti`}"><circle cx="180" cy="180" r="135" fill="none" stroke="var(--pale)" stroke-width="22"/>${h ? `<circle class="yol" cx="180" cy="180" r="135" fill="none" stroke="var(--sea)" stroke-width="22" stroke-linecap="round" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" transform="rotate(-90 180 180)"${oran > 0 ? '' : ' visibility="hidden"'}/>` : ''}<text x="180" y="${h ? 180 : 192}" text-anchor="middle" font-weight="900" font-size="${tl(b).length > 9 ? 44 : 54}" fill="var(--ink)">${tl(b)}</text>${h ? `<text x="180" y="218" text-anchor="middle" font-weight="600" font-size="25" fill="var(--mute)">hedefin ${tl(h.tl)}</text>` : ''}</svg>`;
    const kutu = el('div', { html: halkaSvg });
    const govde = [docklu(ust('Kumbara')), el('div', { class: 'orta' }, kutu,
      el('p', { class: 'ortali' }, h ? [el('b', {}, h.ad), el('br'), tam ? 'Hedefin hazır.' : v ? `Bu gidişle ${tarihte(v)}` : ''] : 'Biriken para neye gitsin?'),
      el('div', { class: 'kayitlar' },
        el('div', {}, el('span', {}, 'Günde biriken'), el('b', {}, tl(Kayit.gunluk(S, bugun())))),
        el('div', {}, el('span', {}, 'Paket fiyatı'), el('b', {}, tl(x.tl))),
        el('div', {}, el('span', {}, 'İçilmeyen sigara'), el('b', {}, Math.round(Kayit.icilmeyen(S)).toLocaleString('tr-TR'))),
        Object.entries(S.harcama).filter(([, y]) => y.tl > 0).sort((p, q) => (p[0] < q[0] ? -1 : 1)).map(([, y]) => el('div', {}, el('span', {}, `${y.ad}, ${tarih(y.g)}`), el('b', {}, `−${tl(y.tl)}`)))),
      el('p', { class: 'sola', style: 'margin-top:12px' }, 'Yalnızca “içmedim” dediğin günler sayılır.')),
      el('div', { class: 'alt' },
        tam ? dugme('Aldım', () => { koy('harcama', kimlik(), { ad: h.ad, tl: h.tl, g: bugun() }); koy('tek', 'hedef', { ad: '', tl: 0 }); kumbara(null); }) : dugme(h ? 'Hedefi değiştir' : 'Hedef koy', hedefSec, h ? 'dugme bos' : 'dugme'),
        dugme('Fiyatı güncelle', () => sigaraSayfasi(() => kumbara(null)), 'dugme bos')),
    ];
    if (yon) iceri(...govde);
    else goster(null, ...govde);
    const yol = kutu.querySelector('.yol');
    if (yol) requestAnimationFrame(() => requestAnimationFrame(() => yol.setAttribute('stroke-dashoffset', String(100 - Math.max(2, oran * 100)))));
  }
  function hedefSec() {
    const h = hedef();
    const ad = el('input', { class: 'alan', type: 'text', maxlength: '40', id: 'hedefAd', placeholder: 'Örneğin: hafta sonu gezisi', autocomplete: 'off' });
    ad.value = h ? h.ad : '';
    let t = h ? h.tl : 5000;
    const kapat = sayfa('Hedef', el('h2', {}, 'Biriken para neye gitsin?'), el('label', { class: 'gizliYazi', for: 'hedefAd' }, 'Hedefin adı'), ad, sayac('Ne kadar?', 'TL', t, { adim: 500, az: 50, cok: 999999 }, (v) => { t = v; }),
      el('div', { class: 'yigin' }, dugme('Kaydet', () => { koy('tek', 'hedef', { ad: ad.value.trim() || 'Hedefim', tl: t }); kapat(); kumbara(null); }), h && dugme('Hedefi kaldır', () => { koy('tek', 'hedef', { ad: '', tl: 0 }); kapat(); kumbara(null); }, 'dugme bos')));
    document.querySelector('.sayfa .say input').maxLength = 6;
  }
  function sigaraSayfasi(sonra) {
    const x = { ...Kayit.sigaraOl(S, bugun()) };
    const kapat = sayfa('Sigara fiyatı', el('h2', {}, 'Paket fiyatı değişti mi?'), el('p', { class: 'sola' }, 'Yeni fiyat bugünden başlar, eski günler aynı kalır.'),
      sayac('Bir paket', 'TL', x.tl, { adim: 5, az: 1, cok: 9999 }, (v) => { x.tl = v; }),
      sayac('Bırakmadan önce günde', 'adet', x.adet, { cok: 100 }, (v) => { x.adet = v; }),
      el('div', { class: 'yigin' }, dugme('Kaydet', () => {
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
    iceri(docklu(ust('Bedenim', `${gecenGun() + 1}. gün`)),
      el('p', { class: 'sola', style: 'margin-top:8px' }, `Süreler ${son === S.tek.birak.g ? 'bıraktığın günden' : 'son sigarandan'} sayılır. Bunlar ortalama, sende farklı olabilir.`),
      el('ol', { class: 'beden' }, BEDEN.map(([ne, yazi, kaynak], i) => el('li', { class: sira < 0 || i < sira ? 'oldu' : i === sira ? 'sirada' : '' }, el('i', { html: sira < 0 || i < sira ? ikon('tik', 18) : '', 'aria-hidden': 'true' }), el('div', {}, el('b', {}, ne), `${yazi} `, el('small', {}, kaynak))))),
      el('p', { class: 'sola' }, 'Sağlığınla ilgili sorularını hekimine sor.'),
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
      kare.push(el('em', {}, haftaGunu(h.gunler[i]).replace('Pazartesi', 'Pzt').replace('Cumartesi', 'Cmt').slice(0, 3)));
      r.forEach((v) => kare.push(el('u', { class: v > 1 ? 'iki2' : v ? 'bir' : '' })));
    });
    // Bildirimi açık olana anahtar, olmayana takvim dosyası
    const haberYeri = el('div', { style: 'margin-top:8px' });
    const haber = !!(S.tek.haber && S.tek.haber.d);
    const haberCiz = (acik) => {
      const onu = yeter && `${String(saat - 1).padStart(2, '0')}.45`;
      haberYeri.replaceChildren(...(S.uid && (haber || (acik && yeter))
        ? [Dock.ayarSatiri({ ad: 'zil', baslik: 'Önceden haber ver', not: yeter ? `Her gün ${onu}’te ${p.length ? 'planını hatırlatır' : 'bildirim gelir'}` : 'Bu hafta sakin, haber gelmez', acik: haber, on: (d) => koy('tek', 'haber', { d: d ? 1 : 0 }) })]
        : yeter ? [el('a', { class: 'serit', href: `hatirlat/${saat}.ics`, target: '_blank', rel: 'noopener' }, Dock.im('zil'), el('span', {}, el('b', {}, 'Önceden haber ver'), el('span', {}, `Takvimine her gün ${onu} hatırlatması ekler`)), el('span', { html: ikon('ileri', 22) }))] : []));
    };
    haberCiz(false);
    bildirimAcikMi().then(haberCiz, () => {});
    const hd = haftaDalgasi();
    // Son iki haftada uygulama da kullanıldıysa azalan istektir, kayıt değil
    const surdu = Kayit.temiz(S).filter((g) => Kayit.fark(g, bugun()) < 21).length >= 8;
    const azaldi = Dock.seyreldi(dalgaHaftalari(), surdu);
    iceri(docklu(ust('Zor anların', hd ? null : 'son 7 gün')),
      el('h2', { class: 'buyukBaslik' }, azaldi ? 'Dalgaların seyrekleşiyor.' : yeter ? `En çok ${DILIMLER[h.en]}${h.tetik && TETIK[h.tetik][1] ? `, çoğu ${TETIK[h.tetik][1]}` : ''}.` : Object.keys(S.istek).length >= 5 ? 'Son 7 gün sakin geçti.' : 'Haritan birkaç günde belirir.'),
      hd,
      hd && el('h2', { style: 'margin-top:22px' }, 'Son 7 gün'),
      el('p', { class: 'ana' }, h.toplam ? `${h.toplam} kez canın çekti, ${h.gecti} kez geçti.` : '“Canım çekti”ye her bastığında saati buraya işlenir.'),
      el('div', { class: 'harita', role: 'img', 'aria-label': h.toplam ? `Son yedi günde ${h.toplam} istek, en çok ${DILIMLER[h.en]}` : 'Henüz istek yok' }, kare),
      el('div', { class: 'anahtar', 'aria-hidden': 'true' }, el('u'), 'yok', el('u', { class: 'bir' }), '1', el('u', { class: 'iki2' }), '2 ve üstü'),
      haberYeri,
      el('h2', { style: 'margin-top:22px' }, 'Planın'),
      p.length ? el('ul', { class: 'liste duz', style: 'margin-top:8px' }, p.map(([t, x]) => el('li', {}, el('span', {}, el('b', {}, `${TETIK[t][0]}: `), x)))) : el('p', { class: 'sola' }, 'Henüz plan yazmadın.'),
      el('div', { class: 'alt' }, dugme(p.length ? 'Planı değiştir' : 'Plan yap', () => zorSec(zorAnlar), 'dugme bos')));
  }
  /** Zor anları seçme ve her birine plan yazma */
  function zorSec(sonra = eve) {
    const alanlar = el('div');
    const ciz = () => alanlar.replaceChildren(...zorlar().map((t) => {
      const a = metinAlani(S.zor[t].plan, 'Örneğin: kalkıp 10 dakika yürürüm', { id: `plan-${t}` });
      a.addEventListener('input', () => koy('zor', t, { sec: true, plan: a.value.trim() }));
      return el('div', {}, el('label', { class: 'etiket', for: `plan-${t}` }, `${TETIK[t][0]}: ne yaparsın?`), a);
    }));
    ciz();
    iceri(ust('Zor anların', null, sonra), el('div', { class: 'orta' }, el('h2', { class: 'buyukBaslik' }, 'Canın en çok ne zaman çekiyor?'), cipler(zorlar(), (k, v) => { koy('zor', k, { sec: v, plan: (S.zor[k] && S.zor[k].plan) || '' }); ciz(); }, true), alanlar), el('div', { class: 'alt' }, dugme('Tamam', sonra)));
  }

  // ---- nedenlerim ----
  function nedenlerim() {
    const kutu = el('ul', { class: 'liste' });
    // Silinenin yerinde "Geri al" durur, ekrandan çıkınca kaybolur
    const silinen = new Set();
    const satirlar = () => Object.entries(S.neden).filter(([k, n]) => n.m && (!n.sil || silinen.has(k))).sort((a, b) => (a[0] < b[0] ? -1 : 1));
    const ciz = (odak) => {
      kutu.replaceChildren(...satirlar().map(([k, n]) => (n.sil
        ? el('li', { class: 'geriAl' }, el('span', { role: 'status' }, 'Neden silindi'), dugme('Geri al', () => { silinen.delete(k); koy('neden', k, { m: n.m }); ciz(); }, 'kucuk', { 'data-k': k }))
        : el('li', {}, el('span', {}, n.m), el('button', { type: 'button', class: 'yuvarlak', 'aria-label': `${n.m} nedenini sil`, html: ikon('kapat', 20), on: () => { silinen.add(k); koy('neden', k, { m: n.m, sil: true }); ciz(k); } })))));
      if (odak) kutu.querySelector(`[data-k="${odak}"]`).focus({ preventScroll: true });
    };
    const alan = metinAlani('', 'Örneğin: merdiven çıkarken nefesim yetsin', { 'aria-label': 'Yeni neden' });
    const ekleDugme = dugme('Ekle', () => {
      const m = alan.value.trim();
      if (!m) return alan.focus();
      koy('neden', kimlik(), { m });
      alan.value = '';
      ciz();
    }, 'dugme bos', { style: 'margin-top:10px' });
    ciz();
    iceri(docklu(ust('Nedenlerin')), el('div', { class: 'orta' }, el('h2', { class: 'buyukBaslik' }, 'Neden bırakıyorsun?'), el('p', { class: 'ana' }, 'Canın çektiğinde bunları okursun.'), kutu, alan, ekleDugme),
      el('div', { class: 'alt' }, dugme('Tamam', () => { if (alan.value.trim()) ekleDugme.click(); eve(); })));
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
      mik.setAttribute('aria-label', S.ses ? 'Yeniden kaydet' : 'Kaydet');
      durum.textContent = S.ses ? 'Sesin hazır.' : silinen ? 'Kayıt silindi.' : 'Dokun ve konuş';
      altta.replaceChildren(...[
        S.ses && dugme('Dinle', async (e) => { const d = e.currentTarget; d.disabled = true; hata.textContent = (await kendimiCal()) ? '' : 'Kayıt çalınamadı.'; d.disabled = false; }, 'dugme bos'),
        S.ses && dugme('Sil', async () => { sus(); silinen = await sesGetir(); await sesSil(); S.ses = false; yaz(true); ciz(); }, 'yazi', { style: 'align-self:center' }),
        !S.ses && silinen && dugme('Geri al', async () => { try { await sesSakla(silinen); S.ses = true; silinen = null; yaz(true); ciz(); } catch (e) { hata.textContent = 'Kayıt geri alınamadı.'; } }, 'dugme bos'),
      ].filter(Boolean));
    };
    mik.addEventListener('click', () => {
      hata.textContent = '';
      kaydet(mik, {
        basladi: () => { mik.classList.add('acik'); mik.innerHTML = ikon('dur', 44); mik.setAttribute('aria-label', 'Kaydı bitir'); durum.textContent = 'Dinliyorum, bitince dokun'; altta.replaceChildren(); },
        bitince: async (blob) => {
          try {
            await sesSakla(blob);
            silinen = null;
            S.ses = true;
            yaz(true);
          } catch (e) {
            hata.textContent = 'Kayıt saklanamadı. Gizli sekmedeysen normal sekmede dene.';
          }
          ciz();
        },
        olmadi: () => { ciz(); hata.textContent = 'Mikrofon açılamadı. Tarayıcı ayarlarından izin verip yeniden dene.'; },
      });
    });
    ciz();
    iceri(ust('Sesin', null, sonra), el('div', { class: 'orta' }, el('h2', { class: 'buyukBaslik' }, 'Güçlü bir anında kendine ne söylersin?'), el('p', { class: 'ana' }, 'Canın çektiğinde bunu kendi sesinden dinlersin. En çok bir dakika.'), el('div', { class: 'mikKutu' }, mik), durum, hata, altta),
      el('div', { class: 'alt' }, el('p', { class: 'sessiz' }, 'Sesin yalnızca bu cihazda kalır.'), dugme('Tamam', sonra)));
    birakirken = () => { kaydiBirak(); sus(); };
  }

  // ---- destek ----
  function destek() {
    const hat = (b, y, tel) => el('a', { class: 'serit', href: `tel:${tel}` }, el('span', {}, el('b', {}, b), el('span', {}, y)), el('span', { html: Dock.simge('tel', 32) }));
    iceri(docklu(ust('Destek al')), el('div', { class: 'orta' },
      el('p', { class: 'ana' }, 'Hekimin uygun gördüğü ilaçlar bırakma şansını artırır. Bunlara tek başına başlama.'),
      hat('171’i ara', 'Sigara Bırakma Danışma Hattı, her gün 24 saat', '171'),
      hat('Poliklinik randevusu', '182’yi ara ya da MHRS’den al', '182'),
      el('h2', { style: 'margin-top:26px;font-size:calc(19px * var(--g-y1, 1))' }, 'Düzenli ilaç kullanıyor musun?'), ilacSorusu(Kayit.kacinci(S, bugun()) > 0),
      el('p', { class: 'sola', style: 'margin-top:14px' }, 'Cevabın kaydedilmez. Bu uygulama hekim yerine geçmez.')),
      el('div', { class: 'alt' }, dugme('Tamam', () => { if (!tek('destek').d) koy('tek', 'destek', { d: 1 }); eve(); })));
  }

  // ---- ayarlar ----
  function gunDegistir(sonra = () => ana(null)) {
    let k = { g: null, zaten: false };
    const kaydetD = dugme('Kaydet', () => { birakGunuYaz(k.g, k.zaten); kapat(); sonra(); });
    const kapat = sayfa('Bırakma günü', el('h2', {}, 'Bırakma günün'), el('p', { class: 'sola' }, 'İçmediğin günler ve kumbaran silinmez.'), gunSecici(S.tek.birak.g, (g, zaten) => { k = { g, zaten }; kaydetD.disabled = !g; }), el('div', { class: 'yigin' }, kaydetD));
  }
  function zincirSec(sonra) {
    if (!S.uid && !kaynak()) {
      const hata = el('p', { class: 'hata', role: 'status' });
      const g = dugme('Google ile giriş yap', () => { g.disabled = true; girisYap((oldu) => { g.disabled = false; if (oldu) { kapat0(); zincirSec(sonra); } else hata.textContent = hesapHata; }); });
      const kapat0 = sayfa('Günebakan', el('h2', {}, 'Önce giriş yap'), el('p', { class: 'sola' }, 'Zincirlerinin burada görünmesi için Günebakan’da kullandığın Google hesabıyla gir.'), el('div', { class: 'yigin' }, g), hata);
      return;
    }
    const kutu = el('div', { class: 'yigin' }, el('p', { class: 'sola' }, 'Zincirlerin getiriliyor'));
    const kapat = sayfa('Günebakan', el('h2', {}, 'Hangi zincir işaretlensin?'), kutu);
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
        l.length > 0 && el('p', { class: 'sola' }, 'İçmediğin günler o zincirde “Direndim” olarak işaretlenir.'),
        !l.length && el('p', { class: 'sola' }, zincirler ? 'Günebakan’da bırakma zincirin yok.' : hesapHata || 'Zincirler getirilemedi. İnternetini kontrol et.'),
        zincirler && !l.some((c) => c.id.startsWith('yan-gecer')) && dugme('Yeni Sigara zinciri aç', async () => {
          const B = kaynak();
          try {
            const yeni = { ...B.yeniZincir({ uygulama: 'gecer', ad: 'Sigara', birakma: true, hafta: 7, saat: '21:30', bas: tek('birak').g || bugun() }), id: Dock.yeniKimlik('gecer', zincirler) };
            await B.zincirAc(S.uid, yeni);
            bagla({ id: yeni.id, ad: yeni.name });
          } catch (e) { kutu.append(el('p', { class: 'hata' }, neden(e || {}))); }
        }, 'dugme bos'),
        zincir() ? dugme('Bağlantıyı kaldır', () => bagla(null), 'dugme bos') : bagSor() && dugme('Zincire işlenmesin', () => bagla(null), 'yazi', { style: 'align-self:center' }),
      ].filter(Boolean));
    };
    // Giriş yeni yapıldıysa hesap bağlantısı bir an sonra gelir
    const bekle = (n) => (kaynak() || n <= 0 ? Promise.resolve() : new Promise((ok) => setTimeout(ok, 150)).then(() => bekle(n - 1)));
    bekle(20).then(() => Promise.resolve(esitliyor)).then(() => esitle()).then(doldur);
  }
  /** Resim, ad soyad ve e-posta. Resim açılmazsa yerine güneş gelir */
  function kisiKarti() {
    const B = window.GecerBulut;
    if (!hesap || !B) return el('p', {}, 'Giriş yapıldı');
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
      const giris = dugme('Google ile giriş yap', () => {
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
            ? [kisiKarti(), el('p', { class: 'sola', style: 'margin-top:10px' }, 'Kaydın hesabında durur. Kendi sesin yalnızca bu cihazda kalır. Adını ve resmini Günebakan’dan değiştirirsin.'), dugme('Çıkış yap', cikis, 'kucuk')]
            : [el('b', {}, S.uid ? 'Oturumun kapandı' : 'Kaydın yalnızca bu cihazda'), el('p', {}, S.uid ? 'Girince buradaki kaydın hesabına gider.' : `${Dock.kayip()} Günebakan’da kullandığın hesapla girersen hesabında da durur.`), giris], hata),
          Dock.ayarSatiri({ ad: 'zincir', baslik: 'Günebakan zinciri', not: zincir() ? `“${zincir().ad}” zincirine işlenir` : 'Bağlı değil, dokunup seç', on: () => zincirSec(() => ciz(null)) }),
          Dock.ayarSatiri({ ad: 'takvim', baslik: 'Bırakma günü', not: `${tarih(S.tek.birak.g)} ${haftaGunu(S.tek.birak.g)}`, on: () => gunDegistir(() => ciz(null)) }),
          Dock.ayarSatiri({ ad: 'etiket', baslik: 'Sigara fiyatı', not: `Günde ${x.adet} adet, paketi ${tl(x.tl)}`, on: () => sigaraSayfasi(() => ciz(null)) }),
          Dock.ayarSatiri({ ad: 'kalp', baslik: 'Nedenlerim', not: nedenler().length ? `${nedenler().length} neden yazdın` : 'Neden bırakıyorsun?', on: nedenlerim }),
          Dock.ayarSatiri({ ad: 'dalga', baslik: 'Zor anlarım ve planım', not: zorlar().length ? zorlar().map((t) => TETIK[t][0]).join(', ') : 'Seçilmedi', on: () => zorSec() }),
          Dock.ayarSatiri({ ad: 'mik', baslik: 'Sesim', not: S.ses ? 'Kendine bıraktığın ses hazır' : 'Kendine bir ses bırak', on: () => sesim() }),
          Dock.ayarSatiri({ ad: 'tel', baslik: 'Destek al', not: '171, poliklinik ve ilaçlar', on: destek }),
          Dock.ayarSatiri({ ad: 'kilit', baslik: 'Gizlilik', not: 'Hangi bilgi nerede durur', href: '../gizlilik/' }),
          el('p', { class: 'sola', style: 'margin-top:14px' }, 'Bu uygulama hekim yerine geçmez.'),
        ),
      ];
      if (yon) iceri(...govde);
      else goster(null, ...govde);
    };
    const cikis = () => {
      const not = el('p', { class: 'hata', role: 'status' });
      const evet = dugme('Çıkış yap', async () => {
        evet.disabled = true;
        // Gönderilmemiş kayıt kaybolmasın: önce hesaba yazılır
        await Promise.resolve(esitliyor);
        if (!(await esitle())) {
          evet.disabled = false;
          not.textContent = 'Son kaydın hesabına gönderilemedi. İnternete bağlanıp yeniden dene.';
          return;
        }
        try {
          await window.GecerBulut.cikis();
        } catch (e) { /* oturum zaten kapalı olabilir */ }
        clearTimeout(bekleyenEsitleme);
        hesap = null;
        profil = null;
        zincirler = null;
        S = Kayit.bos();
        await sesSil();
        yaz(true);
        kapat();
        eve();
      });
      const kapat = sayfa('Çıkış yap', el('h2', {}, 'Çıkış yapılsın mı?'), el('p', { class: 'sola' }, `Günebakan’dan ve öteki yan uygulamalardan da çıkılır. Kaydın hesabında kalır, bu cihazdan silinir.${S.ses ? ' Kendi sesin yalnızca burada durduğu için kalıcı olarak silinir.' : ''}`), el('div', { class: 'yigin' }, evet, dugme('Vazgeç', () => kapat(), 'dugme bos')), not);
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
  logoCizim = document.getElementById('logo').innerHTML;
  S = oku();
  Dock.yedekAl(KEY, S, Kayit);
  ana(null);
  // Dalganın ortasında kapanıp açıldıysa doğrudan oraya döner
  // Günebakan'daki "Canım çekti" de doğrudan dalgayı açar (?dalga=1). Adres temizlenir ki yenileyince yeniden açılmasın
  const istendi = new URLSearchParams(location.search).has('dalga');
  if (istendi) history.replaceState(history.state, '', location.pathname);
  if (S.tek.birak && ((istendi && S.tek.birak.g <= bugun()) || (S.dalga && Date.now() - S.dalga.t < Dock.DALGA_BEKLER))) dalgaAc(false);
  esitle();
  bulutuAc();
  // Yeni sürüm gelince yalnızca ana ekranda ya da karşılamada, açık sayfa yokken tazelenir
  Dock.surumIzle('/gunebakan/gecer/', () => !!S && !document.querySelector('.perde') && !!ekran.querySelector('[data-ev], [data-karsila]'));
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('/gunebakan/gecer/sw.js').catch(() => {});
})();
