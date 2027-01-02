/* Kitap Oku: basılı kitapta kaldığın yer. Kayıt cihazda durur, giriş yapılırsa Google hesabına da yazılır. */
(() => {
  'use strict';
  const { cogul, iki } = Dock;
  const AD = Dock.ADLAR.kitap;
  const KEY = 'kitap/v1';
  const ekran = document.getElementById('ekran');
  let S;
  let logoCizim = '';
  const DURUM = { okuyorum: iki('Okuyorum', 'Reading'), sirada: iki('Sırada', 'Next'), bitti: iki('Bitti', 'Done'), yarim: iki('Yarım', 'Paused') };

  // ---- tarih ----
  const isoGun = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const bugun = () => isoGun(new Date());
  /** Bu kadar gün okunmayan kitapta ana ekran dönüşe göre konuşur */
  const ARA = 10;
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
  /** yalniz: hesaba gitmeyecek değişiklik (çalışan süre gibi) */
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
  /** Okuma eklenen, değişen ya da silinen günün işareti Günebakan'a gider */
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
    Dock.dockKoy(dockta ? { aktif: 'bugun', uygulama: 'kitap' } : null);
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
  /** Uzun kitap adı başlıkta küçülür, ekranı doldurmaz */
  const ust = (yazi, sag, geri = eve) => el('div', { class: 'ust' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': iki('Geri', 'Back'), on: geri, html: ikon('geri', 26) }), el('h1', { class: yazi.length > 24 ? 'uzun' : null }, yazi), sag && el('span', {}, sag));
  /** Silinenin yerinde durur: ekrandan çıkana kadar geri alınabilir */
  const geriAl = (yazi, on) => el('div', { class: 'geriAl' }, el('span', { role: 'status' }, yazi), dugme(iki('Geri al', 'Undo'), on, 'kucuk'));
  const serit = (baslik, yazi, on, sinif = 'serit', ad = null) => el('button', { type: 'button', class: sinif, on }, ad && Dock.im(ad), el('span', {}, el('b', {}, baslik), el('span', {}, yazi)), el('span', { html: ikon('ileri', 22) }));
  /** Haftanın halkası, çizimi ortak/halka.js. parca: 1 yapıldı. sirada: sıradaki parça, kor durur */
  const halka = (parca, sayi, alt, { sirada = -1, yeni = -1, sinif = '', etiket = '' } = {}) =>
    el('div', { class: `halka ${sinif}${parca.length && parca.every((d) => d === 1) ? ' tam' : ''}`, role: 'img', 'aria-label': etiket || `${sayi} ${alt}` }, el('div', { html: Dock.halkaSvg(parca, { sirada, yeni }) }), el('div', { class: 'sayi', 'aria-hidden': 'true' }, el('b', {}, sayi), el('span', {}, alt)));
  let no = 0;
  const sayac = (soru, birim, deger, { adim = 1, az = 1, cok = 99 }, degisti) => {
    const id = `s-${++no}`;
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
  const kaynak = () => (S.uid ? (hesap && S.uid === hesap.uid && window.KitapBulut) || null : hesap ? null : Dock.yerel('kitap'));
  /** Zincire işlensin mi, daha seçilmedi */
  const bagSor = () => !S.tek.zincir && !!Kayit.kitaplar(S).length && !!kaynak();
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
      const karar = Dock.bagKarari({ uygulama: 'kitap', zincirler, ozet: uzak.ozet, z: tek('zincir').z, secildi: !!S.tek.zincir });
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
      if (z && ilk < z.start && Dock.kendiZinciri('kitap', z)) {
        await B.baslat(uid, z.id, ilk);
        z.start = ilk;
      }
      if (z) {
        // Halka burada da oradaki hedefle çizilir
        const t = B.zincirBilgisi(z, bugun());
        const { z: _z, ...simdi } = zincir();
        if (!Kayit.ayni(t, simdi)) S.tek.zincir = { ...t, z: Date.now() };
        const al = B.gelenler({ zincir: z, bilinen: S.bilinen, bekleyen: S.bekleyen, kendi: (g) => Kayit.gunDurumu(S, g), bas: z.start, bugun: bugun() });
        // Oradan kalkan işaret, okuma kaydını silmez
        for (const g of Object.keys(al)) S.gun[g] = { d: al[g] === 1 ? 1 : Object.values(S.okuma).some((o) => !o.sil && o.g === g) ? 0 : null, z: Date.now() };
        // Yarına bir satır Günebakan'da değiştirildiyse burada da değişir
        if (!S.satir)
          for (const [g, m] of Object.entries(z.next || {})) {
            const l = Object.entries(S.okuma).filter(([, x]) => !x.sil && x.g === g).sort((a, b) => (a[0] < b[0] ? 1 : -1));
            // O gün iki kez okunduysa ilkinin satırı ikinciye geçmez
            const o = l.find(([, x]) => x.satir) || l[0];
            if (o && m && !l.some(([, x]) => x.satir === m)) S.okuma[o[0]] = { ...o[1], satir: m, z: Date.now() };
          }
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
        const satir = S.satir;
        if (satir) {
          await B.satirYaz(uid, z.id, satir.g, satir.m);
          if (S.satir === satir) S.satir = null;
        }
        yaz(true);
      }
      const yazilar = () => ({ haftalar: Kayit.haftalar(S), aylar: Kayit.aylar(S), izler: Kayit.izler(S) });
      const ozet = { zincir: z ? z.id : '', ...Dock.dilIle('tr', yazilar), en: Dock.dilIle('en', yazilar), sozler: Kayit.sozler(S), z: tek('zincir').z || 0 };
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
    const B = window.KitapBulut;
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
      window.KitapBulut = window.BulutKur('kitap');
      window.KitapBulut.dinle(hesabaBaglan);
      window.KitapBulut.donus.then((d) => d && donusBitti(), donusBitti);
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
  /** Ana ekranın başı: açık kitap. Sol yaprak okunan, yanar; sağ yaprak kalan. İki yandaki kat sayısı ne kadar ilerlediğini söyler */
  const acikKitap = ({ oran = 0, sol, solAlt, sag, sagAlt, etiket, on }) => {
    const SOL = 'M195 130C172 112 112 106 52 116V322C112 312 172 318 195 336Z';
    const SAG = 'M195 130C218 112 278 106 338 116V322C278 312 218 318 195 336Z';
    const r = Math.max(0, Math.min(1, oran));
    const kat = (n, d, yon, ek) => Array.from({ length: n }, (_, i) => `<path transform="translate(${((n - i) * 1.7 * yon).toFixed(1)} ${((n - i) * 1.3).toFixed(1)})" d="${d}" ${ek}/>`).join('');
    const yazi = (x, y, f, t, renk, kalin) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${f}"${kalin ? ' font-weight="500"' : ''} fill="${renk}">${t}</text>`;
    const boy = (t, f) => (t.length > 3 ? f * (3.4 / t.length) : f).toFixed(0);
    const kim = `a${++no}`;
    const var_ = r > 0;
    const svg = (ic, ek = '') => `<svg${ek} viewBox="24 96 342 262" aria-hidden="true">${ic}</svg>`;
    return el(on ? 'button' : 'div', { class: 'acikKitap', ...(on ? { type: 'button', on } : { role: 'img' }), 'aria-label': etiket, html: `${var_ ? svg(`<path d="${SOL}" fill="var(--sea)"/>`, ' class="isik"') : ''}${svg(`<defs><linearGradient id="${kim}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--g-acik)"/><stop offset="1" stop-color="var(--sea)"/></linearGradient></defs>${kat(1 + Math.round(11 * (1 - r)), SAG, 1, 'fill="var(--g-white)" stroke="var(--g-template)" stroke-width="1.3"')}${kat(1 + Math.round(11 * r), SOL, -1, var_ ? 'fill="var(--g-kor)" stroke="var(--sea)" stroke-width="1.3"' : 'fill="var(--g-white)" stroke="var(--g-template)" stroke-width="1.3"')}<path d="${SAG}" fill="var(--g-template)"/><path d="${SOL}" fill="${var_ ? `url(#${kim})` : 'var(--g-kutu)'}"/>${yazi(122, 222, boy(sol, 50), sol, var_ ? 'var(--on)' : 'var(--ink)', 1)}${yazi(122, 250, 17, solAlt, var_ ? 'var(--on)' : 'var(--mute)')}${sag ? yazi(268, 222, boy(sag, 38), sag, 'var(--ink)', 1) + yazi(268, 250, 17, sagAlt, 'var(--g-soft)') : ''}`)}` });
  };
  /** Küçük kitap: okunan kadarı yanar */
  const kitapCizim = (oran, w = 74, h = 104) => {
    const r = Math.max(0, Math.min(1, oran));
    const y = h * (1 - r);
    const kim = `k${++no}`;
    return el('span', { class: 'kitapCizim', 'aria-hidden': 'true', html: `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><clipPath id="${kim}"><rect width="${w}" height="${h}" rx="9"/></clipPath><g clip-path="url(#${kim})"><path d="M0 0H${w}V${h}H0Z" fill="var(--g-template)"/><path d="M0 ${y.toFixed(1)}H${w}V${h}H0Z" fill="var(--sea)"/><path d="M0 0H11V${h}H0Z" fill="var(--g-white)" opacity=".28"/></g></svg>` });
  };
  const RENK = ['var(--raf1)', 'var(--sea)', 'var(--raf2)', 'var(--raf3)'];
  /** Sırtın üstündeki yazı: açık renkli sırtta koyu */
  const SIRT_YAZI = ['var(--on)', 'var(--on)', 'var(--ink)', 'var(--ink)'];
  const karma = (t) => [...t].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 9973, 7);
  /** Bitmiş kitabın sırtı: eni ve boyu sayfa sayısından gelir */
  const sirt = (k, yeniMi) => {
    const n = karma(k.id + k.ad);
    const w = Math.round(38 + Math.min(1, k.sayfa / 700) * 30);
    const cizgili = n % 3 === 0;
    // Boy adın sığacağı kadar uzar, raf ekranı aşmasın diye bir sınırı vardır
    const h = Math.min(272, Math.max(196 + (n % 5) * 14, Math.round(k.ad.length * 15.5 * 0.56) + 36 + (cizgili ? 26 : 0)));
    const yerYazi = h - 34 - (cizgili ? 26 : 0);
    // Sığmayan ad küçülür, yine sığmazsa kesilir
    let f = 15.5;
    let ad = k.ad;
    const en = (t, p) => t.length * p * 0.56;
    if (en(ad, f) > yerYazi) f = Math.max(12.5, yerYazi / (ad.length * 0.56));
    while (en(ad, f) > yerYazi && ad.length > 4) ad = `${ad.replace(/…$/, '').slice(0, -1).trimEnd()}…`;
    const kim = `r${++no}`;
    const guvenli = ad.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
    return el('button', { type: 'button', class: yeniMi ? 'sirt yeni' : 'sirt', 'aria-label': `${k.ad}${k.yazar ? `, ${k.yazar}` : ''}`, on: () => kitapSayfasi(k.id), html: `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><clipPath id="${kim}"><rect width="${w}" height="${h}" rx="7"/></clipPath><g clip-path="url(#${kim})"><path d="M0 0H${w}V${h}H0Z" fill="${RENK[n % 4]}"/>${cizgili ? `<path d="M0 18H${w}M0 27H${w}" stroke="${SIRT_YAZI[n % 4]}" stroke-width="2.5" opacity=".55"/>` : ''}</g><text transform="translate(${w / 2 + f * 0.35} ${h - 16}) rotate(-90)" font-size="${f.toFixed(1)}" fill="${SIRT_YAZI[n % 4]}">${guvenli}</text></svg>` });
  };
  const rafCizim = (l, yeniId, bosYer) => el('div', { class: 'raf', tabindex: l.length > 5 ? '0' : null }, l.map((k) => sirt(k, k.id === yeniId)), bosYer && el('span', { class: 'bosYer', 'aria-hidden': 'true' }));
  /** Okurken her beş dakikada bir satır dolar, son satırın ucundaki nokta kaldığın yerdir */
  const satirlar = (dk) => {
    const N = 8;
    const t = dk % (N * 5);
    let o = '';
    for (let i = 0; i < N; i++) {
      const y = 26 + i * 25;
      const en = i === N - 1 ? 120 : 196 - (i % 3) * 14;
      const d = Math.max(0, Math.min(1, (t - i * 5) / 5));
      o += `<path d="M22 ${y}h${en}" stroke="var(--satir)" stroke-width="8"/>`;
      if (d > 0) o += `<path d="M22 ${y}h${(en * d).toFixed(1)}" stroke="var(--sea)" stroke-width="8"/>`;
      if (d < 1 && t >= i * 5) o += `<circle cx="${(22 + en * d + (d ? 14 : 0)).toFixed(1)}" cy="${y}" r="8" fill="var(--g-acik)"/>`;
    }
    return `<svg viewBox="0 0 240 226" fill="none" stroke-linecap="round" aria-hidden="true">${o}</svg>`;
  };

  // ---- ana ekran ----
  /** Docktaki kendi halkası */
  const halkaCiz = (sayi, alt, ek = {}) => {
    const h = Kayit.halka(S, bugun());
    return halka(Array.from({ length: h.hedef }, (_, i) => (i < h.dolu ? 1 : null)), sayi, alt, { sirada: Kayit.basladi(S, bugun()) ? Dock.siradaki(h, Kayit.fark(Kayit.pazartesi(bugun()), bugun())) : -1, etiket: iki(`${sayi} ${alt}. Bu hafta ${h.n} gün okudun, ${h.hedef ? `hedefin ${h.hedef} gün` : 'zincirin dinleniyor'}`, `${sayi} ${alt}. You read on ${cogul(h.n, 'day')} this week, ${h.hedef ? `your goal is ${cogul(h.hedef, 'day')}` : 'your chain is resting'}`), ...ek });
  };
  /** Halkanın altında yalnızca gerektiği gün duran satır: "2 gün kaldı, 1 boş günün var" (ortak/bosgun.js) */
  const bosSatir = () => {
    const h = Kayit.halka(S, bugun());
    const y = zincir() && Dock.haftaSozu({ gunler: h.gunler, hedef: h.hedef, bugun: Kayit.fark(Kayit.pazartesi(bugun()), bugun()) });
    return y && el('p', { class: 'bosGun', role: 'status' }, y);
  };
  /** Son düzlük: kitabın son onda biri. Halka kaldığı yeri değil kalan sayfayı söyler */
  const azKaldi = (id) => Kayit.yer(S, id) > 0 && Kayit.kalan(S, id) > 0 && Kayit.kalan(S, id) <= S.kitap[id].sayfa / 10;
  /** Ana ekranda kitabın adının altında: "Böyle okursan 22 Ocak’ta biter". Kalan sayfa açık kitabın üstünde yazar */
  const bitisYazi = (id) => {
    const k = S.kitap[id];
    const b = bugun();
    const p = k.hedef && k.hedef >= b && Kayit.gunluk(S, id, k.hedef, b);
    const son = Kayit.bitis(S, id, b);
    return p ? iki(`${tarih(k.hedef)} için günde ${p.hafta} sayfa`, `${p.hafta} pages a day by ${tarih(k.hedef)}`) : son ? iki(`Böyle okursan ${tarihte(son)} biter`, `At this pace you’ll finish ${tarihte(son)}`) : '';
  };
  /** "103 sayfa kaldı, 22 Ocak’ta biter". yerinde: kalan sayfa halkada yazıyorsa burada kaldığı yer durur */
  const kalanYazi = (id, yerinde) => {
    const n = Kayit.kalan(S, id);
    const bas = yerinde ? iki(`${Kayit.yer(S, id)}. sayfadasın`, `Page ${Kayit.yer(S, id)}`) : iki(`${n} sayfa kaldı`, `${cogul(n, 'page')} left`);
    const k = S.kitap[id];
    const b = bugun();
    if (k.hedef && k.hedef >= b) {
      const p = Kayit.gunluk(S, id, k.hedef, b);
      if (p) return bas + iki(`, ${tarih(k.hedef)} için günde ${p.hafta} sayfa`, `, ${p.hafta} a day by ${tarih(k.hedef)}`);
    }
    const son = Kayit.bitis(S, id, b);
    return bas + (son ? iki(`, ${tarihte(son)} biter`, `, done ${tarihte(son)}`) : '');
  };
  const haftaHalka = () => {
    const h = Kayit.halka(S, bugun());
    return kHalka(Array.from({ length: h.hedef }, (_, i) => (i < h.dolu ? 1 : null)), Kayit.basladi(S, bugun()) ? Dock.siradaki(h, Kayit.fark(Kayit.pazartesi(bugun()), bugun())) : -1, iki(`Bu hafta ${h.n} gün okudun, ${h.hedef ? `hedefin ${h.hedef} gün` : 'zincirin dinleniyor'}`, `You read on ${cogul(h.n, 'day')} this week, ${h.hedef ? `your goal is ${cogul(h.hedef, 'day')}` : 'your chain is resting'}`));
  };
  const bagSatiri = () => {
    const s = serit(iki('Zincirine de işlensin mi?', 'Mark your chain too?'), iki('Zincirini sen seçersin', 'You choose the chain'), () => zincirSec(() => ana(null)), 'serit', 'zincir');
    s.dataset.bag = '1';
    return s;
  };
  function ana(yon = 'geri') {
    if (acikSayfa) acikSayfa();
    if (!S.girdi) return ilkAcilis(yon);
    const b = bugun();
    const bas = el('div', { class: 'bas', 'data-ev': b }, marka(haftaHalka()), el('span', { class: 'basSag' }, el('button', { type: 'button', class: 'basKonu', 'aria-label': iki('Raf', 'Shelf'), on: () => raf() }, iki('Raf', 'Shelf')), el('button', { type: 'button', class: 'yuvarlak', 'aria-label': iki('Ayarlar', 'Settings'), on: ayarlar, html: Dock.simge('ayar', 28) })));
    const kapali = S.uid && oturumBelli && !hesap && serit(iki('Oturumun kapandı', 'You’ve been signed out'), iki('Kaydın yalnızca bu cihazda', 'Kept only on this device'), ayarlar, 'serit renk', 'kilit');
    const uyari = yazamadi && el('p', { class: 'uyari' }, iki('Bu tarayıcı kayıt tutmaya izin vermiyor. Gizli sekmedeysen normal sekmede aç.', 'This browser doesn’t allow saving data. If you’re in a private tab, open it in a normal one.'));
    const okuyor = Kayit.kitaplar(S, 'okuyorum');
    const sirada = Kayit.kitaplar(S, 'sirada').length;
    const id = Kayit.secili(S);
    const donen = Kayit.donen(S, b);
    const cumle = donen && serit(iki('Kitaptan bir cümle', 'A line from your book'), donen.kitap, () => donenSayfasi(donen), 'serit renk kisa', 'kitap');
    if (!id) {
      const bekleyen = Kayit.kitaplar(S, 'sirada').slice(0, 3);
      return goster(yon, bas, ((t) => acikKitap({ sol: t ? String(t) : iki('İlk', 'First'), solAlt: t ? iki('gün okudun', t === 1 ? 'day read' : 'days read') : iki('kitabın', 'book'), etiket: t ? iki(`${t} gün okudun`, `${cogul(t, 'day')} read`) : iki('İlk kitabın', 'Your first book') }))(Kayit.isaretliGunler(S).length), bosSatir(),
        el('div', { class: 'ortali', style: 'margin-top:24px' }, el('b', { style: 'font-size:calc(20px * var(--g-y2, 1))' }, Kayit.kitaplar(S).length ? iki('Sırada ne var?', 'What’s next?') : iki('Hangi kitabı okuyorsun?', 'Which book are you reading?')), el('p', { style: 'margin-top:6px' }, bekleyen.length ? iki('Sıradakilerden birini aç ya da yenisini ekle.', 'Open one from your Next shelf or add a new one.') : iki('Kitabı ekle, kaldığın sayfayı burada tut.', 'Add the book and keep your page here.'))),
        bekleyen.map((x) => serit(x.ad, [iki(`${x.sayfa} sayfa`, cogul(x.sayfa, 'page')), x.yazar].filter(Boolean).join(', '), () => kitapSayfasi(x.id), 'serit kisa', 'kitap')),
        el('div', { class: 'yigin', style: 'margin-top:20px' }, dugme(iki('Kitap ekle', 'Add a book'), () => kitapAra())), uyari, kapali, cumle);
    }
    const k = S.kitap[id];
    const y = Kayit.yer(S, id);
    const satir = Kayit.gecenSatir(S, id);
    const surer = S.sure && S.sure.k === id;
    // Uzun aradan sonra kalan sayfa değil, okuduğu yer ve altını çizdiği son cümle
    const l = Kayit.okumalar(S, id);
    const ara = !surer && l.length > 0 && Kayit.fark(l[l.length - 1].g, b) >= ARA;
    const cizili = ara && Object.values(S.alinti).filter((a) => a.k === id && a.m && !a.sil).sort((x, z) => (x.z || 0) - (z.z || 0)).pop();
    goster(yon, bas,
      acikKitap({ oran: y / k.sayfa, sol: y > 0 ? iki(`${y}.`, String(y)) : '0', solAlt: y > 0 ? iki('sayfadasın', 'your page') : iki('sayfa', 'pages'), sag: String(Kayit.kalan(S, id)), sagAlt: iki('sayfa kaldı', Kayit.kalan(S, id) === 1 ? 'page left' : 'pages left'), etiket: iki(`${k.ad}: ${k.sayfa} sayfanın ${y} tanesi bitti. Kitabı aç`, `${k.ad}: ${y} of ${cogul(k.sayfa, 'page')} read. Open the book`), on: () => kitapSayfasi(id) }), bosSatir(),
      el('button', { type: 'button', class: 'kartAd', on: () => kitapSayfasi(id) }, el('span', {}, el('b', {}, k.ad), el('span', { class: 'sola' }, ara ? iki(`${y} sayfa okudun, yerin duruyor`, `You’ve read ${cogul(y, 'page')}, your place is kept`) : bitisYazi(id) || k.yazar), satir && el('span', { class: 'gecen' }, iki('Geçen sefer: ', 'Last time:\u00a0'), el('b', {}, satir))), el('span', { html: ikon('ileri', 22) })),
      cizili && el('div', { class: 'cizili' }, el('span', { class: 'sola' }, iki(`Altını çizdiğin son cümle${cizili.s > 0 ? `, ${cizili.s}. sayfa` : ''}`, `The last line you underlined${cizili.s > 0 ? `, page ${cizili.s}` : ''}`)), el('blockquote', {}, cizili.m)),
      el('div', { class: 'yigin', style: 'margin-top:20px' }, dugme(iki('Okudum', 'I read'), () => nerede(id), 'dugme cekti'), dugme(surer ? iki('Okumaya dön', 'Back to reading') : iki('Okumaya başla', 'Start reading'), () => okurken(id), 'dugme bos')),
      uyari, kapali,
      bagSor() && bagSatiri(),
      ara && serit(iki('Bu kitap gitmiyor mu?', 'Is this book not working?'), iki('Yarım rafına kaldırabilirsin', 'Move it to the Paused shelf'), () => kitapSayfasi(id), 'serit', 'raf'),
      !cizili && cumle,
      okuyor.filter((x) => x.id !== id).slice(0, 2).map((x) => serit(x.ad, iki(`${Kayit.yer(S, x.id)}. sayfadasın`, `You’re on page ${Kayit.yer(S, x.id)}`), () => { koy('tek', 'secili', { id: x.id }); ana('ileri'); }, 'serit kisa', 'kitap')));
  }
  function donenSayfasi(d) {
    const kapat = sayfa(iki('Kitaptan bir cümle', 'A line from your book'), el('h2', {}, d.kitap), el('blockquote', {}, d.m), d.s > 0 && el('p', { class: 'sola' }, iki(`${d.s}. sayfa`, `Page ${d.s}`)), el('div', { class: 'yigin' }, dugme(iki('Tamam', 'OK'), () => { degistir('alinti', d.id, { goz: d.kez, son: bugun() }); kapat(); ana(null); })));
  }

  // ---- kitap ekleme ----
  function kitapAra(ilk = '') {
    const sonuc = el('div', { class: 'yigin', style: 'margin-top:16px' });
    const durum = el('p', { class: 'sola', role: 'status', style: 'margin-top:12px' }, iki('Adını ya da arkasındaki ISBN numarasını yaz.', 'Type its title or the ISBN on the back.'));
    const kutu = el('input', { type: 'search', class: 'araKutu', placeholder: iki('Kitap adı, yazar ya da ISBN', 'Title, author or ISBN'), 'aria-label': iki('Kitap ara', 'Search for a book'), autocomplete: 'off', enterkeyhint: 'search', maxlength: '120', value: ilk });
    let sira = 0;
    let bekle = 0;
    let kesici = null;
    // Aynı yazıya dönünce kaynağa yeniden sorulmaz
    const gelen = new Map();
    const satir = (k) => {
      const dil = Arama.dilAdi(k.dil);
      return el('button', { type: 'button', class: 'serit sonuc kisa', on: () => baski(k) }, el('span', {}, el('b', {}, k.ad), el('span', {}, dil && el('span', { class: 'dil' }, dil), dil && ' ', [k.sayfa ? iki(`${k.sayfa} sayfa`, cogul(k.sayfa, 'page')) : '', k.yazar].filter(Boolean).join(', '))), el('span', { class: 'ekle', html: ikon('arti', 20) }));
    };
    const ara = async () => {
      const q = kutu.value.trim();
      const bu = ++sira;
      if (kesici) kesici.abort();
      if (q.length < 3) {
        sonuc.replaceChildren();
        durum.textContent = iki('Adını ya da arkasındaki ISBN numarasını yaz.', 'Type its title or the ISBN on the back.');
        return;
      }
      durum.textContent = iki('Aranıyor', 'Searching');
      const kes = window.AbortController ? new AbortController() : null;
      kesici = kes;
      const zaman = setTimeout(() => kes && kes.abort(), 12000);
      const getir = async (adres) => {
        if (gelen.has(adres)) return gelen.get(adres);
        const r = await fetch(adres, { signal: kes ? kes.signal : undefined });
        if (!r.ok) throw new Error(String(r.status));
        const c = await r.json();
        gelen.set(adres, c);
        return c;
      };
      try {
        await Arama.bul(q, { getir, ciz: (l) => {
          if (bu !== sira) return;
          sonuc.replaceChildren(...l.map(satir));
          durum.textContent = l.length ? iki('Sayfa sayısı baskıya göre değişir, sonraki adımda düzeltirsin.', 'Page counts vary by edition, you can correct it in the next step.') : iki('Bulunamadı. Aşağıdan elle ekleyebilirsin.', 'Nothing found. You can add it by hand below.');
        } });
      } catch (e) {
        if (bu !== sira) return;
        sonuc.replaceChildren();
        durum.textContent = navigator.onLine ? iki('Arama şu an çalışmıyor. Aşağıdan elle ekleyebilirsin.', 'Search isn’t working right now. You can add it by hand below.') : iki('İnternet yok. Aşağıdan elle ekleyebilirsin.', 'No internet. You can add it by hand below.');
      } finally {
        clearTimeout(zaman);
      }
    };
    kutu.addEventListener('input', () => { clearTimeout(bekle); bekle = setTimeout(ara, 450); });
    kutu.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(bekle); kutu.blur(); ara(); } });
    birakirken = () => { clearTimeout(bekle); sira++; if (kesici) kesici.abort(); };
    const cik = birakirken;
    iceri(ust(iki('Kitap ekle', 'Add a book')), el('div', { class: 'orta' }, el('label', { class: 'araSatir' }, el('span', { html: Dock.simge('ara', 28) }), kutu), durum, sonuc),
      el('div', { class: 'alt' }, dugme(iki('Listede yok, elle ekle', 'Not in the list, add by hand'), () => baski({ ad: Arama.isbn(kutu.value) ? '' : kutu.value.trim(), yazar: '', sayfa: 0 }), 'dugme bos')));
    birakirken = cik;
    if (!ilk) kutu.focus({ preventScroll: true });
  }
  const yaziKutusu = (etiket, deger, attrs = {}) => {
    const id = `y${++no}`;
    const i = el('input', { id, type: 'text', class: 'alan', maxlength: '120', autocomplete: 'off', value: deger || '', ...attrs });
    return [i, el('div', {}, el('label', { class: 'etiket', for: id }, etiket), i)];
  };
  const secenek = (ad, secili, l, degisti) => {
    const kutu = el('div', { class: 'cipler', role: 'radiogroup', 'aria-label': ad });
    for (const [k, y] of l) kutu.append(dugme(y, (e) => { [...kutu.children].forEach((x) => x.setAttribute('aria-checked', String(x === e.currentTarget))); degisti(k); }, 'cip', { role: 'radio', 'aria-checked': String(k === secili) }));
    return kutu;
  };
  /** Dört raf yan yana, tek sıra */
  const rafSec = (ad, secili, degisti) => {
    const kutu = secenek(ad, secili, Object.entries(DURUM), degisti);
    kutu.classList.add('sekme');
    return kutu;
  };
  /** Yeni kitabın ya da var olan kitabın bilgileri */
  function baski(k, id = null) {
    const o = { sayfa: k.sayfa || 0, ilk: k.ilk || 0, durum: k.durum || 'okuyorum' };
    const [ad, adK] = yaziKutusu(iki('Kitabın adı', 'Book title'), k.ad);
    const [yazar, yazarK] = yaziKutusu(iki('Yazarı', 'Author'), k.yazar, { maxlength: '80' });
    const hata = el('p', { class: 'hata', role: 'status' });
    const yerSor = el('div', {}, sayac(iki('Şu an kaçıncı sayfadasın?', 'Which page are you on now?'), '', o.ilk, { az: 0, cok: 9999 }, (v) => { o.ilk = v; }));
    const d = dugme(id ? iki('Kaydet', 'Save') : iki('Rafa koy', 'Put it on the shelf'), () => {
      const yazi = ad.value.trim();
      if (!yazi) { hata.textContent = iki('Kitabın adını yaz.', 'Type the title of the book.'); return ad.focus(); }
      if (!(o.sayfa > 0)) { hata.textContent = iki('Son sayfasının numarasını yaz.', 'Type the number of its last page.'); return; }
      const enAz = id ? Kayit.yer(S, id) : o.durum === 'okuyorum' ? o.ilk + 1 : 1;
      if (o.sayfa < enAz) { hata.textContent = iki(`Son sayfa ${enAz} ya da daha büyük olmalı.`, `The last page must be ${enAz} or more.`); return; }
      if (id) degistir('kitap', id, { ad: yazi, yazar: yazar.value.trim(), sayfa: o.sayfa });
      else {
        const yeni = kimlik();
        const oku2 = o.durum === 'okuyorum';
        koy('kitap', yeni, { ad: yazi, yazar: yazar.value.trim(), sayfa: o.sayfa, durum: o.durum, ilk: oku2 ? o.ilk : 0, bas: oku2 ? bugun() : '' });
        if (oku2) koy('tek', 'secili', { id: yeni });
      }
      eve();
    });
    iceri(ust(id ? iki('Kitabı düzelt', 'Edit the book') : iki('Kitabın bilgileri', 'Book details'), null, id ? () => kitapSayfasi(id) : () => kitapAra(k.ad)), el('div', { class: 'orta' }, adK, yazarK,
      sayac(iki('Son sayfası kaç?', 'What’s its last page?'), '', o.sayfa, { az: 0, cok: 9999 }, (v) => { o.sayfa = v; hata.textContent = ''; }),
      !id && yerSor,
      !id && el('p', { class: 'etiket' }, iki('Nereye koyalım?', 'Where should it go?')),
      !id && secenek(iki('Nereye koyalım', 'Where should it go'), o.durum, [['okuyorum', iki('Okuyorum', 'Reading')], ['sirada', iki('Sırada', 'Next')]], (v) => { o.durum = v; yerSor.hidden = v !== 'okuyorum'; })),
      el('div', { class: 'alt' }, hata, d));
  }

  // ---- okurken ----
  const gecenDk = () => (S.sure ? (S.sure.top + (S.sure.b ? Math.max(0, Date.now() - S.sure.b) : 0)) / 60e3 : 0);
  function okurken(id) {
    // Başka bir kitabın süresi işliyorsa önce o kapanır
    if (S.sure && S.sure.k !== id && S.kitap[S.sure.k] && gecenDk() >= 1) {
      const oteki = S.sure.k;
      const kapat = sayfa(iki('Süre işliyor', 'The timer is running'), el('h2', {}, iki(`“${S.kitap[oteki].ad}” için süre işliyor`, `The timer is running for “${S.kitap[oteki].ad}”`)), el('p', { class: 'sola' }, iki(`${Math.floor(gecenDk())} dakika oldu.`, `It’s been ${cogul(Math.floor(gecenDk()), 'minute')}.`)), el('div', { class: 'yigin' }, dugme(iki('Önce onu kaydet', 'Save that one first'), () => { kapat(); nerede(oteki); }), dugme(iki('Sil, bunu başlat', 'Delete it, start this one'), () => { S.sure = null; kapat(); okurken(id); }, 'dugme bos')));
      return;
    }
    if (!S.sure || S.sure.k !== id) {
      S.sure = { k: id, b: Date.now(), top: 0 };
      yaz(true);
    }
    const satir = Kayit.gecenSatir(S, id);
    const sayi = el('b', {});
    const cizim = el('div', { class: 'satirlar' });
    const ara = dugme('', () => {
      S.sure = S.sure.b ? { ...S.sure, b: 0, top: S.sure.top + Math.max(0, Date.now() - S.sure.b) } : { ...S.sure, b: Date.now() };
      yaz(true);
      ciz();
    }, 'dugme bos');
    const alt = el('p', { class: 'sessiz' });
    const ciz = () => {
      if (!S.sure) return;
      const dk = gecenDk();
      sayi.textContent = String(Math.floor(dk));
      cizim.innerHTML = satirlar(dk);
      ara.textContent = S.sure.b ? iki('Ara ver', 'Pause') : iki('Sürdür', 'Resume');
      alt.textContent = S.sure.b ? iki('Ekranı kapatabilirsin, süre işler.', 'You can turn the screen off, the timer keeps going.') : iki('Süre durdu.', 'The timer is paused.');
    };
    ciz();
    const saat = setInterval(ciz, 5000);
    const vazgec = el('button', { type: 'button', class: 'yuvarlak', 'aria-label': iki('Süreyi bırak', 'Stop the timer'), html: ikon('kapat', 26), on: () => {
      if (gecenDk() < 1) { S.sure = null; yaz(true); return eve(); }
      const kapat = sayfa(iki('Süreyi bırak', 'Stop the timer'), el('h2', {}, iki('Süre silinsin mi?', 'Delete this time?')), el('p', { class: 'sola' }, iki(`${Math.floor(gecenDk())} dakika kaydedilmeyecek.`, `${cogul(Math.floor(gecenDk()), 'minute')} won’t be saved.`)), el('div', { class: 'yigin' }, dugme(iki('Sil ve çık', 'Delete and leave'), () => { S.sure = null; yaz(true); kapat(); eve(); }), dugme(iki('Okumaya dön', 'Back to reading'), () => kapat(), 'dugme bos')));
    } });
    iceri(el('div', { class: 'ust', 'data-okurken': '1' }, el('h1', { style: 'padding-left:12px' }, S.kitap[id].ad), el('span', {}, vazgec)),
      el('div', { class: 'bitti' }, cizim, el('div', { class: 'buyukSayi', role: 'timer' }, sayi, el('span', {}, iki('dakika', 'min'))), el('p', { style: 'font-size:calc(18px * var(--g-y1, 1));margin-top:16px' }, iki(`${Kayit.yer(S, id)}. sayfadan başladın.`, `You started on page ${Kayit.yer(S, id)}.`)), satir && el('p', { style: 'font-size:calc(17px * var(--g-y1, 1))' }, iki('Geçen sefer: ', 'Last time:\u00a0'), el('b', { class: 'koyu' }, satir))),
      el('div', { class: 'alt' }, dugme(iki('Burada kaldım', 'I stopped here'), () => nerede(id)), ara, alt));
    ekran.classList.add('renkli');
    birakirken = () => clearInterval(saat);
  }

  // ---- nerede kaldın ----
  /** duzelt: var olan okuma kaydının kimliği */
  function nerede(id, duzelt = null) {
    const k = S.kitap[id];
    const l = Kayit.okumalar(S, id);
    const eski = duzelt ? S.okuma[duzelt] : null;
    const surer = !duzelt && S.sure && S.sure.k === id;
    const o = { g: eski ? eski.g : bugun(), s: 0, dk: eski ? eski.dk || 0 : surer ? Math.round(gecenDk()) : 0 };
    // Bir önceki yer: düzeltmede o kayıttan öncesi, dün seçilirse dünden öncesi
    const once = () => {
      const ondan = duzelt ? l.slice(0, l.findIndex((x) => x.id === duzelt)) : l.filter((x) => x.g <= o.g);
      return ondan.length ? ondan[ondan.length - 1].s : k.ilk || 0;
    };
    o.s = eski ? eski.s : once();
    const bilgi = el('p', { role: 'status', style: 'font-size:calc(18px * var(--g-y1, 1));margin-top:16px' });
    const kaydetD = dugme(iki('Kaydet', 'Save'), () => kaydet());
    const kutu = el('input', { type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: '4', 'aria-label': iki('Kaçıncı sayfadasın', 'Which page are you on'), value: String(o.s) });
    const eksi = el('button', { type: 'button', 'aria-label': iki('Bir sayfa azalt', 'One page less'), html: ikon('eksi', 26) });
    const arti = el('button', { type: 'button', 'aria-label': iki('Bir sayfa artır', 'One page more'), html: ikon('arti', 26) });
    const ciz = (elle) => {
      if (!elle) kutu.value = String(o.s);
      kutu.style.width = `${Math.max(2, kutu.value.length) + 0.3}ch`;
      const n = o.s - once();
      eksi.disabled = o.s <= 0;
      arti.disabled = o.s >= k.sayfa;
      const fazla = o.s > k.sayfa;
      bilgi.replaceChildren(...(fazla ? [iki(`Kitap ${k.sayfa} sayfa.`, `The book has ${k.sayfa} pages.`)] : o.s === k.sayfa ? [el('b', {}, iki('Kitap bitti', 'You finished the book'))] : n > 0 ? [el('b', {}, iki(`${n} sayfa`, cogul(n, 'page'))), iki(' okudun', ' read')] : n < 0 ? [iki(`Geçen sefer ${once()}. sayfadaydın`, `Last time you were on page ${once()}`)] : [iki(`${once()}. sayfadaydın`, `You were on page ${once()}`)]));
      kaydetD.disabled = fazla || (n === 0 && !(o.dk > 0) && !duzelt);
    };
    eksi.addEventListener('click', () => { o.s = Math.min(k.sayfa, o.s) - 1; ciz(); });
    arti.addEventListener('click', () => { o.s += 1; ciz(); });
    kutu.addEventListener('focus', () => kutu.select());
    kutu.addEventListener('input', () => { kutu.value = kutu.value.replace(/\D/g, ''); o.s = Number(kutu.value) || 0; ciz(true); });
    kutu.addEventListener('blur', () => ciz());
    kutu.addEventListener('keydown', (e) => e.key === 'Enter' && kutu.blur());
    const sure = el('input', { id: 'sure', type: 'text', inputmode: 'numeric', autocomplete: 'off', maxlength: '4', placeholder: '0', value: o.dk ? String(o.dk) : '' });
    sure.addEventListener('focus', () => sure.select());
    sure.addEventListener('input', () => { sure.value = sure.value.replace(/\D/g, ''); o.dk = Math.min(1440, Number(sure.value) || 0); ciz(true); });
    const satir = metinAlani(eski ? eski.satir : '', iki('Örneğin: mektubu kimin yazdığı belli değil', 'For example: we still don’t know who wrote the letter'), { id: 'satir', rows: '2', maxlength: '120' });
    // Süre tutulurken gün bellidir; gece yarısı geçtiyse o da sorulur
    const gunler = !duzelt && (!surer || Dock.geceMi()) && Kayit.fark(k.bas || bugun(), bugun()) >= 0 && el('div', { class: 'satir gunSatiri' }, el('b', {}, iki('Ne zaman', 'When')), secenek(iki('Ne zaman', 'When'), o.g, [[bugun(), iki('Bugün', 'Today')], [Kayit.ekle(bugun(), -1), iki('Dün', 'Yesterday')]], (g) => { const ayni = o.s === once(); o.g = g; if (ayni) o.s = once(); ciz(); }));
    const kaydet = () => {
      const kim = duzelt || kimlik();
      const m = satir.value.trim().replace(/\s+/g, ' ');
      const okunan = o.s - once();
      const bitti = o.s === k.sayfa;
      S.okuma[kim] = { k: id, g: o.g, s: o.s, dk: o.dk, satir: m, z: Date.now() };
      if (surer) S.sure = null;
      // Dünden önce başlanmış sayılır
      const kitap = { ...S.kitap[id], z: Date.now() };
      if (!kitap.bas || kitap.bas > o.g) kitap.bas = o.g;
      if (bitti) Object.assign(kitap, { durum: 'bitti', son: o.g });
      else if (kitap.durum !== 'okuyorum' && !duzelt) kitap.durum = 'okuyorum';
      S.kitap[id] = kitap;
      if (!duzelt) S.tek.secili = { id, z: Date.now() };
      gunGonder(o.g);
      // Günebakan'da tek satır durur: en son okumanınki
      const enSon = Object.entries(S.okuma).filter(([, x]) => !x.sil).sort((a, b) => (a[1].g + a[0] < b[1].g + b[0] ? 1 : -1))[0];
      if ((m || (eski && eski.satir)) && enSon && enSon[0] === kim) S.satir = { g: o.g, m };
      yaz();
      if (bitti && k.durum !== 'bitti') return kitapBitti(id);
      if (duzelt) return kitapSayfasi(id);
      parca(id, o.g, Math.max(0, okunan), o.dk);
    };
    ciz();
    iceri(ust(duzelt ? (o.g === bugun() ? iki('Bugünkü kayıt', 'Today’s entry') : Kayit.fark(o.g, bugun()) === 1 ? iki('Dünkü kayıt', 'Yesterday’s entry') : iki(`${tarih(o.g)} kaydı`, `Entry for ${tarih(o.g)}`)) : iki('Nerede kaldın?', 'Where did you stop?'), null, duzelt ? () => kitapSayfasi(id) : surer ? () => okurken(id) : eve),
      el('div', { class: 'orta' },
        el('div', { class: 'yerSor' }, el('p', {}, k.ad), el('div', {}, eksi, kutu, arti), bilgi),
        gunler,
        el('div', { class: 'satir sureSatiri' }, el('label', { for: 'sure' }, iki('Süre', 'Time')), el('span', {}, sure, iki(' dakika', ' min'))),
        surer && gecenDk() > 180 && el('p', { class: 'sola' }, iki('Süre açık kalmış olabilir, düzeltebilirsin.', 'The timer may have been left running, you can correct it.')),
        el('label', { class: 'etiket', for: 'satir' }, iki('Yarına bir satır', 'A line for tomorrow')), satir,
        el('p', { class: 'sola', style: 'margin-top:8px' }, iki('İsteğe bağlı. Bir dahaki sefere burada ve Günebakan’da karşına çıkar.', 'Optional. You’ll see it here and in Günebakan next time.'))),
      el('div', { class: 'alt' }, kaydetD, duzelt && dugme(iki('Bu kaydı sil', 'Delete this entry'), () => {
        S.okuma[duzelt] = { ...eski, sil: true, z: Date.now() };
        const acildi = k.durum === 'bitti' && Kayit.yer(S, id) < k.sayfa;
        if (acildi) S.kitap[id] = { ...k, durum: 'okuyorum', son: '', z: Date.now() };
        gunGonder(eski.g);
        yaz();
        kitapSayfasi(id, geriAl(iki('Okuma kaydı silindi', 'Reading entry deleted'), () => {
          S.okuma[duzelt] = { ...eski, z: Date.now() };
          if (acildi) S.kitap[id] = { ...S.kitap[id], durum: 'bitti', son: k.son, z: Date.now() };
          gunGonder(eski.g);
          yaz();
          kitapSayfasi(id);
        }));
      }, 'yazi')));
  }
  /** Günebakan'a işaretin gidip gitmediğini söyleyen kutu */
  const isaretKutusu = (g) => {
    if (!zincir()) return bagSor() && dugme(iki('Zincirine de işlensin', 'Mark my chain too'), () => zincirSec(() => ana(null)), 'yazi', { style: 'margin-top:16px' });
    // İş günü zincirine hafta sonu, tatil ve izin günü yazılmaz; okuma burada durur
    if (!Kayit.islenir(S, g)) return el('p', { class: 'sola', role: 'status', style: 'margin-top:16px' }, iki(`${g === bugun() ? 'Bugün' : 'O gün'} iş günü değil, “${zincir().ad}” zinciri değişmedi.`, `${g === bugun() ? 'Today' : 'That day'} isn’t a workday, so the “${zincir().ad}” chain didn’t change.`));
    const yazi = el('span', {}, iki('İşaretleniyor', 'Marking'));
    clearTimeout(bekleyenEsitleme);
    Promise.resolve(esitliyor).then(() => esitle()).then((oldu) => { yazi.textContent = oldu && !(g in S.bekleyen) ? iki('Günebakan’da işaretlendi', 'Marked in Günebakan') : iki('İnternet gelince Günebakan’da işaretlenecek', 'Will be marked in Günebakan once you’re online'); });
    const gunes = g === bugun() && Dock.gunesKoy(zincir().id, g);
    return el('div', { class: 'gunebakan', role: 'status' }, gunes ? el('i', { html: gunes.svg }) : el('img', { src: '../icon-192.png?v=4', alt: '' }), el('span', {}, el('b', {}, iki('Yaptım', 'I did it')), yazi, gunes && el('span', { class: 'kalan' }, gunes.yazi)));
  };
  /** Halka kapanınca arada bir kendi eski sözü (ortak/soz.js). Yoksa null */
  const eskiSoz = (g) => {
    const s = zincir() && Dock.eskiSoz({ zincir: zincir().id, hafta: Kayit.pazartesi(g), liste: Dock.sozListesi(zincirler || [], { ...yanlar, kitap: { sozler: Kayit.sozler(S) } }, zincir().id, cumleler) });
    return s && el('div', { class: 'eskiSoz' }, el('span', {}, Dock.sozYeri(s)), el('b', {}, `“${s.m}”`));
  };
  function parca(id, g, n, dk) {
    const h = Kayit.halka(S, bugun());
    const ilkMi = Object.values(S.okuma).filter((o) => !o.sil && o.g === g).length === 1 && Kayit.pazartesi(g) === Kayit.pazartesi(bugun()) && Kayit.islenir(S, g);
    const kapandi = ilkMi && h.sayilan === h.hedef;
    iceri(el('div', { class: 'bitti' },
      halkaCiz(n > 0 ? String(n) : dk > 0 ? String(dk) : iki(`${Kayit.yer(S, id)}.`, String(Kayit.yer(S, id))), n > 0 ? iki('sayfa', n === 1 ? 'page' : 'pages') : dk > 0 ? iki('dakika', dk === 1 ? 'minute' : 'minutes') : iki('sayfa', 'your page'), { yeni: ilkMi && h.sayilan <= h.hedef ? h.sayilan - 1 : -1, sinif: 'genis' }),
      el('h1', {}, kapandi ? iki('Halkan kapandı', 'Your ring is closed') : n > 0 || dk > 0 ? iki(`${Kayit.yer(S, id)}. sayfadasın`, `You’re on page ${Kayit.yer(S, id)}`) : iki('Kaldığın yer düzeldi', 'Your page is corrected')),
      (kapandi && eskiSoz(g)) || el('p', { style: 'font-size:calc(18px * var(--g-y1, 1));margin-top:8px' }, `${kapandi ? iki(`${Kayit.yer(S, id)}. sayfadasın, `, `You’re on page ${Kayit.yer(S, id)},\u00a0`) : ''}${kalanYazi(id)}.`),
      isaretKutusu(g)),
      el('div', { class: 'alt' }, dugme(...Dock.bitince([iki('Tamam', 'OK'), eve], () => Promise.resolve(esitliyor).then(() => Object.keys(S.bekleyen).length && esitle()))), dugme(iki('Alıntı ekle', 'Add a quote'), () => alintiEkle(id), 'yazi')));
    ekran.classList.add('renkli');
  }

  // ---- kitap ----
  function kitapSayfasi(id, silinen = null) {
    const k = S.kitap[id];
    if (!k || k.sil) return raf();
    const y = Kayit.yer(S, id);
    const l = Kayit.okumalar(S, id);
    const dk = Kayit.dakika(S, id);
    const n = Kayit.alintilar(S, id).length;
    const okuyor = k.durum === 'okuyorum';
    const son = okuyor ? Kayit.bitis(S, id, bugun()) : null;
    const satirlari = [
      k.bas && l.length > 0 && [iki('Başladın', 'Started'), tarih(k.bas)],
      k.durum === 'bitti' && k.son && [iki('Bitirdin', 'Finished'), tarih(k.son)],
      l.length > 0 && [iki('Okuduğun gün', 'Days read'), String(new Set(l.map((o) => o.g)).size)],
      dk > 0 && [iki('Okuduğun süre', 'Time read'), Kayit.sureYazi(dk)],
    ].filter(Boolean);
    const plan = okuyor && k.hedef ? Kayit.gunluk(S, id, k.hedef, bugun()) : null;
    iceri(docklu(ust(k.ad, null, () => eve())),
      el('div', { class: 'orta' }, silinen,
        el('div', { class: 'kart duz' }, kitapCizim(k.durum === 'bitti' ? 1 : y / k.sayfa), el('span', {}, el('b', {}, `${k.durum === 'bitti' ? k.sayfa : y} / ${k.sayfa}`), k.yazar && el('span', { class: 'sola' }, k.yazar), el('span', { class: 'sola' }, DURUM[k.durum]))),
        satirlari.length > 0 && el('div', { class: 'kayitlar' }, satirlari.map(([a, b]) => el('div', {}, el('span', {}, a), el('b', {}, b)))),
        okuyor && Kayit.kalan(S, id) > 0 && serit(iki('Ne zaman bitsin?', 'Finish by when?'), plan ? iki(`Günde ${plan.hafta} sayfa, ${tarih(k.hedef)}`, `${cogul(plan.hafta, 'page')} a day, ${tarih(k.hedef)}`) : k.hedef && k.hedef < bugun() ? iki(`${tarih(k.hedef)} geçti`, `${tarih(k.hedef)} has passed`) : son ? iki(`Bu hızla ${tarihte(son)} biter`, `At this pace, done ${tarihte(son)}`) : iki('Bir bitiş günü seç', 'Pick a day to finish'), () => bitisSayfasi(id), 'serit', 'takvim'),
        serit(iki('Alıntılar', 'Quotes'), n ? iki(`${n} cümle`, cogul(n, 'quote')) : iki('Altını çizdiklerini sakla', 'Keep what you underline'), () => (n ? alintiListesi(id) : alintiEkle(id)), 'serit', 'tirnak'),
        l.length > 0 && el('h2', {}, iki('Son okumaların', 'Your latest reading')),
        l.length > 0 && el('div', { class: 'okumalar' }, l.slice(-5).reverse().map((o) => el('button', { type: 'button', 'aria-label': iki(`${gunAdi(o.g)}, ${o.s}. sayfa, düzelt`, `${gunAdi(o.g)}, page ${o.s}, edit`), on: () => nerede(id, o.id) }, el('span', {}, gunAdi(o.g)), el('span', {}, [o.n > 0 && iki(`${o.n} sayfa`, cogul(o.n, 'page')), o.dk > 0 && Kayit.sureYazi(o.dk)].filter(Boolean).join(', ') || iki(`${o.s}. sayfa`, `page ${o.s}`)), el('span', { html: ikon('ileri', 18) })))),
        el('h2', {}, iki('Hangi rafta?', 'Which shelf?')),
        rafSec(iki('Hangi rafta?', 'Which shelf?'), k.durum, (d) => durumDegis(id, d))),
      el('div', { class: 'alt' }, okuyor ? dugme(iki('Okudum', 'I read'), () => nerede(id)) : k.durum !== 'bitti' && dugme(k.durum === 'yarim' ? iki('Kaldığım yerden oku', 'Pick up where I left off') : iki('Okumaya başla', 'Start reading'), () => durumDegis(id, 'okuyorum')),
        el('div', { class: 'yanyana' }, dugme(iki('Düzelt', 'Edit'), () => baski({ ...k }, id), 'yazi'), dugme(iki('Sil', 'Delete'), () => silSayfasi(id), 'yazi'))));
  }
  function durumDegis(id, d) {
    const k = S.kitap[id];
    if (k.durum === d) return;
    if (d === 'bitti') {
      S.kitap[id] = { ...k, durum: 'bitti', son: bugun(), bas: k.bas || bugun(), z: Date.now() };
      yaz();
      return kitapBitti(id);
    }
    if (d === 'okuyorum') S.tek.secili = { id, z: Date.now() };
    degistir('kitap', id, { durum: d, son: '', bas: k.bas || (d === 'okuyorum' ? bugun() : '') });
    kitapSayfasi(id);
  }
  function silSayfasi(id) {
    const kapat = sayfa(iki('Kitabı sil', 'Delete the book'), el('h2', {}, iki(`“${S.kitap[id].ad}” silinsin mi?`, `Delete “${S.kitap[id].ad}”?`)), el('p', { class: 'sola' }, iki('Okumaları ve alıntıları da silinir. Günebakan’daki işaretlerin kalır. Yarıda bıraktıysan “Yarım” rafına koyabilirsin.', 'Its reading entries and quotes are deleted too. Your marks in Günebakan stay. If you stopped halfway, you can move it to the “Paused” shelf.')), el('div', { class: 'yigin' }, dugme(iki('Sil', 'Delete'), () => {
      // İşaretler Günebakan'da kalsın diye okunan günler elle işaretli sayılır
      for (const o of Kayit.okumalar(S, id)) if (Kayit.gunDurumu(S, o.g) === 1) S.gun[o.g] = { d: 1, z: Date.now() };
      if (S.sure && S.sure.k === id) S.sure = null;
      degistir('kitap', id, { sil: true });
      kapat();
      eve();
    }), dugme(iki('Vazgeç', 'Cancel'), () => kapat(), 'dugme bos')));
  }
  function bitisSayfasi(id) {
    const b = bugun();
    const son = Kayit.bitis(S, id, b);
    const k = S.kitap[id];
    const pazar = Kayit.ekle(Kayit.pazartesi(b), 6);
    const adaylar = [...new Set([son && son > b ? son : null, Kayit.fark(b, pazar) >= 2 ? pazar : null, Kayit.ekle(pazar, 7), Kayit.ekle(pazar, 14), Kayit.ekle(pazar, 28)].filter(Boolean))].sort().slice(0, 4);
    let g = k.hedef && k.hedef >= b ? k.hedef : adaylar[Math.min(1, adaylar.length - 1)];
    const kutu = el('div', { class: 'plan', role: 'status' });
    const d = dugme('', () => { degistir('kitap', id, { hedef: g }); kapat(); kitapSayfasi(id); });
    const takvim = Dock.takvim(iki('Bitiş günü', 'Finish day'), b);
    takvim.min = b;
    takvim.max = Kayit.ekle(b, 365);
    const ciz = () => {
      const p = Kayit.gunluk(S, id, g, b);
      d.disabled = !p;
      d.textContent = iki(`${tarih(g)} olsun`, `Make it ${tarih(g)}`);
      if (!p) return kutu.replaceChildren(el('p', {}, iki('Bugünden sonra bir gün seç.', 'Pick a day after today.')));
      kutu.replaceChildren(el('b', {}, iki(`Günde ${p.hafta} sayfa`, `${cogul(p.hafta, 'page')} a day`)), el('p', {}, iki(`Haftada ${p.kac} gün okursan ${tamGun(g)} biter.${p.her < p.hafta ? ` Her gün okursan ${p.her} sayfa yeter.` : ''}`, `If you read ${cogul(p.kac, 'day')} a week, you’ll finish on ${tamGun(g)}.${p.her < p.hafta ? ` If you read every day, ${cogul(p.her, 'page')} is enough.` : ''}`)));
    };
    takvim.addEventListener('change', () => { if (takvim.value) { g = takvim.value; ciz(); } });
    const elde = adaylar.includes(g) ? g : 'baska';
    const cipler = secenek(iki('Bitiş günü', 'Finish day'), elde, [...adaylar.map((x) => [x, tarih(x)]), ['baska', iki('Başka gün', 'Another day')]], (x) => {
      if (x === 'baska') { takvim.value = g; cipler.after(takvim); } else { takvim.remove(); g = x; }
      ciz();
    });
    ciz();
    const kapat = sayfa(iki('Ne zaman bitsin?', 'Finish by when?'), el('h2', {}, iki('Ne zaman bitsin?', 'Finish by when?')), el('p', {}, son ? iki(`Bu hızla ${tamGun(son)} biter.`, `At this pace you’ll finish on ${tamGun(son)}.`) : iki('İki gün okuyunca bu hızla ne zaman biteceğini de söylerim.', 'After you read on two days, I’ll also tell you when you’ll finish at this pace.')), cipler, kutu, el('div', { class: 'yigin' }, d, k.hedef && dugme(iki('Gün koyma', 'Don’t set a day'), () => { degistir('kitap', id, { hedef: '' }); kapat(); kitapSayfasi(id); }, 'dugme bos')));
    if (elde === 'baska') { takvim.value = g; cipler.after(takvim); }
  }

  // ---- alıntılar ----
  function alintiEkle(id, kim = null) {
    const a = kim ? S.alinti[kim] : null;
    const o = { s: a ? a.s : Kayit.yer(S, id) };
    const m = metinAlani(a ? a.m : '', iki('Kitaptaki cümleyi buraya yaz', 'Write the line from the book here'), { id: 'cumle', rows: '5' });
    const d = dugme(iki('Sakla', 'Keep'), () => {
      koy('alinti', kim || kimlik(), { goz: 0, g: bugun(), ...(a || {}), k: id, m: m.value.trim(), s: o.s });
      alintiListesi(id);
    });
    const bak = () => { d.disabled = !m.value.trim(); };
    m.addEventListener('input', bak);
    bak();
    iceri(ust(iki('Alıntı', 'Quote'), null, () => (kim || Kayit.alintilar(S, id).length ? alintiListesi(id) : kitapSayfasi(id))), el('div', { class: 'orta' }, el('p', { class: 'sola', style: 'margin-top:8px' }, S.kitap[id].ad), el('label', { class: 'etiket', for: 'cumle' }, iki('Altını çizdiğin cümle', 'The line you underlined')), m,
      sayac(iki('Sayfa', 'Page'), '', o.s, { az: 0, cok: S.kitap[id].sayfa }, (v) => { o.s = v; }),
      el('p', { class: 'sola', style: 'margin-top:16px' }, iki('Kitap bitince bir hafta ve bir ay sonra bir kez daha karşına çıkar.', 'Once you finish the book, you’ll see it again after a week and after a month.'))),
      el('div', { class: 'alt' }, d, kim && dugme(iki('Sil', 'Delete'), () => {
        degistir('alinti', kim, { sil: true });
        (Kayit.alintilar(S, id).length ? alintiListesi : kitapSayfasi)(id, geriAl(iki('Alıntı silindi', 'Quote deleted'), () => { degistir('alinti', kim, { sil: false }); alintiListesi(id); }));
      }, 'yazi')));
  }
  function alintiListesi(id, silinen = null) {
    iceri(docklu(ust(iki('Alıntılar', 'Quotes'), null, () => kitapSayfasi(id))), el('div', { class: 'orta' }, silinen, el('p', { class: 'sola', style: 'margin-top:8px' }, S.kitap[id].ad),
      el('div', { class: 'yigin', style: 'margin-top:16px' }, Kayit.alintilar(S, id).map((a) => el('button', { type: 'button', class: 'alinti', on: () => alintiEkle(id, a.id) }, el('span', {}, a.m), el('b', {}, a.s > 0 ? iki(`${a.s}. sayfa`, `page ${a.s}`) : iki('Senden kalan', 'What stayed with you')))))),
      el('div', { class: 'alt' }, dugme(iki('Alıntı ekle', 'Add a quote'), () => alintiEkle(id))));
  }

  // ---- bitti ve raf ----
  const yilinda = (y) => Kayit.kitaplar(S, 'bitti').filter((k) => (k.son || '').slice(0, 4) === y);
  function kitapBitti(id) {
    const k = S.kitap[id];
    const yil = (k.son || bugun()).slice(0, 4);
    const l = Kayit.okumalar(S, id);
    const gun = new Set(l.map((o) => o.g)).size;
    const dk = Kayit.dakika(S, id);
    const cumle = metinAlani('', iki('İstersen yaz', 'Write if you like'), { id: 'kalan', maxlength: '200' });
    const bitir = () => {
      if (cumle.value.trim()) koy('alinti', kimlik(), { k: id, m: cumle.value.trim(), s: 0, g: bugun(), goz: 0 });
      eve();
    };
    const bugunMu = k.son === bugun() && l.some((o) => o.g === bugun());
    iceri(el('div', { class: 'bitti' }, rafCizim(yilinda(yil).slice(-6), id), el('h1', {}, iki('Kitabın bitti', 'You finished your book')), el('p', { style: 'font-size:calc(18px * var(--g-y1, 1));margin-top:8px' }, `${[iki(`${k.sayfa} sayfa`, cogul(k.sayfa, 'page')), gun > 0 && iki(`${gun} gün`, cogul(gun, 'day')), dk > 0 && Kayit.sureYazi(dk)].filter(Boolean).join(', ')}.`, el('br'), iki(`${yil} rafına kondu.`, `It’s on your ${yil} shelf.`)), bugunMu && isaretKutusu(bugun())),
      el('label', { class: 'etiket', for: 'kalan' }, iki('Bu kitaptan kalan bir cümle', 'One line that stays with you')), cumle, el('div', { class: 'alt' }, dugme(iki('Tamam', 'OK'), bitir)));
    ekran.classList.add('renkli');
  }
  let rafta = 'okuyorum';
  function raf(d) {
    if (d) rafta = d;
    else if (!Kayit.kitaplar(S, rafta).length) rafta = Object.keys(DURUM).find((x) => Kayit.kitaplar(S, x).length) || 'okuyorum';
    const l = Kayit.kitaplar(S, rafta);
    const satir = (k) => {
      const y = Kayit.yer(S, k.id);
      const n = Kayit.alintilar(S, k.id).length;
      const alt = rafta === 'bitti' ? [k.bas && k.son && k.bas !== k.son ? (k.bas.slice(0, 7) === k.son.slice(0, 7) && !uzakGun(k.son) ? Dock.aralik(utc(k.bas), utc(k.son)) : `${tarih(k.bas)} – ${tarih(k.son)}`) : k.son && tarih(k.son), n > 0 && iki(`${n} alıntı`, cogul(n, 'quote'))] : rafta === 'sirada' ? [iki(`${k.sayfa} sayfa`, cogul(k.sayfa, 'page')), k.yazar] : [iki(`${y}. sayfadasın`, `You’re on page ${y}`), iki(`${k.sayfa} sayfa`, cogul(k.sayfa, 'page'))];
      return serit(k.ad, alt.filter(Boolean).join(', '), () => kitapSayfasi(k.id), 'serit kisa', 'kitap');
    };
    const yillar = rafta === 'bitti' ? [...new Set(l.map((k) => (k.son || bugun()).slice(0, 4)))].sort().reverse() : [];
    const cipler = rafSec(iki('Raf', 'Shelf'), rafta, (x) => raf(x));
    const BOS = { okuyorum: iki('Okuduğun kitap yok.', 'You’re not reading a book right now.'), sirada: iki('Sıraya koyduğun kitap yok.', 'No books in line.'), bitti: iki('Biten kitabın sırtı burada, yılın rafında durur.', 'Your finished books stand here, on the shelf of the year.'), yarim: iki('Yarıda bıraktığın kitap yok.', 'No books left halfway.') };
    iceri(docklu(ust(iki('Raf', 'Shelf'), null, eve)), el('div', { class: 'orta' }, cipler,
      !l.length && el('p', { class: 'ortali', style: 'margin-top:40px' }, BOS[rafta]),
      yillar.map((y) => {
        const yl = yilinda(y);
        return [el('h2', { class: 'buyukBaslik' }, iki(`${y} rafın`, `Your ${y} shelf`)), el('p', { class: 'ana', style: 'margin-top:0' }, iki(`${yl.length} kitap, ${yl.reduce((t, k) => t + k.sayfa, 0).toLocaleString('tr-TR')} sayfa`, `${cogul(yl.length, 'book')}, ${cogul(yl.reduce((t, k) => t + k.sayfa, 0), 'page')}`)), rafCizim(yl, null, y === bugun().slice(0, 4)), el('div', { style: 'margin-top:20px' }, yl.slice().reverse().map(satir))];
      }),
      rafta !== 'bitti' && el('div', { style: 'margin-top:6px' }, l.map(satir))),
      el('div', { class: 'alt' }, dugme(iki('Kitap ekle', 'Add a book'), () => kitapAra())));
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
        l.length > 0 && el('p', { class: 'sola' }, iki('Okuduğun günler o zincirde “Yaptım” olarak işaretlenir.', 'The days you read are marked as “I did it” in that chain.')),
        !zincirler && el('p', { class: 'sola' }, hesapHata || iki('Zincirler getirilemedi. İnternetini kontrol et.', 'Couldn’t get your chains. Check your internet.')),
        zincirler && !l.some((c) => c.id.startsWith('yan-kitap')) && dugme(iki('Yeni Kitap zinciri aç', 'Start a new Reading chain'), async () => {
          const B = kaynak();
          try {
            const yeni = { ...B.yeniZincir({ uygulama: 'kitap', ad: iki('Kitap', 'Reading'), birakma: false, hafta: 5, saat: '21:00', bas: Kayit.isaretliGunler(S)[0] || bugun() }), id: Dock.yeniKimlik('kitap', zincirler) };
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
    const B = window.KitapBulut;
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
            ? [kisiKarti(), el('p', { class: 'sola', style: 'margin-top:12px' }, iki('Kitapların hesabında durur, her cihazda açılır. Adını ve resmini Günebakan’dan değiştirirsin.', 'Your books are kept in your account and open on every device. You can change your name and picture in Günebakan.')), dugme(iki('Çıkış yap', 'Sign out'), cikis, 'kucuk')]
            : [el('b', {}, S.uid ? iki('Oturumun kapandı', 'You’ve been signed out') : iki('Kaydın yalnızca bu cihazda', 'Your data is only on this device')), el('p', {}, S.uid ? iki('Girince buradaki kaydın hesabına gider.', 'When you sign in, the data here goes to your account.') : iki(`${Dock.kayip()} Günebakan’da kullandığın hesapla girersen hesabında da durur.`, `${Dock.kayip()} If you sign in with the account you use in Günebakan, it’s kept there too.`)), giris], hata),
          Dock.ayarSatiri({ ad: 'zincir', baslik: iki('Günebakan zinciri', 'Günebakan chain'), not: zincir() ? zincir().ad : iki('Bağlı değil, dokunup seç', 'Not linked, tap to choose'), kisa: true, on: () => zincirSec(() => ekran.querySelector('[data-ayar]') && ciz(null)) }),
          Dock.ayarSatiri({ ad: 'ara', baslik: iki('Kitap araması', 'Book search'), not: iki('Kitaplar nereden geliyor?', 'Where books come from'), on: () => sayfa(iki('Kitap araması', 'Book search'), el('h2', {}, iki('Kitap araması', 'Book search')), el('p', { class: 'sola' }, iki('Aradığın ad, herkese açık iki kitap kaynağına sorulur: Open Library ve Inventaire. ISBN yalnızca Open Library’ye gider. Adın ve hesabın gönderilmez.', 'The title you search for is sent to two public book sources: Open Library and Inventaire. An ISBN only goes to Open Library. Your name and account aren’t sent.'))) }),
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
          await window.KitapBulut.cikis();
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
    esitle();
  });
  document.title = AD;
  logoCizim = document.getElementById('logo').innerHTML;
  S = oku();
  Dock.yedekAl(KEY, S, Kayit);
  ana(null);
  // Süre işlerken kapanıp açıldıysa doğrudan oraya döner
  // Bugün'deki "Okudum" da doğrudan "Nerede kaldın?" sorusunu açar (?is=1)
  const isle = Dock.istek('is');
  if (S.sure && S.kitap[S.sure.k] && !S.kitap[S.sure.k].sil) okurken(S.sure.k);
  else if (isle && S.girdi && Kayit.secili(S)) nerede(Kayit.secili(S));
  esitle();
  bulutuAc();
  // Yeni sürüm gelince yalnızca ana ekranda ya da kayıt beklenirken, açık sayfa yokken tazelenir
  Dock.surumIzle('/gunebakan/kitap/', () => !!S && !document.querySelector('.perde') && !!ekran.querySelector('[data-ev], [data-bekle]'));
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('/gunebakan/kitap/sw.js').catch(() => {});
})();
