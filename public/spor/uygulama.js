/* Spor Yap: antrenman, setler ve gelişim. Kayıt cihazda durur, giriş yapılırsa Google hesabına da yazılır. */
(() => {
  'use strict';
  const { cogul, iki } = Dock;
  const AD = Dock.ADLAR.spor;
  const KEY = 'spor/v1';
  const ekran = document.getElementById('ekran');
  let S;
  let logoCizim = '';

  // ---- tarih ----
  const isoGun = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const bugun = () => isoGun(new Date());
  const utc = (g) => Date.parse(g + 'T00:00:00Z');
  const uzakGun = (g) => g.slice(0, 4) !== bugun().slice(0, 4) && Math.abs(Kayit.fark(bugun(), g)) >= 180;
  const tarih = (g) => `${Dock.gunYaz(utc(g))}${uzakGun(g) ? iki(` ${g.slice(0, 4)}`, `, ${g.slice(0, 4)}`) : ''}`;
  /** "4 Ocak Pazartesi" ya da "Monday, January 4" */
  const tamGun = (g) => { const ad = Dock.gunler()[(new Date(utc(g)).getUTCDay() + 6) % 7]; return iki(`${tarih(g)} ${ad}`, `${ad}, ${tarih(g)}`); };
  /** "22 Ocak’ta" ya da "on January 22" */
  const tarihte = (g) => (uzakGun(g) ? iki(`${tarih(g)} günü`, `on ${tarih(g)}`) : Dock.gundeYaz(utc(g)));
  const gunAdi = (g) => (g === bugun() ? iki('Bugün', 'Today') : Kayit.fark(g, bugun()) === 1 ? iki('Dün', 'Yesterday') : tarih(g));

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
  /** yalniz: hesaba gitmeyecek değişiklik (süren antrenman gibi) */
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
  const degistir = (alan, k, v) => koy(alan, k, { ...S[alan][k], ...v });
  const tek = (k) => S.tek[k] || {};
  const zincir = () => (tek('zincir').id ? tek('zincir') : null);
  /** Kaydı eklenen ya da silinen günün işareti Günebakan'a gider */
  const gunGonder = (g) => {
    if (S.gun[g] && S.gun[g].d !== null) S.gun[g] = { d: null, z: Date.now() };
    if (zincir()) S.bekleyen[g] = Kayit.gunDurumu(S, g) === 1 ? 1 : 0;
    if (g === bugun() && Kayit.gunDurumu(S, g) !== 1) Dock.gunesSil();
  };
  const kimlik = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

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
    oynat: '<path d="M8 5.500v13l10-6.500z" fill="currentColor"/>',
    tik: '<path class="tik" pathLength="1" d="M5.500 12.500l4.200 4.200L18.500 7.500"/>',
    arti: '<path d="M12 5.500v13M5.500 12h13"/>',
    eksi: '<path d="M5.500 12h13"/>',
  };
  /** Yalın işaretler. Anlam taşıyan simgeyi Dock.simge ve Dock.im çizer (ortak/simge.js) */
  const ikon = (k, z = 24) => `<svg class="ik" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IKON[k]}</svg>`;
  const dugme = (yazi, on, sinif = 'dugme', attrs = {}) => el('button', { class: sinif, type: 'button', on, ...attrs }, yazi);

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
    Dock.dockKoy(dockta ? { aktif: 'bugun', uygulama: 'spor' } : null);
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
  /** Uzun ad başlıkta küçülür, ekranı doldurmaz. kapat: geri oku yerine çarpı */
  const ust = (yazi, sag, geri = eve, kapat = null) => el('div', { class: 'ust' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': kapat || iki('Geri', 'Back'), on: geri, html: ikon(kapat ? 'kapat' : 'geri', 26) }), el('h1', { class: yazi.length > 24 ? 'uzun' : null }, yazi), sag && el('span', {}, sag));
  /** Silinenin yerinde durur: ekrandan çıkana kadar geri alınabilir */
  const geriAl = (yazi, on) => el('div', { class: 'geriAl' }, el('span', { role: 'status' }, yazi), dugme(iki('Geri al', 'Undo'), on, 'kucuk'));
  const serit = (baslik, yazi, on, sinif = 'serit', ad = null) => el('button', { type: 'button', class: sinif, on }, ad && Dock.im(ad), el('span', {}, el('b', {}, baslik), el('span', {}, yazi)), el('span', { html: ikon('ileri', 22) }));
  /** Haftanın halkası, çizimi ortak/halka.js. parca: 1 yapıldı. sirada: sıradaki parça, kor durur */
  const halka = (parca, sayi, alt, { sirada = -1, yeni = -1, sinif = '', etiket = '' } = {}) =>
    el('div', { class: `halka ${sinif}${parca.length && parca.every((d) => d === 1) ? ' tam' : ''}`, role: 'img', 'aria-label': etiket || `${sayi} ${alt}` }, el('div', { html: Dock.halkaSvg(parca, { sirada, yeni }) }), el('div', { class: 'sayi', 'aria-hidden': 'true' }, el('b', {}, sayi), el('span', {}, alt)));
  let no = 0;
  /** Eksi, yazılabilen sayı ve artı. adim, az ve cok ekrandaki birimdedir */
  const adimla = ({ ad, birim, adim = 1, az = 1, cok = 999, ondalik = false, yaz: yazi = Kayit.sayiYaz, oku: okunan = null, sinif = 'sy' }, deger, degisti) => {
    const id = `s-${++no}`;
    let v = deger;
    const kutu = el('input', { id, type: 'text', inputmode: ondalik ? 'decimal' : 'numeric', autocomplete: 'off', maxlength: '6', 'aria-label': `${ad}${birim ? `, ${birim}` : ''}` });
    const eksi = el('button', { type: 'button', 'aria-label': iki(`${ad} azalt`, `Decrease: ${ad}`), html: ikon('eksi', 26) });
    const arti = el('button', { type: 'button', 'aria-label': iki(`${ad} artır`, `Increase: ${ad}`), html: ikon('arti', 26) });
    const koyv = (x, elle) => {
      v = Math.max(az, Math.min(cok, Math.round(x * 100) / 100));
      if (!elle) kutu.value = yazi(v);
      kutu.style.width = `${Math.max(1, kutu.value.replace(/[.,:]/g, '').length + (/[.,:]/.test(kutu.value) ? 0.45 : 0)) + 0.25}ch`;
      eksi.disabled = v <= az;
      arti.disabled = v >= cok;
    };
    const git = (x, elle) => { koyv(x, elle); degisti(v); };
    eksi.addEventListener('click', () => git(v - adim));
    arti.addEventListener('click', () => git(v + adim));
    kutu.addEventListener('focus', () => kutu.select());
    kutu.addEventListener('input', () => {
      kutu.value = kutu.value.replace(ondalik ? /[^\d.,]/g : okunan ? /[^\d:]/g : /\D/g, '');
      const n = okunan ? okunan(kutu.value) : Number(kutu.value.replace(',', '.'));
      if (Number.isFinite(n)) git(n || az, true);
    });
    kutu.addEventListener('blur', () => koyv(v));
    kutu.addEventListener('keydown', (e) => e.key === 'Enter' && kutu.blur());
    koyv(v);
    return el('div', { class: sinif }, eksi, el('label', { for: id }, kutu, birim && el('small', {}, birim)), arti);
  };
  const metinAlani = (deger, ipucu, attrs = {}) => {
    const a = el('textarea', { class: 'alan', rows: '2', maxlength: '400', placeholder: ipucu, ...attrs });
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
  const kaynak = () => (S.uid ? (hesap && S.uid === hesap.uid && window.SporBulut) || null : hesap ? null : Dock.yerel('spor'));
  /** Zincire işlensin mi, daha seçilmedi */
  const bagSor = () => !S.tek.zincir && !!Kayit.seanslar(S).length && !!kaynak();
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
      const karar = Dock.bagKarari({ uygulama: 'spor', zincirler, ozet: uzak.ozet, z: tek('zincir').z, secildi: !!S.tek.zincir });
      if (karar) {
        const ayni = zincir() && karar.zincir && zincir().id === karar.zincir.id;
        S.tek.zincir = { ...(karar.zincir ? { id: karar.zincir.id, ad: karar.zincir.name } : { id: '', ad: '' }), z: karar.z };
        if (!ayni) {
          S.bekleyen = karar.zincir ? Object.fromEntries(Kayit.isaretliGunler(S).map((g) => [g, 1])) : {};
          S.bilinen = null;
        }
      }
      const z = zincir() && zincirler.find((c) => c.id === zincir().id);
      const ilk = Kayit.isaretliGunler(S)[0];
      if (z && ilk < z.start && Dock.kendiZinciri('spor', z)) {
        await B.baslat(uid, z.id, ilk);
        z.start = ilk;
      }
      if (z) {
        // Halka burada da oradaki hedefle çizilir
        const t = B.zincirBilgisi(z, bugun());
        const { z: _z, ...simdi } = zincir();
        if (!Kayit.ayni(t, simdi)) S.tek.zincir = { ...t, z: Date.now() };
        const al = B.gelenler({ zincir: z, bilinen: S.bilinen, bekleyen: S.bekleyen, kendi: (g) => Kayit.gunDurumu(S, g), bas: z.start, bugun: bugun() });
        // Oradan kalkan işaret, antrenman kaydını silmez
        for (const g of Object.keys(al)) S.gun[g] = { d: al[g] === 1 ? 1 : Object.values(S.seans).some((x) => !x.sil && x.g === g) ? 0 : null, z: Date.now() };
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
    const B = window.SporBulut;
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
      if (S.uid) S = Kayit.bos();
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
      window.SporBulut = window.BulutKur('spor');
      window.SporBulut.dinle(hesabaBaglan);
      window.SporBulut.donus.then((d) => d && donusBitti(), donusBitti);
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

  // ---- çizimler ----
  /** Gelişim çizgisi: sayılar eşit aralıkla, ucunda bugünkü nokta. dolu: altı da ışır (hareketin kendi ekranı) */
  const cizgi = (l, en, boy, dolu) => {
    const [a, b] = [Math.min(...l), Math.max(...l)];
    const pay = dolu ? 9 : 7;
    const n = l.map((v, i) => [l.length < 2 ? en - pay : pay + (i * (en - 2 * pay)) / (l.length - 1), b === a ? boy / 2 : boy - pay - ((v - a) * (boy - 2 * pay)) / (b - a)].map((x) => x.toFixed(1)));
    const yol = n.map((x) => x.join(' ')).join('L');
    const son = n[n.length - 1];
    return `<svg viewBox="0 0 ${en} ${boy}" ${dolu ? '' : `width="${en}" height="${boy}" `}fill="none" aria-hidden="true">${dolu && l.length > 1 ? `<path d="M${n[0][0]} ${boy}L${yol}L${son[0]} ${boy}Z" fill="var(--sea)" opacity=".16"/>` : ''}<path d="M${yol}" stroke="var(--sea)" stroke-width="${dolu ? 4.5 : 4}" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${son[0]}" cy="${son[1]}" r="${dolu ? 8 : 6.5}" fill="var(--g-acik)"/></svg>`;
  };
  /** Önden ve arkadan vücut (vucut.js). Ekran okuyucuya çalışan yerler söylenir */
  const vucut = (duzey, sinif, { canli, sec, dokun, etiket } = {}) => {
    const l = Hareketler.KASLAR.filter((k) => duzey[k]).map(Hareketler.kasAdi);
    const kutu = el('div', { class: `vucut ${sinif}`, role: dokun ? 'group' : 'img', 'aria-label': l.length ? iki(`Çalışan yerler: ${l.join(', ')}`, `Muscles worked: ${l.join(', ')}`) : iki('Bu hafta daha çalışan yer yok', 'No muscles worked yet') }, ['on', 'arka'].map((t) => el('div', { 'data-yuz': t, html: Vucut.ciz(t, duzey, { canli, sec, etiket }) })));
    if (!dokun) return kutu;
    kutu.addEventListener('click', (e) => {
      const yuz = e.target.closest('[data-yuz]');
      if (!yuz) return;
      const r = yuz.querySelector('.govde').getBoundingClientRect();
      // Klavyeyle basılınca konum gelmez, odaktaki yer sayılır
      const k = e.detail === 0 && e.target.dataset.kas ? e.target.dataset.kas : Vucut.bul(yuz.dataset.yuz, 12 + ((e.clientX - r.left) * 176) / r.width, ((e.clientY - r.top) * 436) / r.height);
      if (k) dokun(k);
    });
    kutu.addEventListener('keydown', (e) => {
      const k = e.target.dataset && e.target.dataset.kas;
      if (!k || (e.key !== 'Enter' && e.key !== ' ')) return;
      e.preventDefault();
      dokun(k, e.target.closest('[data-yuz]').dataset.yuz);
    });
    return kutu;
  };
  const sureMetni = (sn) => (sn < 60 ? iki(`${sn} saniye`, cogul(sn, 'second')) : sn % 60 ? iki(`${Kayit.saat(sn)} dakika`, `${Kayit.saat(sn)} minutes`) : iki(`${sn / 60} dakika`, cogul(sn / 60, 'minute')));
  const dkMetni = (dk) => iki(`${dk} dakika`, cogul(dk, 'minute'));
  const setMetni = (n) => iki(`${n} set`, cogul(n, 'set'));
  const TUR = { a: iki('Ağırlık ve tekrar', 'Weight and reps'), t: iki('Yalnızca tekrar', 'Reps only'), s: iki('Süre', 'Time') };
  const TUR_IM = { a: 'halter', t: 'basa', s: 'saat' };
  const ayar = () => ({ dinlen: Kayit.DINLEN, ses: 1, ekran: 1, birim: 'kg', ...S.tek.ayar });
  const agirlikBirimi = () => Kayit.birim(S);

  // ---- ana ekran ----
  const halkaCiz = (ek = {}) => {
    const h = Kayit.halka(S, bugun());
    // Ortada bütün günler durur ki pazartesi sıfıra dönmesin. Haftanın sayısını halkanın parçaları söyler
    const t = Kayit.isaretliGunler(S).length;
    const alt = t ? iki('gün yaptın', t === 1 ? 'day done' : 'days done') : iki('antrenmanın', 'workout');
    return halka(Array.from({ length: h.hedef }, (_, i) => (i < h.dolu ? 1 : null)), t ? String(t) : iki('İlk', 'First'), alt, { sirada: Kayit.basladi(S, bugun()) ? Dock.siradaki(h, Kayit.fark(Kayit.pazartesi(bugun()), bugun())) : -1, etiket: iki(`Toplam ${t} gün. Bu hafta ${h.n} gün yaptın, ${h.hedef ? `hedefin ${h.hedef} gün` : 'zincirin dinleniyor'}`, `${cogul(t, 'day')} in total. ${cogul(h.n, 'day')} done this week, ${h.hedef ? `your goal is ${cogul(h.hedef, 'day')}` : 'your chain is resting'}`), ...ek });
  };
  /** Halkanın altında yalnızca gerektiği gün duran satır (ortak/bosgun.js) */
  const bosSatir = () => {
    const h = Kayit.halka(S, bugun());
    const y = zincir() && Dock.haftaSozu({ gunler: h.gunler, hedef: h.hedef, bugun: Kayit.fark(Kayit.pazartesi(bugun()), bugun()) });
    return y && el('p', { class: 'bosGun', role: 'status' }, y);
  };
  const haftaHalka = () => {
    const h = Kayit.halka(S, bugun());
    return kHalka(Array.from({ length: h.hedef }, (_, i) => (i < h.dolu ? 1 : null)), Kayit.basladi(S, bugun()) ? Dock.siradaki(h, Kayit.fark(Kayit.pazartesi(bugun()), bugun())) : -1, iki(`Bu hafta ${h.n} gün yaptın, ${h.hedef ? `hedefin ${h.hedef} gün` : 'zincirin dinleniyor'}`, `${cogul(h.n, 'day')} done this week, ${h.hedef ? `your goal is ${cogul(h.hedef, 'day')}` : 'your chain is resting'}`));
  };
  /** Ana ekranın başı: bu hafta çalışan yerler yanar, sıradaki günün çalıştıracakları kor durur. Dokununca Gelişim açılır */
  const haftaVucudu = (gun) => {
    const d = {};
    for (const x of Kayit.haftaSeanslari(S, bugun())) for (const [k, z] of Object.entries(x.spor ? Object.fromEntries(Hareketler.sporKas(x.spor).map((y) => [y, 2])) : Kayit.seansKaslari(S, x.id))) d[k] = Math.max(d[k] || 0, z > 1 ? 3 : 2);
    if (gun && gun.id && Kayit.kurulu(gun)) for (const [k, z] of Object.entries(Kayit.planKaslari(S, [gun]))) if (z > 1 && !d[k]) d[k] = 1;
    const v = vucut(d, 'bas1');
    return el('button', { type: 'button', class: 'vucutD', 'aria-label': iki(`${v.getAttribute('aria-label')}. Gelişimi aç`, `${v.getAttribute('aria-label')}. Open progress`), on: () => gelisim() }, v);
  };
  const bagSatiri = () => {
    const s = serit(iki('Zincirine de işlensin mi?', 'Mark your chain too?'), iki('Zincirini sen seçersin', 'You choose the chain'), () => zincirSec(() => ana(null)), 'serit', 'zincir');
    s.dataset.bag = '1';
    return s;
  };
  /** Son yapılan: dünse ve bugünse öyle söyler */
  const sonSerit = () => {
    const x = Kayit.sonSeans(S);
    if (!x) return null;
    const f = Kayit.fark(x.g, bugun());
    const ne = x.spor ? Kayit.sporAdi(x) : setMetni(Kayit.setSayisi(x));
    const ad = f === 0 ? (x.spor ? iki('Bugün', 'Today') : iki('Bugünkü antrenman', 'Today’s workout')) : f === 1 ? (x.spor ? iki('Dün', 'Yesterday') : iki('Dünkü antrenman', 'Yesterday’s workout')) : iki('Geçen sefer', 'Last time');
    return serit(ad, [f > 1 && tarih(x.g), x.spor && ne, dkMetni(x.dk), f < 2 && !x.spor && ne].filter(Boolean).join(', '), () => seansSayfasi(x.id), 'serit', 'takvim');
  };
  /** Programın günleri: yapılan yanar, sıradaki kremdir. Dokununca o gün sıraya geçer, boşsa kurulur */
  const gunCipleri = (sira) => {
    const l = Kayit.haftaProgrami(S, bugun());
    if (l.length < 2) return null;
    const dar = l.length > 4;
    const kisa = (g) => { const i = (new Date(utc(g)).getUTCDay() + 6) % 7; return l.length > 3 ? Dock.gunler()[i].slice(0, 3) : Dock.gunler()[i]; };
    return el('div', { class: dar ? 'gunler dar' : 'gunler', role: 'group', 'aria-label': iki('Programın günleri', 'Days in your program') }, l.map((p) => {
      const simdi = !!sira && sira.no === p.no;
      const suren = !!S.acik && simdi;
      const alt = suren ? iki('Sürüyor', 'Now') : p.yapilan ? kisa(p.yapilan) : simdi ? iki('Sırada', 'Next') : !Kayit.kurulu(p) ? iki('Boş', 'Empty') : dar ? '\u00a0' : iki('Sonra', 'Later');
      const ad = Kayit.gunNo(p.no);
      return el('button', { type: 'button', class: `gunD${p.yapilan ? ' oldu' : ''}${simdi ? ' simdi' : ''}`, 'aria-label': `${ad}, ${suren || !p.yapilan ? alt : iki(`${Dock.gunler()[(new Date(utc(p.yapilan)).getUTCDay() + 6) % 7]} yapıldı`, `done on ${Dock.gunler()[(new Date(utc(p.yapilan)).getUTCDay() + 6) % 7]}`)}`, 'aria-pressed': String(simdi), on: () => {
        if (suren) return antrenman();
        if (S.acik || simdi || !Kayit.kurulu(p)) return gunSayfasi(p.no, { don: eve });
        koy('tek', 'secili', { id: p.id });
        ana(null);
      } }, el('b', {}, p.yapilan && el('i', { html: ikon('tik', 16) }), dar ? String(p.no) : ad), el('span', {}, dar && simdi && !p.yapilan ? '\u00a0' : alt));
    }));
  };
  function ana(yon = 'geri') {
    if (acikSayfa) acikSayfa();
    if (!S.girdi) return ilkAcilis(yon);
    const b = bugun();
    const bas = el('div', { class: 'bas', 'data-ev': b }, marka(haftaHalka()), el('span', { class: 'basSag' }, el('button', { type: 'button', class: 'basKonu', 'aria-label': iki('Gelişim', 'Progress'), on: () => gelisim() }, iki('Gelişim', 'Progress')), el('button', { type: 'button', class: 'yuvarlak', 'aria-label': iki('Ayarlar', 'Settings'), on: ayarlar, html: Dock.simge('ayar', 28) })));
    const kapali = S.uid && oturumBelli && !hesap && serit(iki('Oturumun kapandı', 'You’ve been signed out'), iki('Kaydın yalnızca bu cihazda', 'Kept only on this device'), ayarlar, 'serit renk', 'kilit');
    const uyari = yazamadi && el('p', { class: 'uyari' }, iki('Bu tarayıcı kayıt tutmaya izin vermiyor. Gizli sekmedeysen normal sekmede aç.', 'This browser doesn’t allow saving data. If you’re in a private tab, open it in a normal one.'));
    const baska = dugme(iki('Başka bir spor yaptım', 'I did another sport'), () => baskaSpor(), 'dugme bos');
    const son = [uyari, kapali, bagSor() && bagSatiri(), sonSerit()];
    const gun = S.acik ? Kayit.planlar(S).find((x) => x.id === S.acik.p) || null : Kayit.siradaki(S);
    const bos = !S.acik && !Kayit.kurulu(gun);
    const oldu = !S.acik && Kayit.gunDurumu(S, b) === 1;
    const dinlen = !S.acik && !oldu && Kayit.gunDurumu(S, Kayit.ekle(b, -1)) === 1;
    const say = S.acik && Kayit.acikSay(S.acik);
    const ad = S.acik ? Kayit.planAdi(S, S.acik.p) : gun.ad || Kayit.gunNo(gun.no);
    const not = !S.acik && gun.id && Kayit.seanslar(S).filter((x) => x.p === gun.id && !x.spor).pop();
    const ne = say ? iki(`${say.n} setin ${say.y} tanesi yapıldı`, `${say.y} of ${say.n} sets done`)
      : !bos ? (gun.spor ? gunSporu(gun) : gun.h.map((k) => Kayit.hareket(S, k).ad).join(', '))
        : Kayit.seanslar(S).length || Kayit.planlar(S).some(Kayit.kurulu) ? iki('Bu gün daha boş. Hareketlerini yaparken ekle ya da önceden kur.', 'This day is still empty. Add exercises as you do them, or set it up first.')
          : iki('Hareketlerini yaparken ekle ya da önceden kur. Sonraki sefer aynısı hazır gelir.', 'Add exercises as you do them, or set them up first. Next time the same ones are ready.');
    const sinif = dinlen || oldu ? 'dugme bos' : 'dugme cekti';
    const asil = S.acik ? dugme(iki('Antrenmana dön', 'Back to the workout'), () => antrenman(), 'dugme cekti')
      : bos ? dugme(iki('İlk hareketi ekle', 'Add the first exercise'), () => hareketEkle(gun, { don: eve, sonra: (k, kim) => { basla(kim, k); } }), sinif)
        : gun.spor ? dugme(iki('Yaptım', 'I did it'), () => baskaSpor(gun), sinif) : dugme(iki('Başla', 'Start'), () => basla(gun.id), sinif);
    goster(yon, bas, haftaVucudu(gun), dinlen ? el('p', { class: 'bosGun', role: 'status' }, iki('Dün yaptın, bugün dinlenebilirsin.', 'You worked out yesterday, you can rest today.')) : bosSatir(),
      gunCipleri(gun),
      el('div', { class: 'sirada' }, el('h2', {}, dinlen || oldu ? iki(`Sırada ${ad}`, `Next: ${ad}`) : ad), dugme(iki('Programın', 'Your program'), () => programSayfasi(), 'yazi')),
      (say || bos || gun.spor) && el('p', { class: 'sola' }, ne),
      not && not.not && el('p', { class: 'gecen' }, iki('Geçen sefer: ', 'Last time:\u00a0'), el('b', {}, not.not)),
      el('div', { class: 'yigin', style: 'margin-top:16px' }, asil, !S.acik && baska),
      // Hareketler düğmenin altındadır: Başla kaydırmadan görünsün
      !say && !bos && !gun.spor && el('ol', { class: 'kutuListe' }, gun.h.map((k, i) => el('li', {}, el('i', {}, String(i + 1)), el('span', {}, el('b', {}, Kayit.hareket(S, k).ad), el('span', {}, [setMetni(Kayit.hareket(S, k).set), kasYazi(k).toLocaleLowerCase(iki('tr', 'en'))].filter(Boolean).join(', ')))))),
      son);
  }
  const gunSporu = (p) => Kayit.sporAdi({ spor: p.spor, ad: p.sporAd });

  // ---- hareket ekleme ----
  /** Kişinin eklediği hareket neresini çalıştırıyor: vücuda ya da ada dokunulur. Boş da bırakılır, o zaman çizimde görünmez */
  const kasSor = (ad, secili, yazi, sonra) => {
    const sec = new Set(Hareketler.ayir(secili).ana);
    const yer = el('div', {});
    const cipler = el('div', { class: 'cipler sik', role: 'group', 'aria-label': iki('Çalışan yerler', 'Muscles worked') });
    const ciz = () => {
      yer.replaceChildren(vucut(Object.fromEntries([...sec].map((k) => [k, 2])), 'orta2', { dokun: degis }));
      for (const c of cipler.children) c.setAttribute('aria-pressed', String(sec.has(c.dataset.yer)));
    };
    const degis = (k) => { if (!sec.delete(k)) sec.add(k); ciz(); };
    cipler.append(...Hareketler.KASLAR.map((k) => dugme(Hareketler.kasAdi(k), () => degis(k), 'cip', { 'data-yer': k })));
    ciz();
    const kapat = sayfa(ad, el('h2', {}, iki('Nereyi çalıştırıyor?', 'What does it work?')), yer, cipler, el('div', { class: 'yigin' }, dugme(yazi, () => { kapat(); sonra(Hareketler.KASLAR.filter((k) => sec.has(k)).join(' ')); })));
  };
  /** Arama kutusu boşken gösterilenler */
  const COK = ['squat', 'bench', 'kurek', 'omuzpres', 'onsirt', 'bacakpres', 'sinav', 'plank'];
  /** Günün kaydı yoksa açılır, öncekiler de açılır ki sırası kaymasın. Günün kimliğini verir */
  const gunAc = (no) => {
    for (const { id, s } of Kayit.acilacak(S, no)) koy('plan', id, { h: '', s });
    return Kayit.gun(S, no).id;
  };
  /** gun: programın hangi günü { id, no }. sonra(hareket, günün kimliği) */
  /** Hareketin çalıştırdığı yerler: önce asıl, sonra yardımcı */
  const kasYazi = (id) => { const { ana, yan } = Kayit.kaslari(S, id); return [...ana, ...yan].slice(0, 3).map((k, i) => (i ? Hareketler.kasAdi(k).toLocaleLowerCase(iki('tr', 'en')) : Hareketler.kasAdi(k))).join(', '); };
  function hareketEkle(gun, { don, sonra, kas = null }) {
    const p = gun.id;
    const plan = p && Kayit.planlar(S).find((x) => x.id === p);
    const var_ = new Set([...(plan ? plan.h : []), ...(S.acik && S.acik.p === p ? S.acik.h.map((x) => x.k) : [])]);
    const sonuc = el('div', { class: 'sonuclar' });
    const elle = el('div', {});
    const kutu = el('input', { type: 'search', class: 'araKutu', placeholder: iki('Hareketin adı', 'Exercise name'), 'aria-label': iki('Hareket ara', 'Search for an exercise'), autocomplete: 'off', enterkeyhint: 'search', maxlength: '40' });
    const ekle = (k) => {
      const kim = plan ? p : gunAc(gun.no || Kayit.planlar(S).length + 1);
      const h = plan ? plan.h : Kayit.planlar(S).find((x) => x.id === kim).h;
      if (!h.includes(k)) degistir('plan', kim, { h: [...h, k].join(' '), spor: '' });
      sonra(k, kim);
    };
    const satir = (h) => {
      const oldu = var_.has(h.id);
      return el('button', { type: 'button', class: 'serit', disabled: oldu, on: () => ekle(h.id) }, Dock.im(TUR_IM[h.tur]), el('span', {}, el('b', {}, h.ad), el('span', {}, oldu ? iki('Bu günde var', 'Already in this day') : kasYazi(h.id) || TUR[h.tur])), el('span', { html: ikon(oldu ? 'tik' : 'arti', 22) }));
    };
    const suz = el('div', { class: 'cipler kaydirC', role: 'group', 'aria-label': iki('Bölge', 'Area') }, Hareketler.BUYUK.map((k) => dugme(Hareketler.kasAdi(k), (e) => { kas = kas === k ? null : k; kutu.value = ''; [...suz.children].forEach((c) => c.setAttribute('aria-pressed', String(c === e.currentTarget && !!kas))); ciz(); }, 'cip', { 'aria-pressed': String(k === kas) })));
    const turSor = (ad) => {
      const kapat = sayfa(ad, el('h2', {}, ad), el('p', { class: 'sola' }, iki('Bu harekette ne yazacaksın?', 'What will you write down for this exercise?')), el('div', { class: 'yigin' }, Object.entries(TUR).map(([t, y]) => dugme(y, () => {
        kapat();
        kasSor(ad, '', iki('Ekle', 'Add'), (kas) => {
          const k = kimlik();
          koy('hareket', k, { ad, tur: t, ...(kas ? { kas } : null) });
          ekle(k);
        });
      }, 'dugme bos'))));
    };
    const ciz = () => {
      const q = kutu.value.trim().replace(/\s+/g, ' ');
      // Kendi eklediği hareketler de bulunur
      const kendi = Object.entries(S.hareket).filter(([id, h]) => h.ad && !h.sil && !Hareketler.hazir(id)).map(([id]) => Kayit.hareket(S, id));
      const s = Hareketler.sade(q);
      const l = q ? [...kendi.filter((h) => ` ${Hareketler.sade(h.ad)}`.includes(` ${s}`)), ...Hareketler.ara(q)].slice(0, 20) : kas ? [...kendi.filter((h) => Kayit.kaslari(S, h.id).ana.includes(kas)), ...Hareketler.kasinkiler(kas)] : [...kendi, ...COK.map(Hareketler.hazir)];
      sonuc.replaceChildren(...l.map(satir));
      const tam = l.some((h) => Hareketler.sade(h.ad) === s);
      elle.replaceChildren(...(q.length > 1 && !tam ? [el('h2', {}, iki('Listede yoksa', 'Not in the list?')), el('button', { type: 'button', class: 'serit', on: () => turSor(Dock.basHarf(q)) }, Dock.im('duzenle'), el('span', {}, el('b', {}, iki(`“${q}” adıyla ekle`, `Add as “${q}”`)), el('span', {}, iki('Ağırlık, tekrar ya da süre', 'Weight, reps or time'))), el('span', { html: ikon('arti', 22) }))] : []));
    };
    kutu.addEventListener('input', () => { if (kas) { kas = null; [...suz.children].forEach((c) => c.setAttribute('aria-pressed', 'false')); } ciz(); });
    ciz();
    iceri(ust(iki('Hareket ekle', 'Add an exercise'), null, don), el('div', { class: 'orta' }, el('label', { class: 'araSatir' }, el('span', { html: Dock.simge('ara', 28) }), kutu), suz, sonuc, elle));
    const s = suz.querySelector('[aria-pressed=true]');
    if (s) s.scrollIntoView({ inline: 'center', block: 'nearest' });
  }

  // ---- antrenman ----
  /** yeni: az önce eklenen hareket, kutusu açık gelir ki ağırlığı yazılsın */
  function basla(p, yeniHareket = null) {
    const plan = Kayit.planlar(S).find((x) => x.id === p);
    if (!S.acik) S.acik = { p, g: bugun(), b: Date.now(), son: 0, h: plan.h.map((k) => ({ k, s: Kayit.hazirla(S, k) })) };
    yaz(true);
    antrenman('ileri', yeniHareket);
  }
  let ses = null;
  /** Ses yalnızca dokununca açılabilir, ilk sette hazırlanır */
  const sesAc = () => {
    if (!ayar().ses) return;
    try {
      ses = ses || new (window.AudioContext || window.webkitAudioContext)();
      if (ses.state !== 'running') ses.resume();
    } catch (e) { /* ses yoksa çubuk yine dolar */ }
  };
  const can = () => {
    if (!ses || !ayar().ses) return;
    for (const [ne, hz] of [[0, 880], [0.28, 1174.7]]) {
      const [o, k, t] = [ses.createOscillator(), ses.createGain(), ses.currentTime + ne];
      o.type = 'sine';
      o.frequency.value = hz;
      k.gain.setValueAtTime(0.0001, t);
      k.gain.exponentialRampToValueAtTime(0.5, t + 0.015);
      k.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      o.connect(k).connect(ses.destination);
      o.start(t);
      o.stop(t + 1);
    }
  };
  /** Antrenman ekranı açıkken telefon kararmaz (ayarlardan kapanır) */
  let uyanik = null;
  const uyanikKal = async () => {
    if (!ayar().ekran || !navigator.wakeLock || document.hidden || !ekran.querySelector('[data-antrenman]')) return;
    try {
      uyanik = await navigator.wakeLock.request('screen');
      if (!ekran.querySelector('[data-antrenman]')) uyu();
    } catch (e) { /* pil azsa telefon izin vermez */ }
  };
  const uyu = () => { if (uyanik) uyanik.release().catch(() => {}); uyanik = null; };

  /** Tek sayfa: bakılan hareket açık durur, ötekiler birer satırdır. Her set bir satır: ağırlık, tekrar, tik */
  function antrenman(yon = 'ileri', acilan = null) {
    const A = S.acik;
    if (!A) return ana('geri');
    const sonraki = (h) => h.s.findIndex((x) => !x.y);
    const ilkEksik = (l) => l.find((i) => sonraki(A.h[i]) >= 0);
    const sirali = A.h.map((_, i) => i);
    /** Açık hareket ve düzeltilen seti */
    let bak = acilan ? Math.max(0, A.h.findIndex((x) => x.k === acilan)) : A.say ? A.say.i : ilkEksik(sirali.filter((i) => A.h[i].s.some((x) => x.y))) ?? ilkEksik(sirali) ?? 0;
    let duz = -1;
    const sayi = el('span', {});
    const liste = el('div', { class: 'hkler' });
    const cubuk = el('div', { class: 'cubuk' });
    const sakla = () => yaz(true);
    const geri = () => antrenman('geri');
    const yapti = (i, j, n = null) => {
      const h = A.h[i];
      h.s[j].y = 1;
      if (n !== null) h.s[j].n = n;
      A.son = Date.now();
      const { n: hepsi, y } = Kayit.acikSay(A);
      const sn = Kayit.hareket(S, h.k).dinlen;
      A.din = y < hepsi && sn > 0 ? { b: Date.now(), sn } : null;
      duz = -1;
      sakla();
      listeCiz();
      cubukCiz();
    };
    const dokun = (i, j) => {
      sesAc();
      const x = A.h[i].s[j];
      // Yapılmış sete dokununca geri alınır
      if (x.y) { x.y = 0; A.din = null; sakla(); listeCiz(); return cubukCiz(); }
      if (Kayit.hareket(S, A.h[i].k).tur !== 's') return yapti(i, j);
      A.say = { i, j, b: Date.now() };
      A.din = null;
      sakla();
      listeCiz();
      cubukCiz();
    };
    const sayBitir = (n) => {
      const { i, j } = A.say;
      A.say = null;
      yapti(i, j, Math.max(1, n));
    };
    const ac = (i) => {
      bak = i;
      duz = -1;
      listeCiz();
      liste.children[i].scrollIntoView({ block: 'center', behavior: 'smooth' });
      cubukCiz();
    };
    const b = agirlikBirimi();
    const kisaSet = (t, x) => (t.tur === 'a' && x.kg > 0 ? `${Kayit.sayiYaz(Kayit.goster(x.kg, b))} × ${x.n}` : t.tur === 's' ? iki(`${x.n} sn`, `${x.n} s`) : iki(`${x.n} tekrar`, cogul(x.n, 'rep')));
    const setSatiri = (i, j, t, gecen, rek) => {
      const h = A.h[i];
      const x = h.s[j];
      // Isınma kendi arasında, asıl setler kendi arasında sayılır
      const no = h.s.slice(0, j + 1).filter((y) => !!y.i === !!x.i).length;
      const once = gecen && (x.i ? gecen.is : gecen.s)[no - 1];
      const ad = x.i ? iki(`${no}. ısınma`, `Warm-up ${no}`) : iki(`${no}. set`, `Set ${no}`);
      const simdi = !x.y && sonraki(h) === j;
      const sayac = A.say && A.say.i === i && A.say.j === j;
      return el('div', { class: `setS${x.y ? ' oldu' : simdi ? ' simdi' : ''}${duz === j ? ' acik' : ''}` },
        el('button', { type: 'button', class: 'setD', 'data-duz': `${i}-${j}`, 'aria-expanded': String(duz === j), 'aria-label': iki(`${ad}, ${kisaSet(t, x)}, değiştir`, `${ad}, ${kisaSet(t, x)}, change`), on: () => { duz = duz === j ? -1 : j; listeCiz(); } },
          el('i', {}, x.i ? iki('Isın', 'Warm') : String(no)),
          el('span', {},
            el('span', { class: 'setN' }, t.tur === 'a' && el('span', {}, el('b', {}, x.kg > 0 ? Kayit.sayiYaz(Kayit.goster(x.kg, b)) : '–'), ` ${b}`), el('span', {}, el('b', {}, String(x.n)), ` ${t.tur === 's' ? iki('saniye', 'sec') : iki('tekrar', 'reps')}`)),
            el('span', { class: 'setG' }, rek === j ? el('b', {}, iki('En iyin', 'Your best')) : once ? iki(`Geçen sefer ${kisaSet(t, once)}`, `Last time ${kisaSet(t, once)}`) : ''))),
        el('button', { type: 'button', class: 'setT', 'data-set': `${i}-${j}`, 'aria-pressed': String(!!x.y), 'aria-label': iki(`${ad}, ${x.y ? 'yapıldı, geri al' : t.tur === 's' ? 'süreyi başlat' : 'yaptım'}`, `${ad}, ${x.y ? 'done, undo' : t.tur === 's' ? 'start the timer' : 'done'}`), on: () => dokun(i, j), html: ikon(t.tur === 's' && !x.y && !sayac ? 'oynat' : 'tik', 26) }));
    };
    const duzelt = (i, j, t) => {
      const h = A.h[i];
      const x = h.s[j];
      const tazele = () => { sakla(); listeCiz(); };
      return el('div', { class: 'setA' },
        t.tur === 'a' && adimla({ ad: iki('Ağırlık', 'Weight'), birim: b, adim: Kayit.goster(t.artis, b), az: 0, cok: b === 'lb' ? 1500 : 700, ondalik: true }, Kayit.goster(x.kg, b), (v) => {
          // Değişen ağırlık kalan setlere de geçer, yapılmış set ve ısınma yalnızca kendisi düzelir
          for (let y = j; y < (x.y || x.i ? j + 1 : h.s.length); y++) if (y === j || !h.s[y].y) h.s[y].kg = Kayit.kiloYap(v, b);
          yaziTazele(i);
        }),
        adimla({ ad: t.tur === 's' ? iki('Süre', 'Time') : iki('Tekrar', 'Reps'), birim: t.tur === 's' ? iki('saniye', 'sec') : iki('tekrar', 'reps'), adim: t.tur === 's' ? 5 : 1, cok: t.tur === 's' ? 3600 : 500 }, x.n, (v) => { x.n = v; yaziTazele(i); }),
        el('div', { class: 'setIs' },
          t.tur === 'a' && dugme(iki('Isınma seti', 'Warm-up set'), () => {
            // Isınmalar başta toplanır
            if (x.i) delete x.i; else x.i = 1;
            h.s.splice(j, 1);
            const son = h.s.filter((y) => y.i).length;
            h.s.splice(x.i ? son : son, 0, x);
            duz = h.s.indexOf(x);
            tazele();
          }, 'cip', { 'aria-pressed': String(!!x.i) }),
          h.s.length > 1 && dugme(iki('Seti sil', 'Delete set'), () => { h.s.splice(j, 1); if (A.say && A.say.i === i) A.say = null; duz = -1; tazele(); cubukCiz(); }, 'cip')));
    };
    /** Sayı değişirken düzeltme kutusu yerinde kalır, yalnızca satırlar yenilenir */
    const yaziTazele = (i) => {
      sakla();
      const t = Kayit.hareket(S, A.h[i].k);
      const g = gecenler(A.h[i].k);
      const rek = Kayit.rekor(S, A.h[i]);
      [...liste.children[i].querySelectorAll('.setS')].forEach((e, j) => e.replaceWith(setSatiri(i, j, t, g, rek)));
    };
    const gecenler = (k) => { const g = Kayit.gecmis(S, k).pop(); return g && { s: g.s, is: Kayit.isinma(S.seans[g.id], k) }; };
    const kutu = (i) => {
      const h = A.h[i];
      const t = Kayit.hareket(S, h.k);
      const y = h.s.filter((x) => x.y).length;
      const bitti = y === h.s.length;
      if (i !== bak) return el('button', { type: 'button', class: bitti ? 'hkS oldu' : 'hkS', 'aria-label': iki(`${t.ad}, ${h.s.length} setin ${y} tanesi yapıldı, aç`, `${t.ad}, ${y} of ${h.s.length} sets done, open`), on: () => ac(i) }, el('i', { html: bitti ? ikon('tik', 20) : String(i + 1) }), el('span', {}, el('b', {}, t.ad), el('span', {}, y && !bitti ? iki(`${h.s.length} setin ${y} tanesi yapıldı`, `${y} of ${h.s.length} sets done`) : `${setMetni(h.s.length)}, ${t.tur === 'a' && h.s[h.s.length - 1].kg > 0 ? Kayit.agirlik(S, h.s[h.s.length - 1].kg) : Kayit.olcu(t.tur, h.s[h.s.length - 1].n)}`)));
      const g = gecenler(h.k);
      const rek = Kayit.rekor(S, h);
      const tuttu = !y && Kayit.tutturdu(S, h.k);
      return el('section', { class: 'hk', 'aria-label': t.ad },
        el('h2', {}, t.ad),
        t.not && el('p', { class: 'nt' }, t.not),
        tuttu && el('p', { class: 'ip' }, iki('Hedefini iki kez üst üste tutturdun.', 'You hit your goal twice in a row.')),
        el('div', { class: 'setler2' }, h.s.map((_, j) => [setSatiri(i, j, t, g, rek), duz === j && duzelt(i, j, t)]).flat()),
        el('div', { class: 'iki' },
          dugme(iki('Set ekle', 'Add a set'), () => { const s = h.s[h.s.length - 1]; h.s.push({ kg: s.i ? 0 : s.kg, n: s.n, y: 0 }); duz = -1; sakla(); listeCiz(); cubukCiz(); }, 'dugme bos kisaD'),
          dugme(iki('Geçmişi', 'History'), () => hareketGecmisi(h.k, { don: geri, p: A.p }), 'dugme bos kisaD')));
    };
    function listeCiz() {
      const o = document.activeElement && liste.contains(document.activeElement) ? document.activeElement.dataset : null;
      liste.replaceChildren(...sirali.map(kutu));
      const yer = o && (o.set ? `[data-set="${o.set}"]` : o.duz ? `[data-duz="${o.duz}"]` : null);
      const e = yer && liste.querySelector(yer);
      if (e) e.focus({ preventScroll: true });
      const t = Kayit.acikSay(A);
      sayi.textContent = iki(`${t.y} / ${t.n} set`, `${t.y} / ${t.n} sets`);
    }

    // Alttaki çubuk: dinlenme ya da süren hareket
    let cizim = null;
    const isle = () => {
      if (!S.acik || !cizim) return;
      const sn = (Date.now() - cizim.b) / 1000;
      const oran = Math.min(1, Math.max(0, sn / cizim.sn));
      cizim.dolu.style.transform = `scaleX(${oran.toFixed(3)})`;
      if (cizim.tur === 'say') {
        cizim.yazi.textContent = Kayit.saat(Math.min(sn, cizim.sn));
        if (sn >= cizim.sn) { can(); sayBitir(cizim.sn); }
        return;
      }
      cizim.yazi.textContent = Kayit.saat(Math.max(0, Math.ceil(cizim.sn - sn)));
      if (sn < cizim.sn) return;
      // Arkada kalıp çoktan bittiyse çalmaz
      if (sn < cizim.sn + 3) can();
      A.din = null;
      sakla();
      cubukCiz(iki('Dinlenme bitti.', 'Rest is over.'));
    };
    function cubukCiz(soz = '') {
      const t = Kayit.acikSay(A);
      const satir = (ad, kalip) => {
        const dolu = el('i', {});
        const yazi = el('span', { class: 'sn' });
        cizim = { ...kalip, dolu, yazi };
        const gec = () => { A.din = null; sakla(); cubukCiz(); };
        return el('div', { class: 'din' }, el('div', {}, el('span', { class: 'dinAd' }, ad), yazi, el('span', { class: 'dinYol', 'aria-hidden': 'true' }, dolu)), kalip.tur === 'din' && dugme(iki('Geç', 'Skip'), gec, 'gec'));
      };
      cizim = null;
      // Bakılan hareketin setleri bitince sıradaki eksik hareket, hepsi bitince antrenmanın sonu
      const siradakiD = () => {
        const s = sonraki(A.h[bak]) < 0 ? ilkEksik([...sirali.slice(bak + 1), ...sirali.slice(0, bak)]) : undefined;
        return s !== undefined ? dugme(iki('Sıradaki hareket', 'Next exercise'), () => ac(s)) : t.y < t.n && bitirD('dugme bos');
      };
      const bitirD = (sinif) => dugme(iki('Antrenmanı bitir', 'End workout'), bitirSor, sinif, { disabled: !t.y });
      if (A.say) {
        const h = A.h[A.say.i];
        cubuk.replaceChildren(satir(Kayit.hareket(S, h.k).ad, { tur: 'say', b: A.say.b, sn: h.s[A.say.j].n }), el('div', { class: 'iki' }, dugme(iki('Baştan başla', 'Start over'), () => { A.say.b = Date.now(); sakla(); cubukCiz(); }, 'dugme bos'), dugme(iki('Bitir', 'Done'), () => sayBitir(Math.round((Date.now() - A.say.b) / 1000)))));
      } else cubuk.replaceChildren(...[A.din ? satir(iki('Dinlen', 'Rest'), { tur: 'din', ...A.din }) : soz && el('p', { class: 'dinBitti', role: 'status' }, soz), siradakiD() || bitirD('dugme')].filter(Boolean));
      isle();
    }
    const bitirSor = () => {
      const t = Kayit.acikSay(A);
      if (t.y === t.n) return bitti();
      const kapat = sayfa(iki('Antrenmanı bitir', 'End workout'), el('h2', {}, iki('Antrenman bitsin mi?', 'End the workout?')), el('p', { class: 'sola' }, iki(`${t.n - t.y} set yapılmadı, yapılmamış kalacak.`, `${cogul(t.n - t.y, 'set')} not done yet, they’ll stay that way.`)), el('div', { class: 'yigin' }, dugme(iki('Bitir', 'End it'), () => { kapat(); bitti(); }), dugme(iki('Antrenmana dön', 'Back to the workout'), () => kapat(), 'dugme bos')));
    };
    const bitti = () => {
      const id = kimlik();
      koy('seans', id, Kayit.bitir(A, Date.now()));
      S.acik = null;
      if (S.tek.secili) koy('tek', 'secili', { id: '' });
      gunGonder(A.g);
      yaz();
      bitis(id);
    };
    const cik = () => {
      if (!Kayit.acikSay(A).y) { S.acik = null; yaz(true); return eve(); }
      const kapat = sayfa(iki('Antrenmandan çık', 'Leave the workout'), el('h2', {}, iki('Sonra devam edecek misin?', 'Will you continue later?')), el('p', { class: 'sola' }, iki('Yaptığın setler burada durur, ana ekrandan geri dönersin.', 'The sets you did stay here. You can come back from the home screen.')), el('div', { class: 'yigin' }, dugme(iki('Sonra devam edeceğim', 'I’ll continue later'), () => { kapat(); eve(); }), dugme(iki('Antrenmanı sil', 'Delete the workout'), () => { S.acik = null; yaz(true); kapat(); eve(); }, 'yazi tehlike ortaYazi')));
    };
    const bas = ust(Kayit.planAdi(S, A.p), sayi, cik, iki('Kapat', 'Close'));
    bas.dataset.antrenman = '1';
    listeCiz();
    const govde = [bas, liste, dugme(iki('Hareket ekle', 'Add an exercise'), () => hareketEkle({ id: A.p }, { don: geri, sonra: (k) => {
      if (!A.h.some((x) => x.k === k)) A.h.push({ k, s: Kayit.hazirla(S, k) });
      sakla();
      antrenman('geri', k);
    } }), 'yazi ortaYazi'), cubuk];
    if (yon === 'geri') goster('geri', ...govde);
    else iceri(...govde);
    ekran.classList.add('an');
    const t = Kayit.acikSay(A);
    sayi.textContent = iki(`${t.y} / ${t.n} set`, `${t.y} / ${t.n} sets`);
    cubukCiz();
    const saat = setInterval(isle, 250);
    uyanikKal();
    birakirken = () => { clearInterval(saat); cizim = null; ekran.classList.remove('an'); setTimeout(() => { if (!ekran.querySelector('[data-antrenman]')) uyu(); }, 0); };
    if (acilan) liste.children[bak].scrollIntoView({ block: 'center' });
  }

  // ---- bitiş ----
  /** Günebakan'a işaretin gidip gitmediğini söyleyen kutu */
  const isaretKutusu = (g) => {
    if (!zincir()) return bagSor() && dugme(iki('Zincirine de işlensin', 'Mark my chain too'), () => zincirSec(() => ana(null)), 'yazi', { style: 'margin-top:16px' });
    // İş günü zincirine hafta sonu, tatil ve izin günü yazılmaz; kayıt burada durur
    if (!Kayit.islenir(S, g)) return el('p', { class: 'sola', role: 'status', style: 'margin-top:16px' }, iki(`${g === bugun() ? 'Bugün' : 'O gün'} iş günü değil, “${zincir().ad}” zinciri değişmedi.`, `${g === bugun() ? 'Today' : 'That day'} isn’t a workday, so the “${zincir().ad}” chain didn’t change.`));
    const yazi = el('span', {}, iki('İşaretleniyor', 'Marking'));
    clearTimeout(bekleyenEsitleme);
    Promise.resolve(esitliyor).then(() => esitle()).then((oldu) => { yazi.textContent = oldu && !(g in S.bekleyen) ? iki('Günebakan’da işaretlendi', 'Marked in Günebakan') : iki('İnternet gelince Günebakan’da işaretlenecek', 'Will be marked in Günebakan once you’re online'); });
    const gunes = g === bugun() && Dock.gunesKoy(zincir().id, g);
    return el('div', { class: 'gunebakan', role: 'status' }, gunes ? el('i', { html: gunes.svg }) : el('img', { src: '../icon-192.png?v=4', alt: '' }), el('span', {}, el('b', {}, iki('Yaptım', 'I did it')), yazi, gunes && el('span', { class: 'kalan' }, gunes.yazi)));
  };
  /** Halka kapanınca arada bir kendi eski sözü (ortak/soz.js). Yoksa null */
  const eskiSoz = (g) => {
    const s = zincir() && Dock.eskiSoz({ zincir: zincir().id, hafta: Kayit.pazartesi(g), liste: Dock.sozListesi(zincirler || [], { ...yanlar }, zincir().id, cumleler) });
    return s && el('div', { class: 'eskiSoz' }, el('span', {}, Dock.sozYeri(s)), el('b', {}, `“${s.m}”`));
  };
  /** Bir antrenman ya da başka spor kaydedilince: haftanın halkası, artanlar ve Günebakan'daki işaret */
  function bitis(id) {
    const x = Kayit.seanslar(S).find((y) => y.id === id);
    const h = Kayit.halka(S, bugun());
    const ilkMi = Kayit.seanslar(S).filter((y) => y.g === x.g).length === 1 && Kayit.pazartesi(x.g) === Kayit.pazartesi(bugun()) && Kayit.islenir(S, x.g);
    const kapandi = ilkMi && h.sayilan === h.hedef;
    const ozet = [dkMetni(x.dk), !x.spor && setMetni(Kayit.setSayisi(x))].filter(Boolean).join(', ');
    const artan = x.spor ? [] : Kayit.artanlar(S, id);
    const yaz1 = (a, v) => (a.tur === 'kg' ? Kayit.agirlik(S, v) : Kayit.olcu(Kayit.hareket(S, a.k).tur, v));
    const notD = dugme('', () => notSayfasi(iki('Antrenman notu', 'Workout note'), iki('Bir dahaki sefere ana ekranda karşına çıkar.', 'You’ll see it on the home screen next time.'), S.seans[id].not || '', (m) => { degistir('seans', id, { not: m }); notYaz(); }), 'yazi');
    const notYaz = () => { notD.textContent = S.seans[id].not ? iki('Notu düzelt', 'Edit the note') : iki('Not ekle', 'Add a note'); };
    notYaz();
    const kaslar = Kayit.seansKaslari(S, id);
    const cizili = Object.keys(kaslar).length > 0;
    const gunu = x.p ? Kayit.planlar(S).find((y) => y.id === x.p) : null;
    iceri(el('div', { class: cizili ? 'bitti vucutlu' : 'bitti' },
      halkaCiz({ yeni: ilkMi && h.sayilan <= h.hedef ? h.sayilan - 1 : -1, sinif: 'genis' }),
      cizili && vucut(kaslar, 'biten', { canli: true }),
      el('h1', {}, kapandi ? iki('Halkan kapandı', 'Your ring is closed') : x.spor ? Kayit.sporAdi(x) : gunu ? iki(`${gunu.ad || Kayit.gunNo(gunu.no)} bitti`, `${gunu.ad || Kayit.gunNo(gunu.no)} done`) : iki('Antrenman bitti', 'Workout done')),
      el('p', { class: 'bittiOzet' }, `${kapandi && x.spor ? `${Kayit.sporAdi(x)}, ` : ''}${ozet}.`),
      artan.length > 0 && el('div', { class: 'artan' }, el('h2', {}, iki('Bugün güçlenenler', 'Stronger today')), artan.map((a) => el('div', {}, el('span', {}, Kayit.hareket(S, a.k).ad), el('span', {}, yaz1(a, a.a), el('span', { class: 'ok', html: ikon('ileri', 16) }), el('b', {}, yaz1(a, a.b)))))),
      kapandi && eskiSoz(x.g),
      isaretKutusu(x.g)),
      el('div', { class: 'alt' }, dugme(...Dock.bitince([iki('Tamam', 'OK'), eve], () => Promise.resolve(esitliyor).then(() => Object.keys(S.bekleyen).length && esitle()))), !x.spor && notD));
    ekran.classList.add('renkli');
  }
  const notSayfasi = (baslik, aciklama, deger, kaydet) => {
    const m = metinAlani(deger, '', { id: 'not', rows: '3', maxlength: '160', 'aria-label': baslik });
    const kapat = sayfa(baslik, el('h2', {}, baslik), el('p', { class: 'sola' }, aciklama), m, el('div', { class: 'yigin' }, dugme(iki('Kaydet', 'Save'), () => { kapat(); kaydet(m.value.trim().replace(/\s+/g, ' ')); })));
    m.focus();
  };

  // ---- başka spor ----
  /** Sporun adı: hazır beşi, olmazsa yazılan. o: { spor, ad } yerinde değişir */
  const sporSecimi = (o, degisti) => {
    const ad = el('input', { type: 'text', class: 'alan', maxlength: '30', placeholder: iki('Örneğin: pilates', 'For example: pilates'), 'aria-label': iki('Sporun adı', 'Name of the sport'), autocomplete: 'off', value: o.ad });
    const bak = () => { ad.hidden = o.spor !== 'baska'; degisti(o.spor === 'baska' && !o.ad); };
    ad.addEventListener('input', () => { o.ad = ad.value.trim().replace(/\s+/g, ' '); bak(); });
    setTimeout(bak, 0);
    ad.hidden = o.spor !== 'baska';
    return [secenek(iki('Spor', 'Sport'), o.spor, [...Kayit.SPORLAR.map((x) => [x, Kayit.sporAdi({ spor: x })]), ['baska', iki('Başka', 'Other')]], (x) => { o.spor = x; bak(); if (x === 'baska') ad.focus(); }), ad];
  };
  /** gun: programın spor günü, oradan gelindiyse sporu hazır gelir */
  function baskaSpor(gun = null) {
    const son = Kayit.seanslar(S).filter((x) => x.spor);
    const gecen = (gun && gun.spor ? son.filter((x) => Kayit.sporAdi(x) === gunSporu(gun)) : son).pop();
    const o = { spor: gecen ? gecen.spor : 'hali', dk: gecen ? gecen.dk : 60, g: bugun(), ad: gecen && gecen.ad ? gecen.ad : '', ...(gun && gun.spor ? { spor: gun.spor, ad: gun.sporAd || '' } : null) };
    const d = dugme(iki('Yaptım', 'I did it'), () => {
      const id = kimlik();
      const x = { g: o.g, dk: o.dk, spor: o.spor, ...(o.spor === 'baska' ? { ad: Dock.basHarf(o.ad) } : null) };
      const p = gun && gun.spor && Kayit.sporAdi(x) === gunSporu(gun) ? gun.id : Kayit.sporGunu(S, x);
      koy('seans', id, { ...x, ...(p ? { p } : null) });
      if (p && S.tek.secili && S.tek.secili.id === p) koy('tek', 'secili', { id: '' });
      gunGonder(o.g);
      yaz();
      kapat();
      bitis(id);
    }, 'dugme cekti');
    const kapat = sayfa(iki('Ne yaptın?', 'What did you do?'), el('h2', {}, iki('Ne yaptın?', 'What did you do?')),
      sporSecimi(o, (eksik) => { d.disabled = eksik; }),
      // Gece yarısından sonra dünkü maç da yazılabilir
      Dock.geceMi() && secenek(iki('Ne zaman', 'When'), o.g, [[bugun(), iki('Bugün', 'Today')], [Kayit.ekle(bugun(), -1), iki('Dün', 'Yesterday')]], (g) => { o.g = g; }),
      el('div', { class: 'ayr' }, adimla({ ad: iki('Süre', 'Time'), birim: iki('dakika', 'min'), adim: 5, cok: 600 }, o.dk, (v) => { o.dk = v; })),
      el('div', { class: 'yigin' }, d, dugme(iki('Vazgeç', 'Cancel'), () => kapat(), 'yazi ortaYazi')));
  }
  const secenek = (ad, secili, l, degisti) => {
    const kutu = el('div', { class: 'cipler', role: 'radiogroup', 'aria-label': ad });
    for (const [k, y] of l) kutu.append(dugme(y, (e) => { [...kutu.children].forEach((x) => x.setAttribute('aria-checked', String(x === e.currentTarget))); degisti(k); }, 'cip', { role: 'radio', 'aria-checked': String(k === secili) }));
    return kutu;
  };

  // ---- gelişim ----
  const yilBasi = () => `${bugun().slice(0, 4)}-01-01`;
  /** "Ocaktan bugüne 38 gün yaptın." */
  const toplamYazi = () => {
    const l = Kayit.isaretliGunler(S);
    const bu = l.filter((g) => g >= yilBasi());
    if (!l.length) return iki('Yaptıkça burada birikir.', 'It builds up here as you work out.');
    const ay = bu.length ? Number(bu[0].slice(5, 7)) - 1 : -1;
    if (ay < 0) return iki(`Toplam ${l.length} gün yaptın.`, `${cogul(l.length, 'day')} in total.`);
    if (ay === Number(bugun().slice(5, 7)) - 1) return iki(`Bu ay ${bu.length} gün yaptın.`, `${cogul(bu.length, 'day')} this month.`);
    return iki(`${Dock.aylar()[ay]}${['tan', 'tan', 'tan', 'dan', 'tan', 'dan', 'dan', 'tan', 'den', 'den', 'dan', 'tan'][ay]} bugüne ${bu.length} gün yaptın.`, `${cogul(bu.length, 'day')} since ${Dock.aylar()[ay]}.`);
  };
  /** Gelişim'de bakılan: bütün zaman ya da bu hafta, ve dokunulan yer */
  let bakis = { hafta: true, kas: null };
  const leke = (z, yazi) => el('span', {}, el('i', { style: `background:${Vucut.renk(z)}` }), yazi);
  /** Yalnızca yardımcı çalışan gün tam sayılmaz */
  const kacKez = (n = 0) => (n > 0 && n < 1 ? iki('Az', 'Some') : iki(`${Math.floor(n)} gün`, cogul(Math.floor(n), 'day')));
  /** Haftada iki gün kuralının durumu: kaç bölge tamam ve kural */
  const sikYazi = (eksik) => {
    const n = Hareketler.BUYUK.length;
    return [el('b', {}, iki(`${n} bölgeden ${n - eksik.length} tanesi tamam`, `${n - eksik.length} of ${n} areas done`)), iki('Her bölge haftada en az 2 gün çalışmalı.', 'Work each area at least 2 days a week.')];
  };
  /** Bölge adı ve kaç gün çalıştığı, yan yana */
  const kasCipleri = (l, t, secili, on) => el('div', { class: 'cipler kasCip', role: 'group', 'aria-label': iki('Bölgeler', 'Areas') }, l.map((k) => el('button', { type: 'button', class: 'cip', ...(secili !== undefined && { 'aria-pressed': String(k === secili) }), on: () => on(k) }, Hareketler.kasAdi(k), el('span', {}, kacKez(t[k])))));
  /** Vücut, ne anlama geldiği ve dokunulan yerin rakamları */
  const vucuttaGelisim = () => {
    const yer = el('div', { class: 'gelisen' });
    const ciz = (odak = null) => {
      const b = bakis.hafta ? bugun() : null;
      const t = b && Kayit.haftaSikligi(S, b);
      const d = b ? Kayit.sikDuzey(t) : Kayit.gucKaslari(S);
      const eksik = b ? Kayit.eksikler(t) : [];
      const kas = bakis.kas || Kayit.onde(S, d, b);
      const DUZEY = b ? [iki('Yok', 'None'), iki('Az', 'Some'), iki('1 gün', '1 day'), iki('2 gün ve üstü', '2 days or more')] : ['', iki('Çalıştı', 'Worked'), iki('Güçlendi', 'Stronger'), iki('Çok güçlendi', 'Much stronger')];
      const l = kas ? Kayit.kasSatirlari(S, kas, b).slice(0, 4) : [];
      const gunler = kas ? Kayit.program(S).filter((p) => Kayit.planKaslari(S, [p])[kas]).map((p) => p.no) : [];
      const yok = !kas ? iki('Bu hafta daha antrenman yapmadın.', 'No workouts yet this week.')
        : gunler.length ? iki(`Programında ${gunler.map((n) => `${n}.`).join(' ve ')} günde var.`, `It’s in your program on day ${gunler.join(' and ')}.`) : iki('Programında burayı çalıştıran hareket yok.', 'Nothing in your program works this yet.');
      const sec = (k) => { bakis.kas = k; ciz(); };
      yer.replaceChildren(...[
        secenek(iki('Zaman', 'Time range'), bakis.hafta, [[true, iki('Bu hafta', 'This week')], [false, iki('Baştan beri', 'All time')]], (v) => { bakis = { hafta: v, kas: null }; ciz(); yer.querySelector('.cip[aria-checked=true]').focus({ preventScroll: true }); }),
        el('p', { class: 'sikYazi' }, b ? sikYazi(eksik) : iki('Gücünün arttığı yer koyulaşır.', 'Areas where you got stronger turn darker.')),
        vucut(d, 'buyuk', { sec: kas, dokun: (k, yuz) => { bakis.kas = k; ciz(yuz); }, etiket: (k) => `${Hareketler.kasAdi(k)}${DUZEY[d[k] || 0] ? `, ${DUZEY[d[k] || 0].toLocaleLowerCase(iki('tr', 'en'))}` : ''}` }),
        el('div', { class: 'lekeler', 'aria-hidden': 'true' }, DUZEY.map((y, i) => y && leke(i, y))),
        el('div', { class: 'kasKutu', role: 'status' }, kas && el('b', {}, Hareketler.kasAdi(kas), b && el('span', {}, kacKez(t[kas]))), l.length ? l.map(([a, y]) => el('div', {}, el('span', {}, a), el('span', {}, y))) : el('p', { class: 'sola' }, yok)),
        b && eksik.length > 0 && el('h2', {}, iki('Eksik kalanlar', 'Falling short')),
        b && eksik.length > 0 && kasCipleri(eksik, t, kas, sec)].filter(Boolean));
      yer.firstChild.classList.add('esit');
      const e = odak && yer.querySelector(`[data-yuz="${odak}"] [data-kas="${kas}"]`);
      if (e) e.focus({ preventScroll: true });
    };
    ciz();
    return yer;
  };
  function gelisim(yon = 'ileri') {
    if (yon === 'ileri') bakis = { hafta: true, kas: null };
    const l = Kayit.yapilanHareketler(S);
    const spor = Kayit.sporlar(S);
    const govde = [docklu(ust(iki('Gelişim', 'Progress'))), el('div', { class: 'orta' }, el('p', { class: 'sola altYazi' }, toplamYazi()),
      l.length + spor.length > 0 && vucuttaGelisim(),
      l.length + spor.length > 0 && el('h2', {}, iki('Yaptıkların', 'What you did')),
      l.map((k) => {
        const g = Kayit.gidis(S, k);
        return el('button', { type: 'button', class: 'serit', on: () => hareketGecmisi(k, { don: () => gelisim('geri') }) }, el('span', {}, el('b', {}, Kayit.hareket(S, k).ad), el('span', {}, Kayit.artisYazi(S, k))), g.l.length > 1 && el('span', { html: cizgi(g.l, 84, 36) }));
      }),
      spor.map((x) => el('button', { type: 'button', class: 'serit', on: () => sporGecmisi(x.ad) }, el('span', {}, el('b', {}, x.ad), el('span', {}, iki(`En son ${tamGun(x.l[x.l.length - 1].g)}`, `Last on ${tamGun(x.l[x.l.length - 1].g)}`))), el('b', { class: 'kez' }, iki(`${x.l.length} kez`, cogul(x.l.length, 'time'))))))];
    if (yon === 'ileri') iceri(...govde);
    else goster(yon, ...govde);
  }
  /** Kayıtlı günlerin tablosu. satir: [gün, orta, sağ, dokununca] */
  const gunTablosu = (l, acikMi = false) => {
    const kutu = el('div', { class: 'tablo' });
    const ciz = (hepsi) => kutu.replaceChildren(...(hepsi ? l : l.slice(0, 5)).map(([g, a, b, on]) => el('button', { type: 'button', on }, el('span', {}, tarih(g)), a && el('b', {}, a), el('span', { class: 'sola' }, b), el('span', { html: ikon('ileri', 20) }))));
    ciz(acikMi);
    const daha = !acikMi && l.length > 5 && dugme(iki('Daha eskiler', 'Older ones'), () => { ciz(true); daha.remove(); }, 'yazi ortaYazi');
    return [kutu, daha];
  };
  /** ctx: don (geri tuşu), p (hangi antrenmandan gelindi) */
  function hareketGecmisi(k, ctx, yon = 'ileri') {
    const h = Kayit.hareket(S, k);
    const l = Kayit.gecmis(S, k).reverse();
    const g = Kayit.gidis(S, k).l;
    const yine = () => hareketGecmisi(k, ctx, null);
    const ayarD = el('button', { type: 'button', class: 'yuvarlak', 'aria-label': iki('Hareketin ayarı', 'Exercise settings'), on: () => hareketAyari(k, { don: () => hareketGecmisi(k, ctx, 'geri'), p: ctx.p, cikinca: ctx.don }), html: Dock.simge('ayar', 28) });
    const govde = [docklu(ust(h.ad, ayarD, ctx.don)), el('div', { class: 'orta' },
      l.length > 0 ? el('div', { class: 'gidis' }, el('div', {}, el('b', {}, Kayit.artisYazi(S, k)), el('span', { class: 'sola' }, iki(`${l.length} antrenman`, cogul(l.length, 'workout')))), g.length > 1 && el('div', { html: cizgi(g, 300, 110, true) })) : el('p', { class: 'sola altYazi' }, iki('Yaptıkça gelişimin burada çizilir.', 'Your progress is drawn here as you do it.')),
      serit(iki('Notun', 'Your note'), h.not || iki('Alet ayarı, tutuş gibi bir şey yaz', 'Write a machine setting or a grip'), () => notSayfasi(h.ad, iki('Antrenmanda bu hareketin kutusunda görünür.', 'You’ll see it in this exercise’s box while working out.'), h.not, (m) => { degistir('hareket', k, { not: m }); yine(); }), 'serit', 'duzenle'),
      l.length > 0 && el('h2', {}, iki('Yaptıkların', 'What you did')),
      l.length > 0 && gunTablosu(l.map((x) => { const y = Kayit.seansYazi(S, k, x.s); return [x.g, y.kg, h.tur === 's' ? iki(`${y.n} saniye`, `${y.n} sec`) : h.tur === 't' || !y.kg ? iki(`${y.n} tekrar`, `${y.n} reps`) : y.n, () => setDuzelt(x.id, k, yine)]; })))];
    if (yon === 'ileri') iceri(...govde);
    else goster(yon, ...govde);
  }
  /** Eski bir günün setleri: yanlış yazılan düzeltilir ya da silinir */
  function setDuzelt(id, k, sonra) {
    const x = S.seans[id];
    const hepsi = Kayit.yapilan(x.h);
    const l = hepsi.filter((h) => h.k === k).flatMap((h) => h.s);
    const t = Kayit.hareket(S, k);
    const b = agirlikBirimi();
    let j = l.length - 1;
    const yer = el('div', { class: 'ayr' });
    const ciz = () => yer.replaceChildren(...[
      t.tur === 'a' && adimla({ ad: iki('Ağırlık', 'Weight'), birim: b, adim: Kayit.goster(t.artis, b), az: 0, cok: b === 'lb' ? 1500 : 700, ondalik: true }, Kayit.goster(l[j].kg, b), (v) => { l[j].kg = Kayit.kiloYap(v, b); }),
      adimla({ ad: t.tur === 's' ? iki('Süre', 'Time') : iki('Tekrar', 'Reps'), birim: t.tur === 's' ? iki('saniye', 'sec') : iki('tekrar', 'reps'), adim: t.tur === 's' ? 5 : 1, cok: t.tur === 's' ? 3600 : 500 }, l[j].n, (v) => { l[j].n = v; }),
    ].filter(Boolean));
    const kaydet = () => {
      let once = false;
      const kalan = hepsi.flatMap((h) => { if (h.k !== k) return [h]; if (once || !l.length) return []; once = true; return [{ k, s: l }]; });
      degistir('seans', id, kalan.length ? { h: Kayit.yapilanYaz(kalan) } : { sil: true });
      if (!kalan.length) { gunGonder(x.g); yaz(); }
      kapat();
      sonra();
    };
    ciz();
    const kapat = sayfa(tamGun(x.g), el('h2', {}, tamGun(x.g)), el('p', { class: 'sola' }, iki('Yanlış yazılan sete dokun, düzelt.', 'Tap the set that’s wrong and correct it.')),
      secenek(iki('Set', 'Set'), j, l.map((_, i) => [i, iki(`${i + 1}. set`, `Set ${i + 1}`)]), (i) => { j = i; ciz(); }), yer,
      el('div', { class: 'yigin' }, dugme(iki('Kaydet', 'Save'), kaydet), dugme(iki('Bu seti sil', 'Delete this set'), () => { l.splice(j, 1); kaydet(); }, 'yazi tehlike ortaYazi')));
  }
  function sporGecmisi(ad, yon = 'ileri') {
    const x = Kayit.sporlar(S).find((y) => y.ad === ad);
    if (!x) return gelisim('geri');
    const govde = [docklu(ust(ad, null, () => gelisim('geri'))), el('div', { class: 'orta' }, el('p', { class: 'sola altYazi' }, iki(`${x.l.length} kez, toplam ${Kayit.sureYazi(x.l.reduce((t, y) => t + y.dk, 0))}`, `${cogul(x.l.length, 'time')}, ${Kayit.sureYazi(x.l.reduce((t, y) => t + y.dk, 0))} in total`)), gunTablosu(x.l.slice().reverse().map((y) => [y.g, '', dkMetni(y.dk), () => seansSayfasi(y.id, () => sporGecmisi(ad, 'geri'))])))];
    if (yon === 'ileri') iceri(...govde);
    else goster(yon, ...govde);
  }
  /** Yapılmış bir antrenman ya da spor: ne yapıldığı, süresi, notu */
  function seansSayfasi(id, don = eve, yon = 'ileri') {
    const x = Kayit.seanslar(S).find((y) => y.id === id);
    if (!x) return don();
    const yine = () => seansSayfasi(id, don, null);
    const sure = () => {
      let dk = x.dk;
      const kapat = sayfa(iki('Süre', 'Time'), el('h2', {}, iki('Süre', 'Time')), adimla({ ad: iki('Süre', 'Time'), birim: iki('dakika', 'min'), adim: 5, cok: 600 }, dk, (v) => { dk = v; }), el('div', { class: 'yigin' }, dugme(iki('Kaydet', 'Save'), () => { degistir('seans', id, { dk }); kapat(); yine(); })));
    };
    const ad = x.spor ? Kayit.sporAdi(x) : Kayit.planAdi(S, x.p);
    const sil = () => {
      const kapat = sayfa(iki('Kaydı sil', 'Delete the entry'), el('h2', {}, iki('Bu kayıt silinsin mi?', 'Delete this entry?')), el('p', { class: 'sola' }, zincir() && Kayit.seanslar(S).filter((y) => y.g === x.g).length === 1 ? iki('Zincirindeki işareti de kalkar.', 'Its mark in your chain is removed too.') : iki('Gelişiminden de çıkar.', 'It’s removed from your progress too.')), el('div', { class: 'yigin' }, dugme(iki('Sil', 'Delete'), () => { degistir('seans', id, { sil: true }); gunGonder(x.g); yaz(); kapat(); don(); }), dugme(iki('Vazgeç', 'Cancel'), () => kapat(), 'dugme bos')));
    };
    const govde = [docklu(ust(tamGun(x.g), null, don)), el('div', { class: 'orta' }, el('p', { class: 'sola altYazi' }, x.spor ? ad : `${ad}, ${setMetni(Kayit.setSayisi(x))}`),
      x.h.length > 0 && el('div', { class: 'tablo gun' }, x.h.map((h) => { const y = Kayit.seansYazi(S, h.k, h.s); const t = Kayit.hareket(S, h.k); return el('button', { type: 'button', on: () => setDuzelt(id, h.k, yine) }, el('span', {}, el('b', {}, t.ad), el('span', { class: 'sola' }, y.kg ? `${y.kg}: ${y.n}` : t.tur === 's' ? iki(`${y.n} saniye`, `${y.n} sec`) : iki(`${y.n} tekrar`, `${y.n} reps`))), el('span', { html: ikon('ileri', 20) })); })),
      serit(iki('Süre', 'Time'), dkMetni(x.dk), sure, 'serit', 'saat'),
      !x.spor && serit(iki('Antrenman notu', 'Workout note'), x.not || iki('Bir şey yaz', 'Write something'), () => notSayfasi(iki('Antrenman notu', 'Workout note'), iki('Bir dahaki sefere ana ekranda karşına çıkar.', 'You’ll see it on the home screen next time.'), x.not || '', (m) => { degistir('seans', id, { not: m }); yine(); }), 'serit', 'duzenle'),
      dugme(iki('Bu kaydı sil', 'Delete this entry'), sil, 'yazi tehlike ortaYazi'))];
    if (yon === 'ileri') iceri(...govde);
    else goster(yon, ...govde);
  }

  // ---- düzenleme ----
  const sureOku = (t) => { const [a, b] = t.split(':'); return b === undefined ? Number(a) : Number(a) * 60 + Number(b); };
  /** ctx: don, p (hangi antrenmandan), cikinca (antrenmandan çıkarınca nereye) */
  function hareketAyari(k, ctx) {
    const h = Kayit.hareket(S, k);
    const b = agirlikBirimi();
    /** Süren antrenmanda set sayısı hemen değişir, yapılmış set silinmez */
    const suren = S.acik && S.acik.h.find((x) => x.k === k);
    const set = (v) => {
      degistir('hareket', k, { set: v });
      if (!suren) return;
      while (suren.s.length < v) suren.s.push({ ...(suren.s[suren.s.length - 1] || { kg: 0, n: h.hedef }), y: 0 });
      while (suren.s.length > v && !suren.s[suren.s.length - 1].y) suren.s.pop();
      yaz(true);
    };
    const satir = (ad, d, deger, on) => el('div', { class: 'ayarAdim' }, el('b', {}, ad), adimla({ ad, sinif: 'sy dar', ...d }, deger, on));
    const not = metinAlani(h.not, iki('Örneğin: raf 12. delik', 'For example: rack hole 12'), { id: 'not', rows: '2', maxlength: '160' });
    not.addEventListener('input', () => degistir('hareket', k, { not: not.value.trim().replace(/\s+/g, ' ') }));
    const icinde = Kayit.planlar(S).filter((p) => p.h.includes(k) && (!ctx.p || p.id === ctx.p));
    const yerleri = Kayit.kaslari(S, k).ana.map(Hareketler.kasAdi).join(', ');
    iceri(docklu(ust(h.ad, null, ctx.don)), el('div', { class: 'orta' }, el('p', { class: 'sola altYazi' }, iki('Yalnızca bu hareket için geçerlidir.', 'These apply only to this exercise.')),
      el('div', { class: 'ayarAdimlar' },
        satir(iki('Set', 'Sets'), { cok: 10 }, h.set, set),
        h.tur === 's' ? satir(iki('Hedef süre', 'Goal time'), { adim: 5, az: 5, cok: 3600, yaz: Kayit.saat, oku: sureOku }, h.hedef, (v) => degistir('hareket', k, { hedef: v })) : satir(iki('Hedef tekrar', 'Goal reps'), { cok: 100 }, h.hedef, (v) => degistir('hareket', k, { hedef: v })),
        satir(iki('Dinlenme', 'Rest'), { adim: 15, az: 0, cok: 600, yaz: Kayit.saat, oku: sureOku }, h.dinlen, (v) => degistir('hareket', k, { dinlen: v })),
        h.tur === 'a' && satir(iki('Artış', 'Step'), { adim: b === 'lb' ? 2.5 : 0.5, az: 0.5, cok: 50, ondalik: true, birim: b }, Kayit.goster(h.artis, b), (v) => degistir('hareket', k, { artis: Kayit.kiloYap(v, b) }))),
      !Hareketler.hazir(k) && serit(iki('Çalıştırdığı yerler', 'Muscles worked'), yerleri || iki('Seçmedin, vücutta görünmez', 'Not chosen, so it isn’t shown on the body'), () => kasSor(h.ad, S.hareket[k].kas, iki('Kaydet', 'Save'), (kas) => { degistir('hareket', k, { kas }); hareketAyari(k, ctx); })),
      el('label', { class: 'etiket', for: 'not' }, iki('Not', 'Note')), not,
      icinde.length > 0 && dugme(iki('Bu günden çıkar', 'Remove from this day'), () => {
        const once = icinde.map((p) => [p.id, p.h.join(' ')]);
        for (const p of icinde) degistir('plan', p.id, { h: p.h.filter((x) => x !== k).join(' ') });
        // Süren antrenmanda yapılmış setleri kalır
        if (suren) { suren.s = suren.s.filter((x) => x.y); if (!suren.s.length) S.acik.h = S.acik.h.filter((x) => x !== suren); S.acik.say = null; yaz(true); }
        const geriye = geriAl(iki(`${h.ad} çıkarıldı`, `${h.ad} removed`), () => { for (const [id, x] of once) degistir('plan', id, { h: x }); gunSayfasi(icinde[0].no, {}, null); });
        if (suren) return (S.acik.h.length ? ctx.cikinca : eveBos)();
        gunSayfasi(icinde[0].no, { silinen: geriye }, 'geri');
      }, 'yazi tehlike ortaYazi')));
  }
  /** Süren antrenmanda hareket kalmadıysa o da kapanır */
  const eveBos = () => { S.acik = null; yaz(true); eve(); };

  // ---- program ----
  const kacGun = (n) => (n === 7 ? iki('her gün', 'every day') : iki(`haftada ${n} gün`, `${cogul(n, 'day')} a week`));
  /** Programın bütün günleri. Kaç gün olduğu zincirden gelir */
  /** Programın haftalık dengesi: iki gün çalışan bölge koyu. Eksik bölgeye dokununca hangi güne ekleneceği sorulur, o bölgenin hareketleri açılır */
  const programDenge = (yine) => {
    const t = Kayit.programSikligi(S);
    if (!Object.keys(t).length) return vucut({}, 'orta1');
    const eksik = Kayit.eksikler(t);
    const ekle = (k) => {
      const gunler = Kayit.program(S).filter((p) => !p.spor);
      const ac = (p) => hareketEkle(p, { kas: k, don: () => yine(), sonra: () => yine() });
      if (gunler.length === 1) return ac(gunler[0]);
      const kapat = sayfa(Hareketler.kasAdi(k), el('h2', {}, iki(`${Hareketler.kasAdi(k)} hangi güne eklensin?`, `Add ${Hareketler.kasAdi(k).toLowerCase()} to which day?`)), el('div', { class: 'yigin' }, gunler.map((p) => {
        const n = Kayit.planKaslari(S, [p])[k];
        return serit(p.ad ? `${p.no}. ${p.ad}` : Kayit.gunNo(p.no), n === 2 ? iki('Bu gün zaten çalışıyor', 'Already works this day') : n ? iki('Bu gün yardımcı çalışıyor', 'Assists on this day') : iki('Bu gün çalışmıyor', 'Not worked this day'), () => { kapat(); ac(p); });
      })));
    };
    return el('div', { class: 'denge' }, vucut(Kayit.sikDuzey(t), 'orta2'),
      el('div', { class: 'lekeler', 'aria-hidden': 'true' }, leke(1, iki('Az', 'Some')), leke(2, iki('1 gün', '1 day')), leke(3, iki('2 gün ve üstü', '2 days or more'))),
      el('p', { class: 'sikYazi' }, sikYazi(eksik)),
      eksik.length > 0 && el('h2', {}, iki('Eksik kalanlar', 'Falling short')),
      eksik.length > 0 && el('p', { class: 'sola' }, iki('Dokun, hangi güne ekleneceğini seç.', 'Tap one and choose which day to add it to.')),
      eksik.length > 0 && kasCipleri(eksik, t, undefined, ekle),
      el('h2', {}, iki('Günlerin', 'Your days')));
  };
  function programSayfasi(yon = 'ileri', silinen = null) {
    const l = Kayit.program(S);
    const n = l.length;
    const yine = (y = 'geri') => programSayfasi(y);
    const kart = (p) => {
      const ne = p.spor ? gunSporu(p) : p.h.map((k) => Kayit.hareket(S, k).ad).join(', ');
      return el('div', { class: 'gunKart' }, el('button', { type: 'button', on: () => gunSayfasi(p.no) }, vucut(Kayit.planKaslari(S, [p]), 'minik'), el('span', {}, el('b', {}, p.ad ? `${p.no}. ${p.ad}` : Kayit.gunNo(p.no)), ne && el('span', { class: 'sola' }, ne)), ne && el('span', { html: ikon('ileri', 22) })),
        !ne && dugme(iki('Hareket ekle', 'Add exercise'), () => hareketEkle(p, { don: () => yine(), sonra: () => gunSayfasi(p.no) }), 'kucuk'));
    };
    const dis = Kayit.kenarda(S);
    const z = zincir();
    const govde = [docklu(ust(iki('Programın', 'Your program'))), el('div', { class: 'orta' }, el('p', { class: 'sola altYazi' }, z ? iki(`“${z.ad}” zincirin ${kacGun(n)}`, `Your “${z.ad}” chain is ${kacGun(n)}`) : iki(`Haftada ${n} gün`, `${cogul(n, 'day')} a week`)), silinen,
      programDenge(yine), el('div', { class: 'gunKartlar' }, l.map(kart)),
      dis.length > 0 && el('h2', {}, iki('Kenarda duranlar', 'Set aside')),
      dis.length > 0 && el('p', { class: 'sola' }, iki('Zincirinin günü artınca yerlerine dönerler.', 'They return when your chain has more days.')),
      dis.length > 0 && el('div', { class: 'gunKartlar' }, dis.map(kart)),
      z ? el('p', { class: 'sola gunNotu' }, iki('Gün sayısı zincirinden gelir. Günebakan’da zincirini düzenleyince burası da değişir.', 'The number of days comes from your chain. Edit your chain in Günebakan and this changes too.'))
        : serit(iki('Gün sayısını değiştir', 'Change the number of days'), iki('Zincirini seç, günler ona uyar', 'The days follow your chain'), () => zincirSec(() => programSayfasi(null)), 'serit gunNotu', 'zincir'))];
    if (yon === 'ileri') iceri(...govde);
    else goster(yon, ...govde);
  }
  /** Programın bir günü. don: geri tuşu, yoksa Programın. silinen: geri alınabilen satır */
  function gunSayfasi(no, { don = null, silinen = null } = {}, yon = 'ileri') {
    const plan = Kayit.gun(S, no);
    const p = plan.id;
    const geri = don || (() => programSayfasi('geri'));
    const yine = (y = null, ek = null) => gunSayfasi(no, { don, silinen: ek }, y);
    const liste = el('div', { class: 'tablo sirali' });
    const kaydet = () => degistir('plan', p, { h: [...liste.children].map((e) => e.dataset.k).join(' ') });
    for (const k of plan.h) {
      const h = Kayit.hareket(S, k);
      const tut = el('button', { type: 'button', class: 'tutamac', 'aria-label': iki(`${h.ad}: sırasını değiştir, yukarı ve aşağı okla`, `${h.ad}: reorder with the up and down arrows`), html: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M4 9h16M4 15h16"/></svg>' });
      const satir = el('div', { 'data-k': k }, el('button', { type: 'button', on: () => hareketAyari(k, { don: () => yine('geri'), p }) }, el('b', {}, h.ad), el('span', { class: 'sola' }, `${setMetni(h.set)}, ${Kayit.olcu(h.tur, h.hedef)}`)), tut);
      // Tutulan satır yerinden oynamaz, komşusu öbür yanına geçer: parmak satırı bırakmaz
      let y0 = null;
      tut.addEventListener('pointerdown', (e) => { y0 = e.clientY; tut.setPointerCapture(e.pointerId); satir.classList.add('tutulan'); });
      tut.addEventListener('pointermove', (e) => {
        if (y0 === null) return;
        const [once, sonra] = [satir.previousElementSibling, satir.nextElementSibling];
        const d = e.clientY - y0;
        if (once && d < -once.offsetHeight / 2) { y0 -= once.offsetHeight; satir.after(once); } else if (sonra && d > sonra.offsetHeight / 2) { y0 += sonra.offsetHeight; satir.before(sonra); }
        satir.style.transform = `translateY(${e.clientY - y0}px)`;
      });
      const birak = () => { if (y0 === null) return; y0 = null; satir.style.transform = ''; satir.classList.remove('tutulan'); kaydet(); };
      tut.addEventListener('pointerup', birak);
      tut.addEventListener('pointercancel', birak);
      tut.addEventListener('keydown', (e) => {
        const [once, sonra] = [satir.previousElementSibling, satir.nextElementSibling];
        if (e.key === 'ArrowUp' && once) satir.after(once);
        else if (e.key === 'ArrowDown' && sonra) satir.before(sonra);
        else return;
        e.preventDefault();
        kaydet();
      });
      liste.append(satir);
    }
    const adi = plan.ad || Kayit.gunNo(no);
    const adD = el('button', { type: 'button', class: 'yuvarlak', 'aria-label': iki('Adını değiştir', 'Rename'), html: Dock.simge('duzenle', 28), on: () => {
      const a = el('input', { type: 'text', class: 'alan', maxlength: '30', placeholder: Kayit.gunNo(no), 'aria-label': iki('Günün adı', 'Name of the day'), autocomplete: 'off', value: plan.ad || '' });
      const kapat = sayfa(iki('Günün adı', 'Name of the day'), el('h2', {}, iki('Günün adı', 'Name of the day')), a, el('div', { class: 'yigin' }, dugme(iki('Kaydet', 'Save'), () => { degistir('plan', gunAc(no), { ad: a.value.trim().replace(/\s+/g, ' ') }); kapat(); yine(); })));
      a.focus();
    } });
    const sporKoy = () => {
      const o = { spor: plan.spor || 'hali', ad: plan.sporAd || '' };
      const d = dugme(iki('Kaydet', 'Save'), () => { degistir('plan', gunAc(no), { spor: o.spor, sporAd: o.spor === 'baska' ? Dock.basHarf(o.ad) : '' }); kapat(); yine(); });
      const kapat = sayfa(iki('Hangi spor?', 'Which sport?'), el('h2', {}, iki('Hangi spor?', 'Which sport?')), sporSecimi(o, (eksik) => { d.disabled = eksik; }), el('div', { class: 'yigin' }, d));
    };
    const disarida = no > Kayit.gunSayisi(S);
    /** Gün yerinde kalır, içi boşalır. Programın dışındaki gün bütünüyle gider. Yapılanlar ve gelişim durur */
    const bosalt = () => {
      const { z: _z, ...once } = S.plan[p];
      const geriye = (don2) => geriAl(iki(`${adi} ${disarida ? 'silindi' : 'boşaltıldı'}`, `${adi} ${disarida ? 'deleted' : 'cleared'}`), () => { koy('plan', p, once); don2(); });
      if (disarida) { degistir('plan', p, { sil: true }); return programSayfasi('geri', geriye(() => gunSayfasi(no, {}, null))); }
      koy('plan', p, { h: '', s: once.s });
      yine(null, geriye(() => yine()));
    };
    const ekle = (sinif) => dugme(plan.spor ? iki('Yerine hareket ekle', 'Use exercises instead') : iki('Hareket ekle', 'Add an exercise'), () => hareketEkle(plan, { don: () => yine('geri'), sonra: () => yine('geri') }), sinif);
    const kurulu = Kayit.kurulu(plan);
    const govde = [docklu(ust(adi, adD, geri)), el('div', { class: 'orta' }, silinen, vucut(Kayit.planKaslari(S, [plan]), 'orta1'),
      plan.spor ? serit(gunSporu(plan), iki('Dokunup değiştir', 'Tap to change'), sporKoy) : plan.h.length > 0 ? liste : el('p', { class: 'ortali sola' }, iki('Hareket ekledikçe çalışan yerler boyanır.', 'As you add exercises, the muscles they work get painted.')),
      el('div', { class: 'yigin', style: 'margin-top:16px' }, ekle(kurulu ? 'dugme bos' : 'dugme'), !plan.spor && dugme(iki('Yerine başka bir spor koy', 'Use another sport instead'), sporKoy, 'yazi ortaYazi'),
        disarida && kurulu && !S.acik && dugme(iki('Sırada bu olsun', 'Do this one next'), () => { koy('tek', 'secili', { id: p }); eve(); }, 'yazi ortaYazi'),
        kurulu && !(S.acik && S.acik.p === p) && dugme(disarida ? iki('Bu günü sil', 'Delete this day') : iki('Bu günü boşalt', 'Clear this day'), bosalt, 'yazi tehlike ortaYazi')))];
    if (yon === 'ileri') iceri(...govde);
    else goster(yon, ...govde);
  }

  // ---- ayarlar ----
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
      const l = (zincirler || []).filter((c) => !c.archived && !c.quit);
      const bagla = (z) => {
        koy('tek', 'zincir', z || { id: '', ad: '' });
        S.bekleyen = z ? Object.fromEntries(Kayit.isaretliGunler(S).map((g) => [g, 1])) : {};
        S.bilinen = null;
        yaz();
        kapat();
        Promise.resolve(esitliyor).then(() => esitle()).then(sonra);
      };
      kutu.replaceChildren(...[
        ...l.map((c) => {
          const sec = zincir() && zincir().id === c.id;
          return el('button', { type: 'button', class: sec ? 'sira sec' : 'sira', 'aria-pressed': String(!!sec), on: () => bagla({ id: c.id, ad: c.name }) }, el('span', {}, c.name), sec && el('span', { html: ikon('tik', 22) }));
        }),
        l.length > 0 && el('p', { class: 'sola' }, iki('Spor yaptığın günler o zincirde “Yaptım” olarak işaretlenir.', 'The days you work out are marked as “I did it” in that chain.')),
        !zincirler && el('p', { class: 'sola' }, hesapHata || iki('Zincirler getirilemedi. İnternetini kontrol et.', 'Couldn’t get your chains. Check your internet.')),
        zincirler && !l.some((c) => c.id.startsWith('yan-spor')) && dugme(iki('Yeni Spor zinciri aç', 'Start a new Workout chain'), async () => {
          const B = kaynak();
          try {
            const yeni = { ...B.yeniZincir({ uygulama: 'spor', ad: iki('Spor', 'Workout'), birakma: false, hafta: 3, saat: '19:00', bas: Kayit.isaretliGunler(S)[0] || bugun() }), id: Dock.yeniKimlik('spor', zincirler) };
            await B.zincirAc(S.uid, yeni);
            bagla({ id: yeni.id, ad: yeni.name });
          } catch (e) { kutu.append(el('p', { class: 'hata' }, neden(e || {}))); }
        }, 'dugme bos'),
        zincir() ? dugme(iki('Bağlantıyı kaldır', 'Remove the link'), () => bagla(null), 'dugme bos') : bagSor() && dugme(iki('Zincire işlenmesin', 'Don’t mark a chain'), () => bagla(null), 'yazi', { style: 'align-self:center' }),
      ].filter(Boolean));
    };
    const bekle = (n) => (kaynak() || n <= 0 ? Promise.resolve() : new Promise((ok) => setTimeout(ok, 150)).then(() => bekle(n - 1)));
    bekle(20).then(() => Promise.resolve(esitliyor)).then(() => esitle()).then(doldur);
  }
  /** Resim, ad soyad ve e-posta. Resim açılmazsa yerine güneş gelir */
  function kisiKarti() {
    const B = window.SporBulut;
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
      const govde = [
        docklu(Dock.ayarBasi(eve)),
        el('div', { class: 'orta', 'data-ayar': '1' },
          Dock.ayarKarti(S.uid && (hesap || !oturumBelli)
            ? [kisiKarti(), el('p', { class: 'sola', style: 'margin-top:12px' }, iki('Antrenmanların hesabında durur, her cihazda açılır. Adını ve resmini Günebakan’dan değiştirirsin.', 'Your workouts are kept in your account and open on every device. You can change your name and picture in Günebakan.')), dugme(iki('Çıkış yap', 'Sign out'), cikis, 'kucuk')]
            : [el('b', {}, S.uid ? iki('Oturumun kapandı', 'You’ve been signed out') : iki('Kaydın yalnızca bu cihazda', 'Your data is only on this device')), el('p', {}, S.uid ? iki('Girince buradaki kaydın hesabına gider.', 'When you sign in, the data here goes to your account.') : iki(`${Dock.kayip()} Günebakan’da kullandığın hesapla girersen hesabında da durur.`, `${Dock.kayip()} If you sign in with the account you use in Günebakan, it’s kept there too.`)), giris], hata),
          Dock.ayarSatiri({ ad: 'zincir', baslik: iki('Günebakan zinciri', 'Günebakan chain'), not: zincir() ? zincir().ad : iki('Bağlı değil, dokunup seç', 'Not linked, tap to choose'), kisa: true, on: () => zincirSec(() => ekran.querySelector('[data-ayar]') && ciz(null)) }),
          Dock.ayarSatiri({ ad: 'saat', baslik: iki('Dinlenme süresi', 'Rest time'), not: iki(`Setler arasında ${sureMetni(ayar().dinlen)}`, `${sureMetni(ayar().dinlen)} between sets`), on: () => {
            let v = ayar().dinlen;
            const kapat = sayfa(iki('Dinlenme süresi', 'Rest time'), el('h2', {}, iki('Dinlenme süresi', 'Rest time')), el('p', { class: 'sola' }, iki('Bir hareketin dinlenmesini kendi ayarından değiştirdiysen orada o geçerlidir.', 'If you’ve set a different rest for an exercise in its own settings, that one is used there.')), adimla({ ad: iki('Dinlenme süresi', 'Rest time'), birim: iki('dakika', 'min'), adim: 15, az: 15, cok: 600, yaz: Kayit.saat, oku: sureOku }, v, (x) => { v = x; }), el('div', { class: 'yigin' }, dugme(iki('Kaydet', 'Save'), () => { degistir('tek', 'ayar', { dinlen: v }); kapat(); ciz(null); })));
          } }),
          Dock.ayarSatiri({ ad: 'ses', baslik: iki('Dinlenme bitince ses', 'Sound when rest ends'), not: iki('Kısa bir çan sesi', 'A short bell'), acik: !!ayar().ses, on: () => { degistir('tek', 'ayar', { ses: ayar().ses ? 0 : 1 }); ciz(null); if (ayar().ses) { sesAc(); can(); } } }),
          !!navigator.wakeLock && Dock.ayarSatiri({ ad: 'ekran', baslik: iki('Ekran açık kalsın', 'Keep the screen on'), not: iki('Yalnızca antrenmanda', 'Only during a workout'), acik: !!ayar().ekran, on: () => { degistir('tek', 'ayar', { ekran: ayar().ekran ? 0 : 1 }); ciz(null); } }),
          Dock.ayarSatiri({ ad: 'halter', baslik: iki('Ağırlık birimi', 'Weight unit'), not: agirlikBirimi() === 'lb' ? iki('Libre', 'Pounds') : iki('Kilogram', 'Kilograms'), on: () => {
            const kapat = sayfa(iki('Ağırlık birimi', 'Weight unit'), el('h2', {}, iki('Ağırlık birimi', 'Weight unit')), el('p', { class: 'sola' }, iki('Eski kayıtların da bu birime çevrilir.', 'Your earlier entries are shown in this unit too.')), el('div', { class: 'yigin' }, [['kg', iki('Kilogram', 'Kilograms'), agirlikBirimi() !== 'lb'], ['lb', iki('Libre', 'Pounds'), agirlikBirimi() === 'lb']].map(([b, y, sec]) => el('button', { type: 'button', class: sec ? 'sira sec' : 'sira', 'aria-pressed': String(sec), on: () => { degistir('tek', 'ayar', { birim: b }); kapat(); ciz(null); } }, el('span', {}, y), sec && el('span', { html: ikon('tik', 22) })))));
          } }),
          Dock.ayarSatiri({ ad: 'yedek', baslik: iki('Kaydın', 'Your data'), not: iki('Yedeğini al ya da geri yükle', 'Back up or restore'), href: '../backup' }),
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
        // Gönderilmemiş kayıt kaybolmasın: önce hesaba yazılır
        await Promise.resolve(esitliyor);
        if (!(await esitle())) {
          evet.disabled = false;
          not.textContent = iki('Son kaydın hesabına gönderilemedi. İnternete bağlanıp yeniden dene.', 'Couldn’t send your latest data to your account. Go online and try again.');
          return;
        }
        try {
          await window.SporBulut.cikis();
        } catch (e) { /* oturum zaten kapalı olabilir */ }
        clearTimeout(bekleyenEsitleme);
        hesap = null;
        profil = null;
        zincirler = null;
        yanlar = {};
        S = Kayit.bos();
        yaz(true);
        // Giriş tek yerde yapılır: Günebakan'ın karşılamasına dönülür
        location.replace('../');
      });
      const kapat = sayfa(iki('Çıkış yap', 'Sign out'), el('h2', {}, iki('Çıkış yapılsın mı?', 'Sign out?')), el('p', { class: 'sola' }, iki('Günebakan’dan ve öteki yan uygulamalardan da çıkılır. Kaydın hesabında kalır, bu cihazdan silinir.', 'This also signs you out of Günebakan and the other side apps. Your data stays in your account and is removed from this device.')), el('div', { class: 'yigin' }, evet, dugme(iki('Vazgeç', 'Cancel'), () => kapat(), 'dugme bos')), not);
    };
    ciz('ileri');
  }

  // ---- açılış ----
  /** Uygulama açık kalıp gün değişirse ana ekran yenilenir */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !S) return;
    const ev = ekran.querySelector('[data-ev]');
    if (ev && !acikSayfa && ev.dataset.ev !== bugun()) ana(null);
    uyanikKal();
    esitle();
  });
  document.title = AD;
  logoCizim = document.getElementById('logo').innerHTML;
  S = oku();
  Dock.yedekAl(KEY, S, Kayit);
  ana(null);
  // Antrenmanın ortasında kapanıp açıldıysa doğrudan oraya döner
  // Bugün'deki "Başla" da doğrudan antrenmanı açar (?is=1). Daha hareket yoksa ana ekranda ilk hareket eklenir
  const isle = Dock.istek('is');
  const sirada = S.girdi && Kayit.siradaki(S);
  if (S.acik && (isle || Date.now() - (S.acik.son || S.acik.b) < 2 * 36e5)) antrenman();
  else if (isle && sirada && sirada.spor) baskaSpor(sirada);
  else if (isle && sirada && sirada.h.length) basla(sirada.id);
  esitle();
  bulutuAc();
  // Yeni sürüm gelince yalnızca ana ekranda ya da kayıt beklenirken, açık sayfa yokken tazelenir
  Dock.surumIzle('/gunebakan/spor/', () => !!S && !document.querySelector('.perde') && !!ekran.querySelector('[data-ev], [data-bekle]'));
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('/gunebakan/spor/sw.js').catch(() => {});
})();
