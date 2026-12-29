/* Devamı Var: dizide kaldığın bölüm, izleyeceklerin ve aklında kalanlar. Kayıt cihazda durur, giriş yapılırsa Google hesabına da yazılır. */
(() => {
  'use strict';
  const AD = 'Devamı Var';
  const KEY = 'izle/v1';
  const ekran = document.getElementById('ekran');
  let S;
  let logoCizim = '';

  // ---- tarih ----
  const isoGun = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const bugun = () => isoGun(new Date());
  const AYLAR = 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split(' ');
  const GUNLER = 'Pazar Pazartesi Salı Çarşamba Perşembe Cuma Cumartesi'.split(' ');
  const utc = (g) => new Date(g + 'T00:00:00Z');
  const tarih = (g) => `${utc(g).getUTCDate()} ${AYLAR[utc(g).getUTCMonth()]}${g.slice(0, 4) === bugun().slice(0, 4) || Math.abs(Kayit.fark(bugun(), g)) < 180 ? '' : ` ${g.slice(0, 4)}`}`;
  const haftaGunu = (g) => GUNLER[utc(g).getUTCDay()];
  const EK = { Ocak: 'ta', Şubat: 'ta', Mart: 'ta', Nisan: 'da', Mayıs: 'ta', Haziran: 'da', Temmuz: 'da', Ağustos: 'ta', Eylül: 'de', Ekim: 'de', Kasım: 'da', Aralık: 'ta' };
  /** "27 Mart’ta", yılı yazılan günde "27 Mart 2028 gibi" */
  const gunde = (g) => { const t = tarih(g); const ek = EK[t.split(' ').pop()]; return ek ? `${t}’${ek}` : `${t} gibi`; };
  /** 14’ü, 6’sı */
  const iyelik = (n) => `${n}’${n % 10 ? ['', 'i', 'si', 'ü', 'ü', 'i', 'sı', 'si', 'i', 'u'][n % 10] : n % 100 ? ['', 'u', 'si', 'u', 'ı', 'si', 'ı', 'i', 'i', 'ı'][(n % 100) / 10] : 'ü'}`;
  const gunAdi = (g) => (g === bugun() ? 'Bugün' : Kayit.fark(g, bugun()) === 1 ? 'Dün' : tarih(g));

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
  /** yalniz: hesaba gitmeyecek değişiklik (bölümlerin sorulduğu an gibi) */
  const yaz = (yalniz = false) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(S));
      yazamadi = false;
    } catch (e) {
      yazamadi = true;
    }
    if (yalniz || !S.uid) return;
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
  /** İzleme eklenen, değişen ya da silinen günün işareti Günebakan'a gider. Sınırda kapatılan gün kapalı kalır, geçilirse kendiliğinden boşalır */
  const gunGonder = (g) => {
    if (!Kayit.sinirli(S, g) && S.gun[g] && S.gun[g].d !== null) S.gun[g] = { d: null, z: Date.now() };
    if (zincir()) S.bekleyen[g] = Kayit.gunDurumu(S, g) === 1 ? 1 : 0;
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
    e.append(...cocuk.flat(3).filter((c) => c !== null && c !== undefined && c !== false && c !== ''));
    return e;
  };
  const IKON = {
    geri: '<path d="M14.500 5.500L8 12l6.500 6.500"/>',
    ileri: '<path d="M9.500 5.500L16 12l-6.500 6.500"/>',
    kapat: '<path d="M6 6l12 12M18 6L6 18"/>',
    tik: '<path class="tik" pathLength="1" d="M5.500 12.500l4.200 4.200L18.500 7.500"/>',
    ayar: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>',
    arti: '<path d="M12 5.500v13M5.500 12h13"/>',
    eksi: '<path d="M5.500 12h13"/>',
    ara: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L20 20"/>',
    cop: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7"/>',
  };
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
    // Dock yalnızca ana ekranda durur, bir işin ortasında başka uygulamaya geçilmez
    const evde = !!ekran.querySelector('[data-ev]');
    const dockta = evde || (!!ekran.querySelector('[data-karsila]') && Dock.dockVar());
    if (dockta) ekran.append(Dock.dockYap({ aktif: 'izle', bugun: bugun(), kendi: evde ? kendiHalkam : null }));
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
    kutu.focus({ preventScroll: true });
    acikSayfa = kapat;
    return kapat;
  };

  // ---- ortak parçalar ----
  const logo = (z) => el('span', { class: 'logo', style: `width:${z}px;height:${z}px`, html: logoCizim, 'aria-hidden': 'true' });
  const marka = (z) => el('h1', { class: 'marka', style: `font-size:${z}px` }, logo(Math.round(z * 1.45)), AD);
  const ust = (yazi, sag, geri = eve) => el('div', { class: 'ust' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Geri', on: geri, html: ikon('geri', 26) }), el('h1', {}, yazi), sag && el('span', {}, sag));
  /** Silinenin yerinde durur: ekrandan çıkana kadar geri alınabilir */
  const geriAl = (yazi, on) => el('div', { class: 'geriAl' }, el('span', { role: 'status' }, yazi), dugme('Geri al', on, 'kucuk'));
  const serit = (baslik, yazi, on, sinif = 'serit') => el('button', { type: 'button', class: sinif, on }, el('span', {}, el('b', {}, baslik), el('span', {}, yazi)), el('span', { html: ikon('ileri', 22) }));
  const nokta = (r, a) => `${(180 + r * Math.sin((a * Math.PI) / 180)).toFixed(1)} ${(180 - r * Math.cos((a * Math.PI) / 180)).toFixed(1)}`;
  /** Elle çizilmiş gibi hafif dalgalı yay */
  const yay = (r, a, b, k) => {
    const p = [];
    for (let i = 0; i <= 16; i++) p.push(nokta(r + 1.6 * Math.sin(i * 0.39 + k), a + ((b - a) * i) / 16));
    return p;
  };
  /** Haftanın halkası. parca: 1 dolu, null ince çizgi. yeni: kendi kendine çizilen parça */
  const halka = (parca, sayi, alt, { yeni = -1, sinif = '', etiket = '' } = {}) => {
    const n = parca.length;
    const s = 360 / n;
    let tanim = '';
    let o = '';
    parca.forEach((d, i) => {
      const a = i * s + 7;
      const b = (i + 1) * s - 7;
      if (d === 1) {
        const cevre = `M${[...yay(158, a, b, i), ...yay(112, b, a, i + 1)].join('L')}Z`;
        tanim += `<clipPath id="p${i}"><path d="${cevre}"/></clipPath>`;
        let cizgi = '';
        for (let x = -360; x < 360; x += 19) cizgi += `M${x} 360L${x + 360} 0`;
        const y = i === yeni;
        o += `<g clip-path="url(#p${i})"${y ? ' class="bel2"' : ''}><path d="${cevre}" fill="#DCD0EA"/><path d="${cizgi}" stroke="#6B4E8E" stroke-width="7"/></g>`;
        o += `<path d="${cevre}" pathLength="1" class="${y ? 'ciz' : ''}" fill="none" stroke="#2A2418" stroke-width="9" stroke-linejoin="round" stroke-linecap="round"/>`;
      } else o += `<path d="M${nokta(135, a + 2)}A135 135 0 0 1 ${nokta(135, b - 2)}" fill="none" stroke="#A79B80" stroke-width="${d === 0 ? 9 : 8}" stroke-linecap="round"${d === 0 ? ' stroke-dasharray=".1 17"' : ''}/>`;
    });
    return el('div', { class: `halka ${sinif}`, role: 'img', 'aria-label': etiket || `${sayi} ${alt}` }, el('div', { html: `<svg viewBox="14 14 332 332" aria-hidden="true"><defs>${tanim}</defs>${o}</svg>` }), el('div', { class: 'sayi', 'aria-hidden': 'true' }, el('b', {}, sayi), el('span', {}, alt)));
  };
  let no = 0;
  const sayac = (soru, birim, deger, { adim = 1, az = 1, cok = 99 }, degisti) => {
    const id = `s-${++no}`;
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
  /** Zincirin yürütüldüğü arkadaş: { ad, resim, onun } */
  let arkadas = null;
  let esitliyor = null;
  let hesapHata = '';
  /** Google'dan yeni dönüldü, giriş tamamlanıyor (ana ekran simgesinden giriş) */
  let donuyor = location.hash.startsWith('#giris&');
  const NEDEN = {
    'auth/popup-blocked': 'Tarayıcı giriş penceresini engelledi. Açılır pencereye izin verip yeniden dene.',
    'auth/network-request-failed': 'İnternet bağlantısı yok. Bağlanınca yeniden dene.',
    'auth/unauthorized-domain': 'Bu adres Firebase’de izinli değil.',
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
  const yeniZincir = () => window.IzleBulut.yeniZincir({ uygulama: 'izle', ad: S.tek.tur.d === 'sinir' ? 'Dizi sınırı' : 'Dizi ve film', birakma: false, hafta: S.tek.tur.hafta || 3, saat: '21:30', bas: Kayit.isaretliGunler(S)[0] || bugun() });
  /** Hesaptaki kayıtla buradakini birleştirir, farkı ve bekleyen işaretleri gönderir */
  const esitle = () => {
    if (esitliyor) return esitliyor;
    const B = window.IzleBulut;
    if (!B || !hesap || S.uid !== hesap.uid) return Promise.resolve(false);
    const uid = hesap.uid;
    esitliyor = (async () => {
      const uzak = await B.oku(uid);
      profil = uzak.profil;
      if (S.uid !== uid) return false;
      zincirler = uzak.zincirler;
      const once = Kayit.agac(S);
      Object.assign(S, Kayit.birlestir(once, uzak.kayit));
      // Zincir hiç seçilmediyse uygun olan bağlanır, yoksa açılır. Bağlantıyı kaldırana bir daha açılmaz.
      if (!S.tek.zincir && S.tek.tur) {
        let yeni = B.uygunZincir(zincirler, 'izle', { birakma: false, kalip: S.tek.tur.d === 'sinir' ? /dizi s[ıi]n[ıi]r/ : /^dizi|^film/ });
        if (!yeni) {
          yeni = yeniZincir();
          await B.zincirAc(uid, yeni);
          zincirler = [...zincirler, yeni];
        }
        S.tek.zincir = { id: yeni.id, ad: yeni.name, z: Date.now() };
        S.bekleyen = Object.fromEntries(Kayit.isaretliGunler(S).map((g) => [g, 1]));
      }
      const z = zincir() && zincirler.find((c) => c.id === zincir().id);
      if (z) {
        // Halka burada da oradaki hedefle çizilir
        const hafta = B.haftaHedefi(z, Kayit.pazartesi(bugun()));
        const t = zincir();
        if (t.ad !== z.name || t.hafta !== hafta || t.bas !== z.start) S.tek.zincir = { id: z.id, ad: z.name, hafta, bas: z.start, z: Date.now() };
        const al = B.gelenler({ zincir: z, bilinen: S.bilinen, bekleyen: S.bekleyen, kendi: (g) => Kayit.gunDurumu(S, g), bas: z.start, bugun: bugun() });
        // Oradan kalkan işaret, izleme kaydını silmez
        for (const g of Object.keys(al)) S.gun[g] = { d: al[g] === 1 ? 1 : !Kayit.sinirli(S, g) && Kayit.sayi(S, g) > 0 ? 0 : null, z: Date.now() };
        // Yarına bir satır Günebakan'da değiştirildiyse burada da değişir
        if (!S.satir)
          for (const [g, m] of Object.entries(z.next || {})) {
            const l = Kayit.izlemeler(S).filter((x) => x.g === g).reverse();
            // O gün birkaç bölüm izlendiyse birinin satırı ötekine geçmez
            const o = l.find((x) => x.satir) || l[0];
            if (o && m && !l.some((x) => x.satir === m)) S.izleme[o.id] = { ...S.izleme[o.id], satir: m, z: Date.now() };
          }
      }
      const son = Kayit.agac(S);
      const degisti = !Kayit.ayni(once, son);
      yaz(true);
      if (!Kayit.ayni(son, uzak.kayit)) await B.yaz(uid, son);
      if (z) {
        const gunler = Object.entries(S.bekleyen);
        const gidecek = Object.fromEntries(gunler.filter(([g]) => g >= z.start));
        if (Object.keys(gidecek).length) await B.isaretle(uid, z.id, gidecek, z.ortak);
        for (const [g, v] of gunler) if (S.bekleyen[g] === v) delete S.bekleyen[g];
        S.bilinen = B.sonrasi(z, gidecek);
        const satir = S.satir;
        if (satir) {
          await B.satirYaz(uid, z.id, satir.g, satir.m);
          if (S.satir === satir) S.satir = null;
        }
        yaz(true);
      }
      const ozet = { zincir: z ? z.id : '', haftalar: Kayit.haftalar(S) };
      if (!Kayit.ayni(ozet, uzak.ozet)) await B.ozetYaz(uid, ozet);
      await arkadasaBak(uid, z);
      hesapHata = '';
      if (S.tek.tur && ekran.querySelector('[data-ilk]')) ana('ileri');
      else if (degisti && evdeMi()) ana(null);
      return true;
    })()
      .catch((e) => {
        hesapHata = neden(e);
        return false;
      })
      .finally(() => { esitliyor = null; });
    return esitliyor;
  };
  /** Zincir Günebakan'da bir arkadaşla yürüyorsa: birlikte izlenenler gönderilir, onunkiler alınır */
  const arkadasaBak = async (uid, z) => {
    const once = JSON.stringify(arkadas);
    try {
      const B = window.IzleBulut;
      const kod = z && z.ortak && z.ortak.ad && z.ortak.kod;
      arkadas = kod ? await B.birlikteOku(uid, kod) : null;
      const benim = Kayit.paylasim(S);
      if (arkadas && !Kayit.ayni(benim, arkadas.ben || {})) await B.birlikteYaz(uid, kod, benim);
    } catch (e) {
      // Arkadaş kaydı açılmazsa defter kendi başına sürer
    }
    if (once !== JSON.stringify(arkadas) && evdeMi()) ana(null);
  };
  const girisYap = async (sonra) => {
    const B = window.IzleBulut;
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
      if (S.uid) S = Kayit.bos();
      S.uid = h.uid;
      S.girdi = true;
      yaz(true);
    }
    // Günebakan'da açık olan oturum burada da açıktır: karşılama beklemeden geçilir
    esitle().then(() => ekran.querySelector('[data-karsila]') && ana('ileri'));
  };
  const bulutuAc = () => {
    window.addEventListener('bulut-hazir', () => {
      window.IzleBulut.dinle(hesabaBaglan);
      window.IzleBulut.donus.then((d) => d && donusBitti(), donusBitti);
    }, { once: true });
    const s = el('script', { src: 'bulut.js?v=1', async: true });
    s.onerror = () => {
      s.remove();
      if (donuyor) donusBitti({ code: 'unavailable' });
    };
    document.head.append(s);
  };
  window.addEventListener('online', () => S && S.uid && esitle());

  // ---- karşılama ----
  function karsila(yon = 'ileri') {
    const hata = el('p', { class: 'hata', role: 'status' }, hesapHata);
    const g = dugme(donuyor ? 'Giriş yapılıyor' : 'Google ile giriş yap', async () => {
      g.disabled = true;
      await girisYap(async (oldu) => {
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
    goster(yon,
      el('div', { class: 'bitti', 'data-karsila': '1' }, el('div', { class: 'buyukLogo', html: logoCizim, 'aria-hidden': 'true' }), el('h1', { style: 'font-size:42px;line-height:1.1' }, AD), el('p', { style: 'font-size:19px;margin-top:8px' }, 'Hangi bölümde kaldığın hep belli.')),
      el('div', { class: 'yigin' }, g, dugme('Girişsiz dene', () => { S.girdi = true; yaz(true); ana('ileri'); }, 'dugme bos')),
      hata,
      el('p', { class: 'sessiz', style: 'margin-top:8px' }, 'Giriş yapınca Günebakan’daki zincirine bağlanır.'), el('a', { class: 'gizlilik', href: '../gizlilik/' }, 'Gizlilik'));
    ekran.classList.add('renkli');
  }

  // ---- ortak parçalar ----
  const yaziKutusu = (etiket, deger, attrs = {}) => {
    const id = `y${++no}`;
    const i = el('input', { id, type: 'text', class: 'alan tekSatir', maxlength: '120', autocomplete: 'off', value: deger || '', ...attrs });
    return [i, el('div', {}, el('label', { class: 'etiket', for: id }, etiket), i)];
  };
  const secenek = (ad, secili, l, degisti) => {
    const kutu = el('div', { class: 'cipler', role: 'radiogroup', 'aria-label': ad });
    for (const [k, y] of l) kutu.append(dugme(y, (e) => { [...kutu.children].forEach((x) => x.setAttribute('aria-checked', String(x === e.currentTarget))); degisti(k); }, 'cip', { role: 'radio', 'aria-checked': String(k === secili) }));
    return kutu;
  };
  const sayilar = (ad, secili, kac, degisti) => {
    const k = secenek(ad, secili, Array.from({ length: kac }, (_, i) => [i + 1, String(i + 1)]), degisti);
    k.classList.add('sayilar');
    if (kac < 7) k.classList.add('az');
    [...k.children].forEach((x) => x.classList.add('kara'));
    return k;
  };
  /** Ekran çizimi: izlenen kadarı taranır */
  const ekranCizim = (oran, w = 92) => {
    const h = Math.round(w * 0.71);
    const r = Math.max(0, Math.min(1, oran));
    let c = '';
    for (let x = -h; x < w; x += 11) c += `M${x} ${h}L${x + h} 0`;
    const kim = `e${++no}`;
    return el('span', { class: 'ekranCizim', 'aria-hidden': 'true', html: `<svg width="${w}" height="${h + 14}" viewBox="0 0 ${w} ${h + 14}"><clipPath id="${kim}"><rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="13"/></clipPath><g clip-path="url(#${kim})"><rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="13" fill="#DCD0EA"/><path d="${c}" stroke="#6B4E8E" stroke-width="4.5"/><rect x="${(3 + (w - 6) * r).toFixed(1)}" y="0" width="${w}" height="${h}" fill="#fff"/></g><rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="13" fill="none" stroke="#2A2418" stroke-width="5"/><path d="M${w * 0.32} ${h + 9}H${w * 0.68}" stroke="#2A2418" stroke-width="5" stroke-linecap="round"/></svg>` });
  };
  const no2 = (y, b) => Kayit.yeri(y, b).n;
  const bolumAdi = (y, b) => `${no2(y, b)}. bölüm`;
  const sezonAdi = (y, b) => `${Kayit.yeri(y, b).s}. sezon`;
  const tekSezon = (y) => (y.sez || []).length < 2;
  /** "3 sezon 24 bölüm" */
  const boyu = (y) => (y.tur === 'film' ? (y.sure ? Kayit.sureYazi(y.sure) : y.yil || '') : `${tekSezon(y) ? '' : `${y.sez.length} sezon `}${Kayit.toplam(y)} bölüm`);
  const turu = (y) => [y.tur === 'film' ? 'Film' : 'Dizi', boyu(y)].filter(Boolean).join(', ');
  const anGunu = (an) => isoGun(new Date(an));
  /** Yeni bölümün günü: bugün, yarın ya da "18 Mart Perşembe" */
  const gelis = (an) => { const g = anGunu(an); const f = Kayit.fark(bugun(), g); return f === 0 ? 'bugün' : f === 1 ? 'yarın' : `${tarih(g)} ${haftaGunu(g)}`; };
  /** Kaynak saati bilmiyorsa öğlen yazar, o söylenmez */
  const saatli = (an) => { const d = new Date(an); return d.getUTCHours() === 12 && !d.getUTCMinutes() ? '' : ` ${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`; };
  /** Dizinin durumu tek satırda */
  const durumu = (y) => {
    const simdi = Date.now();
    if (Kayit.acik(y, simdi)) return Kayit.yeniGeldi(y, simdi) ? `Yeni bölüm geldi: ${bolumAdi(y, y.yer + 1)}` : `${tekSezon(y) || y.adno ? '' : `${sezonAdi(y, y.yer + 1)} `}${bolumAdi(y, y.yer + 1)} sırada`;
    const n = Kayit.yeniBolum(y, simdi);
    return n ? `Yeni bölüm ${gelis(n.an)} geliyor` : 'Yeni bölümün günü belli değil';
  };
  const yuzCiz = (resim) => {
    const B = window.IzleBulut;
    const yuz = el('span', { class: 'yuz', 'aria-hidden': 'true' });
    if (resim.startsWith('https://')) {
      const img = el('img', { src: resim.replace(/=s\d+-c$/, '=s192-c'), alt: '', referrerpolicy: 'no-referrer' });
      img.addEventListener('error', () => { yuz.innerHTML = B.cizimi(B.VARSAYILAN); });
      yuz.append(img);
    } else yuz.innerHTML = B.cizimi(resim);
    return yuz;
  };
  /** Başlığı aşağıda büyük duran ekranlarda yalnızca geri oku */
  const geriSatiri = (geri) => el('div', { class: 'ust' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Geri', on: geri, html: ikon('geri', 26) }));
  const kisaAd = (ad) => ad.split(' ')[0];

  // ---- halkanın türü ----
  /** ilk: uygulamaya başlarken. Sonra Ayarlar'dan değişir */
  function turSec(ilk) {
    const t = tek('tur');
    const o = { d: t.d || 'izle', kac: t.kac || 2, hafta: t.hafta || null };
    const secilen = () => o.hafta || (o.d === 'sinir' ? 5 : 3);
    const kutu = el('div', { class: 'turler', role: 'radiogroup', 'aria-label': 'Halkan nasıl dolsun?' });
    const alt = el('div', {});
    const ciz = () => {
      kutu.replaceChildren(...[['izle', 'İzledikçe', 'İzlediğin gün bir parça olur'], ['sinir', 'Sınırımda kaldıkça', 'Sınırını aşmadığın gün bir parça olur']].map(([k, a, b]) =>
        el('button', { type: 'button', role: 'radio', 'aria-checked': String(o.d === k), on: () => { o.d = k; ciz(); kutu.querySelector('[aria-checked=true]').focus({ preventScroll: true }); } }, el('span', {}, el('b', {}, a), el('span', {}, b)), el('span', { html: ikon('tik', 22) }))));
      alt.replaceChildren(...[
        o.d === 'sinir' && el('p', { class: 'etiket' }, 'Günde en çok kaç bölüm?'),
        o.d === 'sinir' && sayilar('Günde en çok kaç bölüm', o.kac, 4, (v) => { o.kac = v; }),
        !zincir() && el('p', { class: 'etiket' }, 'Haftada kaç gün?'),
        !zincir() && sayilar('Haftada kaç gün', secilen(), 7, (v) => { o.hafta = v; }),
        el('p', { class: 'sola', style: 'margin-top:16px' }, o.d === 'sinir' ? 'Hiç izlemediğin gün de sınırında kalmış sayılır. Film de bir bölüm yerine geçer.' : 'Kaç gün seçtiysen halka o kadar parçadır.', zincir() && ' Haftada kaç gün olduğunu Günebakan’dan değiştirirsin.'),
      ].filter(Boolean));
    };
    ciz();
    const govde = [
      ilk ? null : ust('Halkan', null, () => ayarlar()),
      el('div', { class: 'orta', 'data-ilk': ilk ? '1' : null }, el('h1', { class: 'buyukBaslik', style: 'font-size:29px' }, 'Halkan nasıl dolsun?'), el('p', { style: 'margin-top:6px;font-size:17px' }, ilk ? 'Sonra Ayarlar’dan değiştirebilirsin.' : 'Eski günlerin parçaları olduğu gibi kalır.'), kutu, alt),
      el('div', { class: 'alt' }, dugme(ilk ? 'Başla' : 'Kaydet', () => {
        const b = bugun();
        const once = Kayit.gunDurumu(S, b);
        S.gun = Kayit.sabitle(S, b, Date.now());
        S.tek.tur = { d: o.d, kac: o.kac, hafta: secilen(), bas: b, z: Date.now() };
        if (Kayit.gunDurumu(S, b) !== once) gunGonder(b);
        yaz();
        if (ilk) ana('ileri');
        else ayarlar();
      })),
    ];
    if (ilk) goster('ileri', ...govde);
    else iceri(...govde);
  }

  // ---- ana ekran ----
  /** Docktaki kendi halkası */
  const kendiHalkam = () => ({ ...Kayit.halka(S, bugun()), bugun: Kayit.gunDurumu(S, bugun()) === 1 });
  const halkaCiz = (sayi, alt, ek = {}) => {
    const h = Kayit.halka(S, bugun());
    return halka(Array.from({ length: h.hedef }, (_, i) => (i < h.dolu ? 1 : null)), sayi, alt, { etiket: `${sayi} ${alt}. Bu hafta ${h.hedef} parçadan ${h.dolu} tanesi doldu`, ...ek });
  };
  /** Arkadaşın birlikte izlemek istedikleri: bende daha paylaşılmamış olanlar */
  const teklifler = () => Object.entries((arkadas && arkadas.onun) || {}).filter(([k, v]) => v && v.ad && !tek(`red-${k}`).d && !Kayit.yapimlar(S).some((y) => y.ortak && Kayit.anahtar(y) === k)).slice(0, 2);
  function ana(yon = 'geri') {
    // Yazılan satır, ana ekran çizilmeden önce kaydedilir
    if (birakirken) { const kaydet = birakirken; birakirken = null; kaydet(); }
    if (acikSayfa) acikSayfa();
    donus = null;
    if (!S.girdi) return karsila();
    if (!S.tek.tur) return turSec(true);
    const b = bugun();
    const simdi = Date.now();
    const bas = el('div', { class: 'bas', 'data-ev': b }, marka(24), el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Ayarlar', on: ayarlar, html: ikon('ayar', 26) }));
    const kapali = S.uid && oturumBelli && !hesap && serit('Oturumun kapandı', 'Kaydın bu cihazda duruyor, hesabına gitmiyor', ayarlar, 'serit renk');
    const uyari = yazamadi && el('p', { class: 'uyari' }, 'Bu tarayıcı kayıt tutmaya izin vermiyor. Gizli sekmedeysen normal sekmede aç.');
    const suren = Kayit.yapimlar(S, 'izliyorum', 'dizi');
    const id = Kayit.secili(S, simdi);
    const y = id && S.yapim[id];
    const sinirda = Kayit.sinirli(S, b);
    const n = Kayit.sayi(S, b);
    const kac = tek('tur').kac;
    const d = Kayit.gunDurumu(S, b);
    const eksik = Kayit.unutulan(S, b);
    const film = Kayit.yapimlar(S, 'sirada', 'film').length;
    const dizi = Kayit.yapimlar(S, 'sirada', 'dizi').length;
    const altta = [
      uyari, kapali,
      eksik && serit(`${Kayit.fark(eksik, b) === 1 ? 'Dün' : `${haftaGunu(eksik)} günü`} kapatılmadı`, 'Sınırında kaldın mı?', () => eksikGun(eksik), 'serit renk'),
      teklifler().map(([k, v]) => serit(v.ad, `${kisaAd(arkadas.ad)} seninle izlemek istiyor`, () => teklif(k, v), 'serit renk')),
      suren.filter((x) => x.id !== id).map((x) => [Kayit.acik(x, simdi) > 0, x]).sort((p, q) => Number(q[0]) - Number(p[0])).slice(0, 3).map(([hazir, x]) => serit(x.ad, durumu(x), () => { if (!hazir) return yapimSayfasi(x.id); koy('tek', 'secili', { id: x.id }); ana('ileri'); }, 'serit acikRenk')),
      Kayit.yapimlar(S).length > 0 && serit('İzleyeceklerim', [film && `${film} film`, dizi && `${dizi} dizi`].filter(Boolean).join(', ') || 'Listen boş, ekleyebilirsin', () => liste()),
    ];
    const hazir = !!y && Kayit.acik(y, simdi) > 0;
    const daha = hazir && dugme(n ? 'Bir bölüm daha izledim' : `${bolumAdi(y, y.yer + 1)}ü izledim`, () => izledim(id), 'dugme bos');
    const bekliyor = hazir ? `${y.ad} ${no2(y, y.yer + 1)}. bölümde seni bekliyor.` : '';
    // Sınırına geldi, geçti ya da günü kapattı
    if (sinirda && (n >= kac || d !== null)) {
      return goster(yon, bas, halkaCiz(`${n} / ${kac}`, 'bölüm izledin'),
        el('h2', { class: 'ortaBaslik' }, d === 1 ? 'Bugünü kapattın' : d === 0 ? 'Bugünün parçası boş' : 'Bugünlük bu kadar'),
        el('p', { class: 'ortali', style: 'margin-top:5px;font-size:17px' }, d === 0 ? 'Sınırını geçtin. Yarın zincir sürer.' : bekliyor || 'Yarın görüşürüz.'),
        el('div', { class: 'yigin', style: 'margin-top:20px' }, d === null && dugme('Bugünü kapat', () => gunuKapat(b), 'dugme cekti'), daha),
        d === null && el('p', { class: 'sessiz', style: 'margin-top:12px' }, 'Bir bölüm daha izlersen bugünün parçası boş kalır. Yarın zincir sürer.'),
        d === 1 && n >= kac && daha && el('p', { class: 'sessiz', style: 'margin-top:12px' }, 'Bir bölüm daha izlersen bugünün parçası boşalır.'),
        altta);
    }
    const izlemedim = sinirda && dugme(n ? 'Bugünü kapat' : 'Bugün izlemedim', () => gunuKapat(b), 'dugme bos');
    if (!y) {
      const h = Kayit.halka(S, b);
      return goster(yon, bas, halkaCiz(`${h.dolu} / ${h.hedef}`, 'bu hafta'),
        el('div', { class: 'ortali', style: 'margin-top:22px' }, el('b', { style: 'font-size:22px' }, Kayit.yapimlar(S).length ? 'Sırada ne var?' : 'Ne izliyorsun?'), el('p', { style: 'margin-top:6px' }, film + dizi ? 'Listenden birini aç ya da yenisini ekle.' : 'Diziyi ekle, kaldığın bölümü burada tut.')),
        el('div', { class: 'yigin', style: 'margin-top:20px' }, dugme('Dizi ya da film ekle', () => ara()), izlemedim), altta);
    }
    const kalan = Kayit.acik(y, simdi);
    const satir = Kayit.kaldigi(S, id);
    const yeni = Kayit.yeniBolum(y, simdi);
    goster(yon, bas,
      sinirda ? halkaCiz(`${n} / ${kac}`, 'bölüm izledin') : hazir ? halkaCiz(`${no2(y, y.yer + 1)}.`, 'bölüm sırada') : halkaCiz(`${no2(y, y.yer)}.`, 'bölümdesin'),
      el('button', { type: 'button', class: 'kart', on: () => yapimSayfasi(id) }, ekranCizim(y.yer / Kayit.toplam(y)), el('span', {}, el('b', {}, y.ad),
        el('span', { class: 'sola' }, hazir ? `${tekSezon(y) ? '' : `${sezonAdi(y, y.yer + 1)}, `}${kalan} bölüm kaldı` : yeni ? `Yeni bölüm ${gelis(yeni.an)}${saatli(yeni.an)}` : 'Yayınlanan her bölümü izledin'),
        satir && el('span', { class: 'gecen' }, 'Kaldığın yer: ', el('b', {}, satir)))),
      el('div', { class: 'yigin', style: 'margin-top:18px' }, hazir && dugme(`${bolumAdi(y, y.yer + 1)}ü izledim`, () => izledim(id), 'dugme cekti'), !hazir && dugme('Başka bir şey ekle', () => ara(), 'dugme bos'), izlemedim),
      altta);
  }
  /** Dünkü ya da önceki günün sınırı */
  function eksikGun(g) {
    const n = Kayit.sayi(S, g);
    const ad = Kayit.fark(g, bugun()) === 1 ? 'Dün' : `${haftaGunu(g)} günü`;
    const kapat = sayfa(ad, el('h2', {}, `${ad} sınırında kaldın mı?`), el('p', { class: 'sola' }, `${n ? `${n} bölüm yazmışsın` : 'Hiç bölüm yazmamışsın'}, sınırın ${tek('tur').kac}.`), el('div', { class: 'yigin' },
      dugme('Evet, kaldım', () => { kapat(); gunuKapat(g); }),
      dugme('Hayır, geçtim', () => { koy('gun', g, { d: 0 }); if (zincir()) S.bekleyen[g] = 0; yaz(); kapat(); ana(null); }, 'dugme bos')));
  }
  function gunuKapat(g) {
    koy('gun', g, { d: 1 });
    gunGonder(g);
    yaz();
    const h = Kayit.halka(S, bugun());
    const buHafta = Kayit.pazartesi(g) === Kayit.pazartesi(bugun());
    iceri(el('div', { class: 'bitti' }, halkaCiz(`${h.dolu} / ${h.hedef}`, 'bu hafta', { yeni: buHafta && h.n <= h.hedef ? h.n - 1 : -1, sinif: 'genis' }), el('h1', {}, buHafta && h.n === h.hedef ? 'Halkan kapandı.' : g === bugun() ? 'Bugün sınırındasın.' : 'Bir parça daha.'), isaretKutusu(g)), el('div', { class: 'alt' }, dugme('Tamam', eve)));
    ekran.classList.add('renkli');
  }

  // ---- izledim ----
  /** Günebakan'a işaretin gidip gitmediğini söyleyen kutu */
  const isaretKutusu = (g) => {
    if (!zincir() && !S.uid) return el('p', { class: 'sola', style: 'margin-top:20px' }, 'Giriş yaparsan Günebakan’da da işaretlenir.');
    const yazi = el('span', {}, 'İşaretleniyor');
    clearTimeout(bekleyenEsitleme);
    Promise.resolve(esitliyor).then(() => esitle()).then((oldu) => { yazi.textContent = oldu && !zincir() ? 'Günebakan bağlantısı kapalı' : oldu && !(g in S.bekleyen) ? 'Günebakan’da işaretlendi' : 'İnternet gelince Günebakan’da işaretlenecek'; });
    return el('div', { class: 'gunebakan', role: 'status' }, el('img', { src: '../icon-192.png?v=3', alt: '' }), el('span', {}, el('b', {}, 'Yaptım'), yazi));
  };
  /** Kaydın gününü bugün ya da dün yapar */
  const neZaman = (kim, sonra) => el('div', { class: 'satir gunSatiri' }, el('b', {}, 'Ne zaman'), secenek('Ne zaman', S.izleme[kim].g, [[bugun(), 'Bugün'], [Kayit.ekle(bugun(), -1), 'Dün']], (g) => {
    const eski = S.izleme[kim].g;
    if (eski === g) return;
    S.izleme[kim] = { ...S.izleme[kim], g, z: Date.now() };
    const y = S.yapim[S.izleme[kim].y];
    if (y.durum === 'bitti') degistir('yapim', S.izleme[kim].y, { son: g });
    if (S.izleme[kim].satir) S.satir = { g, m: S.izleme[kim].satir };
    gunGonder(eski);
    gunGonder(g);
    yaz();
    sonra();
  }));
  const bitti = (y) => y.yer >= Kayit.toplam(y) && (y.sonu || !y.tv);
  function izledim(id) {
    const y = { ...S.yapim[id] };
    const g = bugun();
    const kim = kimlik();
    y.yer = (y.yer || 0) + 1;
    y.durum = 'izliyorum';
    if (!y.bas) y.bas = g;
    if (bitti(y)) Object.assign(y, { durum: 'bitti', son: g });
    S.izleme[kim] = { y: id, g, b: y.yer, satir: '', z: Date.now() };
    S.yapim[id] = { ...y, z: Date.now() };
    S.tek.secili = { id, z: Date.now() };
    gunGonder(g);
    yaz();
    if (y.durum === 'bitti') bittiSayfasi(id, kim);
    else bolumBitti(id, kim);
  }
  function bolumBitti(id, kim, yeniMi = true) {
    const y = S.yapim[id];
    const o = S.izleme[kim];
    const sinirda = Kayit.sinirli(S, o.g);
    const n = Kayit.sayi(S, o.g);
    const h = Kayit.halka(S, bugun());
    const kac = tek('tur').kac;
    const ilkMi = yeniMi && !sinirda && n === 1 && Kayit.pazartesi(o.g) === Kayit.pazartesi(bugun()) && h.n <= h.hedef;
    const satir = metinAlani(o.satir, 'Sonrakinde hatırlaman için bir satır', { id: 'satir', maxlength: '120' });
    const kaydet = () => {
      const m = satir.value.trim().replace(/\s+/g, ' ');
      if (!S.izleme[kim] || m === (S.izleme[kim].satir || '')) return;
      degistir('izleme', kim, { satir: m });
      // Günebakan'da tek satır durur: en son izlemeninki
      const son = Kayit.izlemeler(S).pop();
      if (son && son.id === kim) { S.satir = { g: son.g, m }; yaz(); }
    };
    const daha = Kayit.acik(y, Date.now()) > 0 && !(sinirda && n >= kac);
    const onun = y.ortak && arkadas ? Kayit.satirlari(y, (arkadas.onun || {})[Kayit.anahtar(y)]).acik.find((x) => x.b === o.b) : null;
    iceri(el('div', { class: 'kapatSatiri' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Kapat', html: ikon('kapat', 26), on: eve })),
      el('div', { class: 'orta' },
        el('div', { class: 'bolumBitti' }, sinirda ? halkaCiz(`${n} / ${kac}`, 'bugün') : halkaCiz(`${h.dolu} / ${h.hedef}`, 'bu hafta', { yeni: ilkMi ? h.n - 1 : -1 }), el('h1', {}, ilkMi && h.n === h.hedef ? 'Halkan kapandı' : `${bolumAdi(y, o.b)} tamam`), el('p', {}, [y.ad, !tekSezon(y) && sezonAdi(y, o.b)].filter(Boolean).join(', '))),
        neZaman(kim, () => { kaydet(); bolumBitti(id, kim, false); }),
        onun && el('div', { class: 'kutu' }, el('b', {}, `${kisaAd(arkadas.ad)} bu bölüme yazmış`), el('p', {}, onun.m)),
        el('label', { class: 'etiket', for: 'satir' }, 'Nerede kaldı?'), satir,
        el('p', { class: 'sola', style: 'margin-top:8px' }, `Boş bırakabilirsin. ${y.yer < Kayit.toplam(y) ? `${no2(y, y.yer + 1)}. bölümü` : 'Sonraki bölümü'} açınca karşına çıkar.`),
        !sinirda && o.g === bugun() && n === 1 && el('div', { style: 'display:grid;justify-items:center' }, isaretKutusu(o.g))),
      el('div', { class: 'alt' }, dugme('Tamam', eve), daha && dugme('Bir bölüm daha izledim', () => izledim(id), 'yazi')));
    birakirken = kaydet;
  }
  /** Film ya da dizi bitti: aklında kalan tek cümle */
  function bittiSayfasi(id, kim = null) {
    const y = S.yapim[id];
    const son = y.son || bugun();
    const yil = son.slice(0, 4);
    const kacinci = Kayit.yapimlar(S, 'bitti', y.tur).filter((x) => (x.son || '').slice(0, 4) === yil).length;
    const cumle = metinAlani(y.cumle, 'İstersen tek cümle yaz', { id: 'cumle', maxlength: '160' });
    const kaydet = () => { const m = cumle.value.trim().replace(/\s+/g, ' '); if (S.yapim[id] && m !== (S.yapim[id].cumle || '')) degistir('yapim', id, { cumle: m }); };
    const l = Kayit.izlemeler(S, id);
    iceri(el('div', { class: 'kapatSatiri' }, el('button', { type: 'button', class: 'yuvarlak', 'aria-label': 'Kapat', html: ikon('kapat', 26), on: eve })),
      el('div', { class: 'orta' },
        el('div', { class: 'bolumBitti', style: 'margin-top:14px' }, ekranCizim(1, 168), el('h1', {}, `${y.ad} bitti`), el('p', {}, y.tur === 'film' ? `${tarih(son)} ${haftaGunu(son)}, ${yil === bugun().slice(0, 4) ? 'bu yılki' : `${yil} yılının`} ${kacinci}. filmin` : [turu(y).replace('Dizi, ', ''), l.length > 1 && l[0].g !== son && `${tarih(l[0].g)} ile ${tarih(son)} arası`].filter(Boolean).join(', '))),
        kim && neZaman(kim, () => { kaydet(); bittiSayfasi(id, kim); }),
        el('label', { class: 'etiket', for: 'cumle' }, 'Aklında ne kaldı?'), cumle,
        el('p', { class: 'sola', style: 'margin-top:8px' }, 'Puan yok, tek cümle. İzlediklerin listesinde durur.'),
        kim && !Kayit.sinirli(S, son) && son === bugun() && Kayit.sayi(S, son) === 1 && el('div', { style: 'display:grid;justify-items:center' }, isaretKutusu(son))),
      el('div', { class: 'alt' }, dugme('Tamam', eve)));
    birakirken = kaydet;
  }
  function filmIzledim(id) {
    const kim = kimlik();
    const g = bugun();
    S.izleme[kim] = { y: id, g, b: 1, satir: '', z: Date.now() };
    S.yapim[id] = { ...S.yapim[id], durum: 'bitti', yer: 1, bas: g, son: g, z: Date.now() };
    gunGonder(g);
    yaz();
    bittiSayfasi(id, kim);
  }

  // ---- dizinin ya da filmin sayfası ----
  const kutular = (y, i, dokun) => {
    const z = Kayit.sezon(y, i);
    const yayin = Kayit.yayinda(y, Date.now());
    const l = [];
    for (let b = z.ilk; b <= z.son; b++) {
      const izlendi = b <= (y.yer || 0);
      const sinif = izlendi ? 'izlendi' : b === (y.yer || 0) + 1 && b <= yayin ? 'simdi' : '';
      l.push(dokun ? el('button', { type: 'button', class: sinif, disabled: b > yayin, 'aria-label': `${bolumAdi(y, b)}${izlendi ? ', izledin' : b > yayin ? ', daha yayınlanmadı' : ''}`, on: () => dokun(b) }, String(no2(y, b))) : el('span', { class: izlendi ? 'izlendi' : '' }, String(no2(y, b))));
    }
    return el('div', { class: dokun ? 'bolumler' : 'bolumler kucukler', ...(dokun ? {} : { role: 'img', 'aria-label': `${z.ad}. sezon, ${Math.max(0, Math.min(z.son, y.yer || 0) - z.ilk + 1)} bölüm izlendi` }) }, l);
  };
  const acikSezon = {};
  const suan = (y) => (y.sez && y.sez.length ? Kayit.yeri(y, Math.min(Kayit.toplam(y), (y.yer || 0) + 1)).i : 0);
  /** Dokunulan bölüme kadar izledin sayılır. Son izlenene dokunulursa o geri alınır */
  function yereGit(id, b) {
    const y = S.yapim[id];
    const eski = { y: { ...y }, l: {} };
    const yer = b === y.yer ? b - 1 : b;
    const yeni = { ...y, yer, durum: y.durum === 'sirada' || y.durum === 'bitti' ? 'izliyorum' : y.durum, son: '' };
    if (!yeni.bas) yeni.bas = bugun();
    if (bitti(yeni)) Object.assign(yeni, { durum: 'bitti', son: bugun() });
    const gunler = new Set();
    // Geri alınan bölümlerin izleme kaydı da silinir
    for (const o of Kayit.izlemeler(S, id)) if (o.b > yer) { eski.l[o.id] = S.izleme[o.id]; S.izleme[o.id] = { ...S.izleme[o.id], sil: true, z: Date.now() }; gunler.add(o.g); }
    S.yapim[id] = { ...yeni, z: Date.now() };
    gunler.forEach(gunGonder);
    yaz();
    yapimSayfasi(id, geriAl(yer ? `${bolumAdi(y, yer)}e kadar izledin` : 'Baştan başlıyorsun', () => {
      S.yapim[id] = { ...eski.y, z: Date.now() };
      for (const k of Object.keys(eski.l)) S.izleme[k] = { ...eski.l[k], z: Date.now() };
      gunler.forEach(gunGonder);
      yaz();
      yapimSayfasi(id, null, true);
    }), true);
  }
  function yapimSayfasi(id, haber = null, yerinde = false) {
    const y = S.yapim[id];
    if (!y || y.sil) return eve();
    const film = y.tur === 'film';
    const simdi = Date.now();
    const top = Kayit.toplam(y);
    const yayin = Kayit.yayinda(y, simdi);
    const suren = y.durum === 'izliyorum';
    const hiz = suren && !film ? Kayit.bitis(S, id, bugun()) : null;
    const yeni = film ? null : Kayit.yeniBolum(y, simdi);
    const s0 = film ? 0 : suan(y);
    // Önce kaldığın sezon, sonra gelecekler, en altta bitenler
    const sira = film ? [] : [s0, ...y.sez.map((_, i) => i).filter((i) => i > s0), ...y.sez.map((_, i) => i).filter((i) => i < s0).reverse()];
    const sezonlar = sira.map((i) => {
      const z = Kayit.sezon(y, i);
      const bit = z.son <= (y.yer || 0);
      const ad = `${z.ad}. sezon`;
      const not = bit ? 'bitti' : z.ilk > yayin ? 'daha başlamadı' : '';
      const kapanir = i !== s0 && top > 40;
      const acik = !kapanir || !!(acikSezon[id] || {})[i];
      const ic = el('div', { hidden: !acik }, kutular(y, i, (b) => yereGit(id, b)), i === s0 && el('p', { class: 'sola', style: 'margin-top:9px' }, 'Bir bölüme dokun, oraya kadar izledin sayalım.'));
      const baslik = kapanir
        ? el('button', { type: 'button', class: 'sezonBas', 'aria-expanded': String(acik), on: () => { const a = ic.hidden; ic.hidden = !a; acikSezon[id] = { ...acikSezon[id], [i]: a }; baslik.setAttribute('aria-expanded', String(a)); } }, ad, el('span', {}, not || `${y.sez[i]} bölüm`), el('span', { html: ikon('ileri', 20), style: 'margin-left:auto;display:grid' }))
        : (tekSezon(y) ? el('div', { style: 'height:18px' }) : el('h2', { class: 'sezonBas' }, ad, not && el('span', {}, not)));
      return [baslik, ic];
    });
    const ana1 = film
      ? y.durum !== 'bitti' && dugme('İzledim', () => filmIzledim(id))
      : suren ? (yayin > (y.yer || 0) && dugme(`${bolumAdi(y, (y.yer || 0) + 1)}ü izledim`, () => izledim(id)))
      : y.durum !== 'bitti' && dugme(y.durum === 'yarim' ? 'Kaldığım yerden izle' : 'İzlemeye başla', () => basla(id));
    const govde = [geriSatiri(donus ? () => donus() : eve),
      el('div', { class: 'orta' },
        el('div', { class: 'kart', style: 'margin-top:2px' }, ekranCizim(film ? Number(y.durum === 'bitti') : (y.yer || 0) / top, 102), el('span', {}, el('h1', {}, y.ad), el('span', { class: 'sola' }, film ? turu(y) : yayin < top ? `${top} bölümün ${iyelik(yayin)} yayında` : `${boyu(y)}${y.durum === 'bitti' ? ', bitti' : ''}`), y.durum === 'yarim' && el('span', { class: 'sola' }, 'Yarım bıraktın'))),
        haber,
        hiz && el('div', { class: 'kutu' }, el('b', {}, y.sonu || !y.tv ? `Bu hızla ${gunde(hiz.gun)} bitirirsin` : `Bu hızla ${gunde(hiz.gun)} yetişirsin`), el('p', {}, `Haftada ${hiz.hafta} bölüm izliyorsun, ${hiz.kalan} bölüm kaldı.`)),
        y.durum === 'bitti' && el('button', { type: 'button', class: 'kutu', on: () => bittiSayfasi(id) }, el('b', {}, y.cumle ? `“${y.cumle}”` : 'Aklında ne kaldı?'), el('p', {}, y.son ? tarih(y.son) : 'Tek cümle yaz')),
        sezonlar,
        yeni && el('h2', {}, 'Sıradaki yeni bölüm'),
        yeni && el('p', { style: 'font-size:17px' }, `${bolumAdi(y, yeni.b)}, ${gelis(yeni.an)}${saatli(yeni.an)}`),
        y.durum !== 'sirada' && el('div', { style: 'margin-top:6px' }, serit('Birlikte izle', birlikteYazi(y), () => birlikte(id), 'serit acikRenk')),
        y.tv && el('p', { class: 'sola', style: 'margin-top:18px;font-size:14.5px' }, 'Bölümler: ', kaynak(`https://www.tvmaze.com/shows/${y.tv}`, 'TVmaze'))),
      el('div', { class: 'alt' }, ana1, el('div', { class: 'yanyana' },
        suren && dugme('Bırak', () => { degistir('yapim', id, { durum: 'yarim' }); eve(); }, 'yazi'),
        !y.tv && dugme('Düzelt', () => elle({ ...y }, id), 'yazi'),
        y.durum === 'yarim' && dugme('Listeye geri al', () => { degistir('yapim', id, { durum: 'sirada' }); liste(); }, 'yazi'),
        dugme('Sil', () => silSayfasi(id), 'yazi')))];
    const yer = window.scrollY;
    if (yerinde) { goster(null, ...govde); window.scrollTo(0, yer); } else iceri(...govde);
  }
  function basla(id) {
    const y = S.yapim[id];
    S.yapim[id] = { ...y, durum: 'izliyorum', yer: y.yer || 0, bas: y.bas || bugun(), z: Date.now() };
    koy('tek', 'secili', { id });
    yapimSayfasi(id);
  }
  function silSayfasi(id) {
    const kapat = sayfa('Sil', el('h2', {}, `“${S.yapim[id].ad}” silinsin mi?`), el('p', { class: 'sola' }, 'Bölümleri, satırları ve cümlesi de silinir. Günebakan’daki işaretlerin kalır.'), el('div', { class: 'yigin' }, dugme('Sil', () => {
      // İşaretler Günebakan'da kalsın diye izlenen günler elle işaretli sayılır
      const gunler = [...new Set(Kayit.izlemeler(S, id).map((o) => o.g))].map((g) => [g, Kayit.gunDurumu(S, g)]);
      for (const [g, d] of gunler) if (d !== null && !Kayit.sinirli(S, g)) S.gun[g] = { d, z: Date.now() };
      degistir('yapim', id, { sil: true, ortak: false });
      kapat();
      eve();
    }), dugme('Vazgeç', () => kapat(), 'dugme bos')));
  }

  // ---- arkadaşla izleme ----
  const birlikteYazi = (y) => {
    if (!arkadas) return 'Zincirini yürüttüğün arkadaşınla';
    if (!y.ortak) return `${kisaAd(arkadas.ad)} nerede kaldığını görsün`;
    const o = (arkadas.onun || {})[Kayit.anahtar(y)];
    if (!o) return `${kisaAd(arkadas.ad)} daha eklemedi`;
    const f = (o.yer || 0) - (y.yer || 0);
    return y.tur === 'film' ? `${kisaAd(arkadas.ad)} ${o.yer ? 'izledi' : 'daha izlemedi'}` : f === 0 ? `${kisaAd(arkadas.ad)} ile aynı yerdesin` : `${kisaAd(arkadas.ad)} ${Math.abs(f)} bölüm ${f > 0 ? 'önde' : 'geride'}`;
  };
  const gonder = () => { clearTimeout(bekleyenEsitleme); return Promise.resolve(esitliyor).then(() => esitle()); };
  function birlikte(id) {
    const y = S.yapim[id];
    const bas = [geriSatiri(() => yapimSayfasi(id)), el('h1', { style: 'font-size:29px;line-height:1.2' }, 'Birlikte'), el('p', { style: 'margin-top:4px;font-size:17px' }, [y.ad, y.tur !== 'film' && !tekSezon(y) && sezonAdi(y, Math.min(Kayit.toplam(y), (y.yer || 0) + 1))].filter(Boolean).join(', '))];
    if (!arkadas) {
      const z = zincir();
      return iceri(bas, el('div', { class: 'orta' }, el('div', { class: 'kutu' }, el('b', {}, 'Önce bir arkadaşın olmalı'), el('p', {}, !S.uid ? 'Günebakan’da kullandığın hesapla giriş yap. Zincirini bir arkadaşınla yürütüyorsan burada da birlikte izlersiniz.' : `Günebakan’da “${z ? z.ad : 'Dizi ve film'}” zincirini bir arkadaşınla yürüt. O da kendi zincirini Devamı Var’a bağlayınca burada birbirinizi görürsünüz.`))),
        el('div', { class: 'alt' }, S.uid && z ? el('a', { class: 'dugme', href: `../?ac=${encodeURIComponent(z.id)}` }, 'Günebakan’da davet et') : dugme('Ayarlar', ayarlar)));
    }
    const ad = kisaAd(arkadas.ad);
    if (!y.ortak) return iceri(bas, el('div', { class: 'orta' }, el('div', { class: 'kisi', style: 'margin-top:20px' }, yuzCiz(arkadas.resim), el('span', {}, el('b', {}, arkadas.ad), el('span', { class: 'sola' }, 'Günebakan’daki arkadaşın'))), el('div', { class: 'kutu' }, el('p', {}, `${ad} yalnızca bu ${y.tur === 'film' ? 'filmde' : 'dizide'} hangi bölümde olduğunu ve yazdığın satırları görür. Satırın, o da o bölümü izleyince açılır.`), el('p', {}, 'Öteki dizilerin ve filmlerin görünmez.'))),
      el('div', { class: 'alt' }, dugme(`${ad} ile izle`, () => { degistir('yapim', id, { ortak: true }); gonder().then(() => ekran.querySelector('[data-birlikte]') && birlikte(id)); birlikte(id); })));
    const B = window.IzleBulut;
    const ben = B.kimlik(profil, hesap);
    const o = (arkadas.onun || {})[Kayit.anahtar(y)];
    const film = y.tur === 'film';
    const f = o ? (o.yer || 0) - (y.yer || 0) : 0;
    const i = film ? 0 : suan(y);
    const satir = Kayit.satirlari(y, o);
    const neresi = (n) => (film ? (n ? 'izledi' : 'daha izlemedi') : n ? `${bolumAdi(y, Math.min(n, Kayit.toplam(y)))}de` : 'daha başlamadı');
    iceri(bas, el('div', { class: 'orta', 'data-birlikte': '1' },
      el('div', { class: 'kisi', style: 'margin-top:20px' }, yuzCiz(ben.resim), el('span', {}, el('b', {}, ben.ad), el('span', { class: 'sola' }, film ? (y.yer ? 'izledin' : 'daha izlemedin') : y.yer ? `${bolumAdi(y, y.yer)}desin` : 'daha başlamadın'))),
      !film && kutular(y, i),
      el('div', { class: 'kisi ikinci' }, yuzCiz(arkadas.resim), el('span', {}, el('b', {}, arkadas.ad), el('span', { class: 'sola' }, o ? `${neresi(o.yer || 0)}${!film && f ? `, ${Math.abs(f)} bölüm ${f > 0 ? 'önde' : 'geride'}` : ''}` : 'Devamı Var’ı açınca burada görünür'))),
      !film && o && kutular({ ...y, yer: Math.min(o.yer || 0, Kayit.toplam(y)) }, i),
      satir.kapali.map((x) => el('div', { class: 'kutu' }, el('b', {}, film ? `${ad} bir cümle bıraktı` : `${ad} ${no2(y, x.b)}. bölüme bir satır bıraktı`), el('p', {}, film ? 'Sen de izleyince açılır, sürprizi bozulmaz.' : `Sen de ${no2(y, x.b)}. bölümü izleyince açılır, sürprizi bozulmaz.`))),
      satir.acik.map((x) => el('div', { class: 'kutu' }, el('b', {}, film ? `${ad} yazmış` : `${ad}, ${bolumAdi(y, x.b)}`), el('p', {}, x.m)))),
      el('div', { class: 'alt' }, el('p', { class: 'sessiz' }, 'Günebakan’daki arkadaşlık kullanılır.'), dugme('Birlikte ayarı', () => {
        const kapat = sayfa('Birlikte ayarı', el('h2', {}, 'Birlikte izlemeyi bırak'), el('p', { class: 'sola' }, `${ad} artık bu ${film ? 'filmdeki' : 'dizideki'} yerini ve satırlarını görmez. Kendi kaydın durur.`), el('div', { class: 'yigin' }, dugme('Bırak', () => { degistir('yapim', id, { ortak: false }); gonder(); kapat(); yapimSayfasi(id); }), dugme('Vazgeç', () => kapat(), 'dugme bos')));
      }, 'dugme bos')));
  }
  /** Arkadaş bir diziyi seninle paylaştı */
  function teklif(k, v) {
    const ad = kisaAd(arkadas.ad);
    const bende = Kayit.yapimlar(S).find((y) => Kayit.anahtar(y) === k);
    const hata = el('p', { class: 'hata', role: 'status' });
    const evet = dugme(v.tur === 'film' ? 'Listeme ekle' : 'Birlikte izleyelim', async () => {
      evet.disabled = true;
      let id = bende && bende.id;
      if (bende) degistir('yapim', id, { ortak: true, ...(bende.durum === 'sirada' && v.tur !== 'film' ? { durum: 'izliyorum', yer: bende.yer || 0 } : null) });
      else {
        const temel = { ad: String(v.ad).slice(0, 120), tur: v.tur === 'film' ? 'film' : 'dizi', durum: v.tur === 'film' ? 'sirada' : 'izliyorum', yer: 0, bas: v.tur === 'film' ? '' : bugun(), ortak: true };
        let ek = v.tur === 'film' ? (/^Q\d+$/.test(k) ? { wd: k } : {}) : { sez: [Math.max(1, Math.min(2000, Number(v.kac) || 1))] };
        if (v.tv) {
          try { ek = { tv: Number(v.tv), ...(await diziGetir(Number(v.tv))) }; } catch (e) { evet.disabled = false; hata.textContent = 'Bölümler şu an getirilemedi. İnternetini kontrol et.'; return; }
        }
        id = kimlik();
        koy('yapim', id, { ...temel, ...ek });
      }
      gonder();
      kapat();
      yapimSayfasi(id);
    });
    const kapat = sayfa(v.ad, el('h2', {}, v.ad), el('p', { class: 'sola' }, `${ad} bunu seninle izlemek istiyor.${v.tur !== 'film' && v.yer ? ` ${v.yer} bölüm izlemiş.` : ''}`), hata, el('div', { class: 'yigin' }, evet, dugme('Şimdi değil', () => { koy('tek', `red-${k}`, { d: 1 }); kapat(); ana(null); }, 'dugme bos')));
  }

  // ---- listeler ----
  let suzgec = '';
  /** Dizinin sayfasına listeden girildiyse geri oku listeye döner */
  let donus = null;
  const listeSatiri = (y, dugmesi, alt) => el('div', {}, el('button', { type: 'button', on: () => { donus = liste; yapimSayfasi(y.id); } }, el('b', {}, y.ad), el('span', {}, alt || turu(y))), dugmesi);
  function liste(yon = true) {
    if (yon) suzgec = '';
    const l = Kayit.yapimlar(S, 'sirada').filter((y) => !suzgec || y.tur === suzgec);
    const yarim = Kayit.yapimlar(S, 'yarim');
    const suren = Kayit.yapimlar(S, 'izliyorum', 'dizi');
    const biten = Kayit.yapimlar(S, 'bitti');
    const bf = biten.filter((y) => y.tur === 'film').length;
    const cipler = secenek('Göster', suzgec, [['', 'Hepsi'], ['film', 'Film'], ['dizi', 'Dizi']], (x) => { suzgec = x; liste(false); });
    [...cipler.children].forEach((x) => x.classList.add('kara'));
    const govde = [geriSatiri(eve), el('div', { class: 'orta' }, el('h1', { style: 'font-size:29px;line-height:1.2' }, 'İzleyeceklerim'), cipler,
      l.length ? el('div', { class: 'izleListe', style: 'margin-top:8px' }, l.map((y) => listeSatiri(y, dugme(y.tur === 'film' ? 'İzledim' : 'Başla', () => (y.tur === 'film' ? filmIzledim(y.id) : basla(y.id)), 'kucuk', { 'aria-label': `${y.ad}, ${y.tur === 'film' ? 'izledim' : 'başla'}` }))))
        : el('p', { class: 'ortali', style: 'margin:30px 0 10px;color:var(--mute);font-size:17px' }, suzgec === 'film' ? 'Listende film yok.' : suzgec === 'dizi' ? 'Listende dizi yok.' : 'Merak ettiğini ekle, unutma.'),
      suren.length > 4 && [el('h2', {}, 'Süren dizilerin'), el('div', { class: 'izleListe' }, suren.map((y) => listeSatiri(y, null, durumu(y))))],
      yarim.length > 0 && [el('h2', {}, 'Yarım bıraktıkların'), el('div', { class: 'izleListe' }, yarim.map((y) => listeSatiri(y, null, `${bolumAdi(y, Math.max(1, y.yer || 0))}de bıraktın`)))],
      biten.length > 0 && el('div', { style: 'margin-top:8px' }, serit('İzlediklerin', [bf && `${bf} film`, biten.length - bf && `${biten.length - bf} dizi`].filter(Boolean).join(', '), izlediklerim))),
      el('div', { class: 'alt' }, dugme('Dizi ya da film ekle', () => ara()))];
    if (yon) iceri(...govde);
    else goster(null, ...govde);
  }
  function izlediklerim() {
    const l = Kayit.yapimlar(S, 'bitti').reverse();
    const yillar = [...new Set(l.map((y) => (y.son || bugun()).slice(0, 4)))].sort().reverse();
    iceri(ust('İzlediklerin', null, () => liste()), el('div', { class: 'orta' }, yillar.map((yil) => {
      const yl = l.filter((y) => (y.son || bugun()).slice(0, 4) === yil);
      const f = yl.filter((y) => y.tur === 'film').length;
      return [el('h2', { class: 'buyukBaslik' }, yil), el('p', { class: 'sola' }, [f && `${f} film`, yl.length - f && `${yl.length - f} dizi`].filter(Boolean).join(', ')), el('div', { class: 'izleListe' }, yl.map((y) => el('div', {}, el('button', { type: 'button', on: () => { donus = izlediklerim; yapimSayfasi(y.id); } }, el('b', {}, y.ad), el('span', {}, `${y.tur === 'film' ? 'Film' : 'Dizi'}${y.son ? `, ${tarih(y.son)}` : ''}`), y.cumle && el('span', { class: 'cumle', style: 'display:block' }, y.cumle)))))];
    })));
  }

  // ---- arama ve ekleme ----
  const getir = async (adres, kesici) => {
    const k = kesici || (window.AbortController ? new AbortController() : null);
    const zaman = setTimeout(() => k && k.abort(), 12000);
    try {
      const r = await fetch(adres, { signal: k ? k.signal : undefined });
      if (!r.ok) throw new Error(String(r.status));
      return await r.json();
    } finally {
      clearTimeout(zaman);
    }
  };
  const wikidata = (p) => `https://www.wikidata.org/w/api.php?${new URLSearchParams({ format: 'json', origin: '*', ...p })}`;
  const FILM = 'haswbstatement:' + ['Q11424', 'Q29168811', 'Q202866', 'Q24869', 'Q506240', 'Q93204'].map((q) => `P31=${q}`).join('|');
  const varlikAra = (q, sart, dil, kac) => wikidata({ action: 'query', generator: 'search', gsrsearch: `${q} ${sart}`, gsrlimit: kac, prop: 'entityterms', wbetterms: 'label|description', wbetlanguage: dil, uselang: dil });
  const diziGetir = async (tv) => {
    const v = Kayit.bolumler(await getir(`https://api.tvmaze.com/shows/${tv}?embed=episodes`), Date.now());
    S.tazele[`tv${tv}`] = Date.now();
    return v || { sez: [1], sonu: false, gelen: {} };
  };
  /** Süren dizilere yeni bölüm eklenmiş mi: dizi başına günde bir sorulur */
  let soruyor = false;
  async function bolumleriSor() {
    if (soruyor || !navigator.onLine || !S.girdi) return;
    soruyor = true;
    let degisti = false;
    try {
      const l = Kayit.yapimlar(S).filter((y) => y.tv && !y.sonu && (y.durum === 'izliyorum' || y.durum === 'sirada') && Date.now() - (S.tazele[`tv${y.tv}`] || 0) > 20 * 36e5).slice(0, 8);
      for (const { id, tv } of l) {
        const yeni = await diziGetir(tv);
        const o = S.yapim[id] && !S.yapim[id].sil && Kayit.guncelle(S.yapim[id], yeni);
        if (o) {
          if (o.durum === 'izliyorum' && bitti(o)) Object.assign(o, { durum: 'bitti', son: (Kayit.sonIzleme(S, id) || {}).g || bugun() });
          koy('yapim', id, o);
          degisti = true;
        }
      }
      if (l.length) yaz(true);
    } catch (e) {
      // İnternet ya da kaynak kapalıysa eldeki bölümler kalır, sonra yeniden sorulur
    } finally {
      soruyor = false;
    }
    if (degisti && evdeMi()) ana(null);
  }
  const IPUCU = 'Dizinin ya da filmin adını yaz. Türkçe adı da olur.';
  function ara(ilk = '') {
    const sonuc = el('div', { class: 'yigin', style: 'margin-top:14px' });
    const durum = el('p', { class: 'sola', role: 'status', style: 'margin-top:10px' }, IPUCU);
    const kutu = el('input', { type: 'search', class: 'araKutu', placeholder: 'Dizi ya da film adı', 'aria-label': 'Dizi ya da film ara', autocomplete: 'off', enterkeyhint: 'search', maxlength: '100', value: ilk });
    let sira = 0;
    let bekle = 0;
    let kesici = null;
    const bul = async () => {
      const q = kutu.value.trim().replace(/["|:~*?\\]/g, ' ').replace(/\s+/g, ' ').trim();
      const bu = ++sira;
      if (kesici) kesici.abort();
      if (q.length < 2) {
        sonuc.replaceChildren();
        durum.textContent = IPUCU;
        return;
      }
      durum.textContent = 'Aranıyor';
      kesici = window.AbortController ? new AbortController() : null;
      const dene = (adres) => getir(adres, kesici).catch(() => null);
      const [tv, filmTr, filmEn, diziTr] = await Promise.all([dene(`https://api.tvmaze.com/search/shows?${new URLSearchParams({ q })}`), dene(varlikAra(q, FILM, 'tr', 6)), dene(varlikAra(q, FILM, 'en', 6)), dene(varlikAra(q, 'haswbstatement:P8600', 'tr', 3))]);
      if (bu !== sira) return;
      // Türkçe adıyla aranan dizinin TVmaze'deki karşılığı
      const turkce = await Promise.all(Kayit.varliklar(diziTr, null, q).map(async (v) => ({ ...v, tv: Kayit.tvKimligi(await dene(wikidata({ action: 'wbgetclaims', entity: v.wd, property: 'P8600' }))) })));
      if (bu !== sira) return;
      const diziler = Kayit.diziler(tv);
      for (const { tv: t, ad, yil } of turkce.filter((v) => v.tv).reverse()) {
        const i = diziler.findIndex((x) => x.tv === t);
        const es = i < 0 ? { tur: 'dizi', tv: t, yil, kanal: '' } : diziler.splice(i, 1)[0];
        diziler.unshift({ ...es, ad });
      }
      const l = Kayit.harman(diziler.slice(0, 7), Kayit.varliklar(filmTr, filmEn, q).map((v) => ({ tur: 'film', ...v })), q);
      sonuc.replaceChildren(...l.map((k) => el('button', { type: 'button', class: 'serit sonuc', on: () => sec(k) }, el('span', {}, el('b', {}, k.ad), el('span', {}, [k.tur === 'film' ? 'Film' : 'Dizi', k.yil, k.kanal].filter(Boolean).join(', '))), el('span', { html: ikon('arti', 22) }))));
      const hic = !tv && !filmTr;
      durum.textContent = l.length ? 'Dokun, listene ya da izlediklerine ekle.' : hic ? `${navigator.onLine ? 'Arama şu an çalışmıyor.' : 'İnternet yok.'} Aşağıdan elle ekleyebilirsin.` : 'Bulunamadı. Aşağıdan elle ekleyebilirsin.';
    };
    kutu.addEventListener('input', () => { clearTimeout(bekle); bekle = setTimeout(bul, 500); });
    kutu.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(bekle); kutu.blur(); bul(); } });
    iceri(ust('Dizi ya da film ekle'), el('div', { class: 'orta' }, el('label', { class: 'araSatir' }, el('span', { html: ikon('ara', 22) }), kutu), durum, sonuc),
      el('div', { class: 'alt' }, dugme('Listede yok, elle ekle', () => elle({ ad: kutu.value.trim() }), 'dugme bos')));
    birakirken = () => { clearTimeout(bekle); sira++; if (kesici) kesici.abort(); };
    if (ilk) bul();
    else kutu.focus({ preventScroll: true });
  }
  /** Aramada seçilen: bölümleri ya da süresi getirilir, sonra nereye ekleneceği sorulur */
  function sec(k) {
    const var1 = Kayit.yapimlar(S).find((y) => Kayit.anahtar(y) === Kayit.anahtar(k));
    if (var1) return yapimSayfasi(var1.id);
    const bilgi = el('p', { class: 'sola', role: 'status' }, 'Bilgileri getiriliyor');
    const alt = el('div', { class: 'yigin' });
    const kapat = sayfa(k.ad, el('h2', {}, k.ad), bilgi, alt);
    const { kanal, ...temel } = k;
    const ekle = (y, durum) => {
      const id = kimlik();
      koy('yapim', id, { ...y, durum, yer: 0, bas: durum === 'izliyorum' ? bugun() : '' });
      return id;
    };
    const hazir = (y) => {
      bilgi.textContent = [turu(y), y.tur === 'dizi' && y.sonu ? 'tamamlandı' : '', kanal].filter(Boolean).join(', ');
      alt.replaceChildren(
        y.tur === 'film' ? dugme('İzleyeceklerime ekle', () => { ekle(y, 'sirada'); kapat(); liste(); }) : dugme('İzliyorum', () => { const id = ekle(y, 'izliyorum'); koy('tek', 'secili', { id }); kapat(); yapimSayfasi(id); }),
        y.tur === 'film' ? dugme('Bunu izledim', () => { const id = ekle(y, 'sirada'); kapat(); filmIzledim(id); }, 'dugme bos') : dugme('İzleyeceklerime ekle', () => { ekle(y, 'sirada'); kapat(); liste(); }, 'dugme bos'));
    };
    if (k.tur === 'film') getir(wikidata({ action: 'wbgetclaims', entity: k.wd, property: 'P2047' })).then(Kayit.filmSuresi, () => 0).then((sure) => hazir({ ...temel, ...(sure ? { sure } : null) }));
    else diziGetir(k.tv).then((b) => hazir({ ...temel, ...b }), () => { bilgi.textContent = 'Bölümler şu an getirilemedi. İnternetini kontrol edip yeniden dene ya da elle ekle.'; alt.replaceChildren(dugme('Elle ekle', () => { kapat(); elle({ ad: k.ad }); }, 'dugme bos')); });
  }
  /** Elle ekleme ve elle eklenenin düzeltilmesi */
  function elle(k, id = null) {
    const o = { tur: k.tur || 'dizi', sez: [...(k.sez || [10])], sure: k.sure || 0 };
    const [ad, adK] = yaziKutusu('Adı', k.ad);
    const hata = el('p', { class: 'hata', role: 'status' });
    const ayrinti = el('div', {});
    const ciz = () => ayrinti.replaceChildren(...(o.tur === 'film' ? [sayac('Kaç dakika?', 'dakika', o.sure, { adim: 5, az: 0, cok: 600 }, (v) => { o.sure = v; })] : [
      ...o.sez.map((n, i) => sayac(o.sez.length > 1 ? `${i + 1}. sezon kaç bölüm?` : 'Kaç bölüm?', 'bölüm', n, { az: 1, cok: 999 }, (v) => { o.sez[i] = v; })),
      el('div', { class: 'yanyana', style: 'margin-top:8px' }, dugme('Sezon ekle', () => { o.sez.push(o.sez[o.sez.length - 1]); ciz(); }, 'yazi'), o.sez.length > 1 && dugme('Son sezonu çıkar', () => { o.sez.pop(); ciz(); }, 'yazi')),
    ]));
    ciz();
    const kaydet = (durum) => {
      const yazi = ad.value.trim();
      if (!yazi) { hata.textContent = 'Adını yaz.'; return ad.focus(); }
      const y = { ad: yazi, tur: o.tur, ...(o.tur === 'film' ? (o.sure ? { sure: o.sure } : null) : { sez: o.sez }) };
      if (id) {
        if (Kayit.toplam(y) < (S.yapim[id].yer || 0)) { hata.textContent = `${S.yapim[id].yer} bölüm izlemişsin, daha az olamaz.`; return; }
        const yeni = { ...S.yapim[id], ...y };
        // Yeni sezon eklendiyse biten dizi yeniden sürer
        if (yeni.tur === 'dizi' && yeni.durum === 'bitti' && !bitti(yeni)) Object.assign(yeni, { durum: 'izliyorum', son: '' });
        koy('yapim', id, yeni);
        return yapimSayfasi(id);
      }
      const kim = kimlik();
      koy('yapim', kim, { ...y, durum, yer: 0, bas: durum === 'izliyorum' ? bugun() : '' });
      if (durum === 'izliyorum') { koy('tek', 'secili', { id: kim }); return yapimSayfasi(kim); }
      liste();
    };
    const alt = el('div', { class: 'alt' });
    const dugmeler = () => alt.replaceChildren(...[hata, id ? dugme('Kaydet', () => kaydet()) : o.tur === 'film' ? dugme('İzleyeceklerime ekle', () => kaydet('sirada')) : dugme('İzliyorum', () => kaydet('izliyorum')), !id && o.tur === 'dizi' && dugme('İzleyeceklerime ekle', () => kaydet('sirada'), 'dugme bos')].filter(Boolean));
    dugmeler();
    iceri(ust(id ? 'Düzelt' : 'Elle ekle', null, id ? () => yapimSayfasi(id) : () => ara()), el('div', { class: 'orta' }, !id && secenek('Türü', o.tur, [['dizi', 'Dizi'], ['film', 'Film']], (v) => { o.tur = v; ciz(); dugmeler(); }), adK, ayrinti), alt);
  }

  // ---- ayarlar ----
  function zincirSec(sonra) {
    if (!S.uid) {
      const hata = el('p', { class: 'hata', role: 'status' });
      const g = dugme('Google ile giriş yap', () => { g.disabled = true; girisYap((oldu) => { g.disabled = false; if (oldu) { kapat0(); zincirSec(sonra); } else hata.textContent = hesapHata; }); });
      const kapat0 = sayfa('Günebakan', el('h2', {}, 'Önce giriş yap'), el('p', { class: 'sola' }, 'Zincirlerini görebilmem için Günebakan’da kullandığın Google hesabıyla giriş yapmalısın.'), el('div', { class: 'yigin' }, g), hata);
      return;
    }
    const kutu = el('div', { class: 'yigin' }, el('p', { class: 'sola' }, 'Zincirlerin getiriliyor'));
    const kapat = sayfa('Günebakan', el('h2', {}, 'Hangi zincir işaretlensin?'), kutu);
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
        l.length > 0 && el('p', { class: 'sola' }, 'Parça olan günler o zincirde “Yaptım” olarak işaretlenir.'),
        !zincirler && el('p', { class: 'sola' }, hesapHata || 'Zincirler getirilemedi. İnternetini kontrol et.'),
        zincirler && !l.some((c) => c.id === 'yan-izle') && dugme('Yeni zincir aç', async () => {
          const B = window.IzleBulut;
          const yeni = yeniZincir();
          try {
            await B.zincirAc(hesap.uid, yeni);
            bagla({ id: yeni.id, ad: yeni.name });
          } catch (e) { kutu.append(el('p', { class: 'hata' }, neden(e))); }
        }, 'dugme bos'),
        zincir() && dugme('Bağlantıyı kaldır', () => bagla(null), 'dugme bos'),
      ].filter(Boolean));
    };
    const bekle = (n) => (hesap || n <= 0 ? Promise.resolve() : new Promise((ok) => setTimeout(ok, 150)).then(() => bekle(n - 1)));
    bekle(20).then(() => Promise.resolve(esitliyor)).then(() => esitle()).then(doldur);
  }
  /** Resim, ad soyad ve e-posta */
  function kisiKarti() {
    const B = window.IzleBulut;
    if (!hesap || !B) return el('p', {}, 'Giriş yapıldı');
    const { ad, resim } = B.kimlik(profil, hesap);
    return el('div', { class: 'kisi' }, yuzCiz(resim), el('span', {}, el('b', {}, ad), el('span', { class: 'sola' }, hesap.eposta)));
  }

  const kaynak = (href, ad) => el('a', { href, target: '_blank', rel: 'noopener' }, ad);
  function ayarlar() {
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
      const govde = [
        ust('Ayarlar'),
        el('div', { class: 'orta ayarlar', 'data-ayar': '1' },
          el('section', {}, el('h2', {}, 'Hesap'),
            S.uid && (hesap || !oturumBelli)
              ? [kisiKarti(), el('p', { class: 'sola' }, 'Dizilerin ve filmlerin hesabında durur, her cihazda açılır. Adını ve resmini Günebakan’dan değiştirirsin.'), dugme('Çıkış yap', cikis, 'dugme bos')]
              : [el('p', { class: 'sola' }, S.uid ? 'Oturumun kapandı. Kaydın bu cihazda duruyor, girince hesabına gider.' : 'Günebakan’da kullandığın hesapla gir, zincirin kendiliğinden bağlansın. Kaydın şu an yalnızca bu cihazda.'), giris],
            hata),
          el('section', {}, el('h2', {}, 'Halkan'), el('p', { class: 'sola' }, S.tek.tur.d === 'sinir' ? `Günde en çok ${S.tek.tur.kac} bölüm. Sınırını aşmadığın gün bir parça olur.` : 'İzlediğin gün bir parça olur.'), dugme('Türünü değiştir', () => turSec(false), 'dugme bos')),
          el('section', {}, el('h2', {}, 'Günebakan'), el('p', { class: 'sola' }, zincir() ? `Parça olan gün “${zincir().ad}” zinciri kendiliğinden işaretlenir. Haftada kaç gün olduğunu ve hatırlatma saatini Günebakan’dan değiştirirsin.` : 'Parça olan gün Günebakan’daki zincirini kendiliğinden işaretleyebilir.'), dugme(zincir() ? 'Zinciri değiştir' : 'Zincir seç', () => zincirSec(() => ekran.querySelector('[data-ayar]') && ciz(null)), 'dugme bos')),
          el('section', {}, el('h2', {}, 'Bölümler ve filmler'), el('p', { class: 'sola' }, 'Dizilerin bölümleri ', kaynak('https://www.tvmaze.com/', 'TVmaze'), ', filmler ', kaynak('https://www.wikidata.org/', 'Wikidata'), ' kayıtlarından gelir. Aradığın ad onlara sorulur, adın ve hesabın gönderilmez.')),
          el('section', {}, el('h2', {}, 'Gizlilik'), el('p', { class: 'sola' }, 'Hangi bilginin nerede durduğu ve nasıl silindiği.'), el('a', { class: 'dugme bos', href: '../gizlilik/' }, 'Oku'))),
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
          await window.IzleBulut.cikis();
        } catch (e) { /* oturum zaten kapalı olabilir */ }
        clearTimeout(bekleyenEsitleme);
        hesap = null;
        profil = null;
        arkadas = null;
        zincirler = null;
        S = Kayit.bos();
        yaz(true);
        kapat();
        eve();
      });
      const kapat = sayfa('Çıkış yap', el('h2', {}, 'Çıkış yapılsın mı?'), el('p', { class: 'sola' }, 'Günebakan’dan ve öteki yan uygulamalardan da çıkılır. Kaydın hesabında kalır, bu cihazdan silinir.'), el('div', { class: 'yigin' }, evet, dugme('Vazgeç', () => kapat(), 'dugme bos')), not);
    };
    ciz('ileri');
  }

  // ---- açılış ----
  /** Uygulama açık kalıp gün değişirse ana ekran yenilenir */
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || !S) return;
    const ev = ekran.querySelector('[data-ev]');
    if (ev && !acikSayfa && ev.dataset.ev !== bugun()) ana(null);
    if (S.uid) esitle();
    bolumleriSor();
  });
  fetch('logo.svg?v=1')
    .then((r) => (r.ok ? r.text() : ''))
    .catch(() => '')
    .then((svg) => {
      logoCizim = svg;
      S = oku();
      ana(null);
      bulutuAc();
      bolumleriSor();
    });
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('/zincir/izle/sw.js').catch(() => {});
})();
