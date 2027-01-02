/* Spor Yap: hazır hareket listesi. Kimlik -> [tür, set, hedef, ad, aranınca bulunsun diye Türkçesi ve öteki adları, düz harfle]. Ad iki dilde de İngilizcedir, salonda öyle geçer (kullanıcı kararı, 2 Ocak 2027)
   tür: a ağırlık ve tekrar, t yalnızca tekrar, s süre (hedef saniye). Kimlik kayıtta durur, değiştirilmez ve silinmez; ad değişebilir. */
(function (kok) {
  'use strict';
  const { iki } = typeof Dock === 'undefined' ? require('../../ortak/dil.js') : Dock;
  const L = {
    // bacak ve kalça
    squat: ['a', 3, 8, 'Squat', 'comelme bacak'],
    onsquat: ['a', 3, 8, 'Front squat', 'onden comelme bacak'],
    goblet: ['a', 3, 10, 'Goblet squat', 'comelme dambil bacak'],
    vsquat: ['t', 3, 15, 'Bodyweight squat', 'vucut agirligiyla comelme evde bacak'],
    deadlift: ['a', 3, 5, 'Deadlift', 'yerden kaldirma sirt'],
    romen: ['a', 3, 8, 'Romanian deadlift', 'romen rdl arka bacak'],
    bacakpres: ['a', 3, 10, 'Leg press', 'bacak pres leg press makine'],
    bacakbukme: ['a', 3, 12, 'Leg curl', 'bukme leg curl hamstring arka bacak'],
    bacakacma: ['a', 3, 12, 'Leg extension', 'acma leg extension on bacak'],
    hamle: ['a', 3, 10, 'Dumbbell lunge', 'dambilla hamle lunge bacak'],
    vhamle: ['t', 3, 12, 'Lunge', 'hamle lunge evde bacak'],
    bulgar: ['a', 3, 10, 'Bulgarian split squat', 'bulgar tek bacak'],
    kalcaitis: ['a', 3, 10, 'Hip thrust', 'kalca itis hip thrust'],
    kopru: ['t', 3, 15, 'Glute bridge', 'kalca koprusu glute bridge evde'],
    baldir: ['a', 3, 15, 'Calf raise', 'baldir kaldirma calf raise kalf'],
    icbacak: ['a', 3, 12, 'Hip adduction', 'ic bacak adduktor makine'],
    disbacak: ['a', 3, 12, 'Hip abduction', 'dis bacak abduktor makine'],
    duvar: ['s', 3, 30, 'Wall sit', 'duvarda oturma wall sit evde bacak'],
    // göğüs
    bench: ['a', 3, 8, 'Bench press', 'gogus pres bench press halter'],
    egikbench: ['a', 3, 8, 'Incline bench press', 'egik pres incline ust gogus'],
    dambilpres: ['a', 3, 10, 'Dumbbell press', 'dambil pres gogus dumbbell press'],
    egikdambil: ['a', 3, 10, 'Incline dumbbell press', 'egik sehpada dambil pres incline ust gogus'],
    goguspres: ['a', 3, 10, 'Chest press machine', 'gogus pres makinesi chest press'],
    fly: ['a', 3, 12, 'Chest fly', 'gogus acis fly dambil'],
    kelebek: ['a', 3, 12, 'Pec deck', 'kelebek pec deck butterfly gogus makine'],
    kablofly: ['a', 3, 12, 'Cable fly', 'kabloda gogus acis crossover fly'],
    sinav: ['t', 3, 10, 'Push-up', 'sinav push up evde gogus'],
    dizsinav: ['t', 3, 10, 'Knee push-up', 'diz ustu sinav push up evde gogus'],
    dips: ['t', 3, 8, 'Dips', 'paralel bar dips gogus arka kol'],
    // sırt
    kurek: ['a', 3, 10, 'Seated row', 'kurek cekis row sirt kablo'],
    halterkurek: ['a', 3, 8, 'Barbell row', 'halterle kurek cekis bent over row sirt'],
    dambilkurek: ['a', 3, 10, 'One-arm dumbbell row', 'tek kol dambil cekis row sirt kurek'],
    onsirt: ['a', 3, 10, 'Lat pulldown', 'onden sirt cekis lat pulldown kanat makine'],
    duzkol: ['a', 3, 12, 'Straight-arm pulldown', 'duz kol cekis pullover kanat'],
    barfiks: ['t', 3, 6, 'Pull-up', 'barfikste cekis pull up chin up barfiks sirt'],
    terskurek: ['t', 3, 10, 'Inverted row', 'ters kurek cekis row sirt evde'],
    sirtacma: ['t', 3, 12, 'Back extension', 'sirt acma hyperextension bel'],
    yuzcekis: ['a', 3, 15, 'Face pull', 'yuze cekis face pull arka omuz'],
    silkme: ['a', 3, 12, 'Shrug', 'omuz silkme shrug trapez'],
    // omuz
    omuzpres: ['a', 3, 8, 'Shoulder press', 'omuz pres shoulder press overhead military'],
    dambilomuz: ['a', 3, 10, 'Dumbbell shoulder press', 'dambilla omuz pres shoulder press'],
    arnold: ['a', 3, 10, 'Arnold press', 'pres omuz'],
    yanacis: ['a', 3, 12, 'Lateral raise', 'yana acis lateral raise omuz'],
    onacis: ['a', 3, 12, 'Front raise', 'one kaldiris front raise omuz'],
    arkaomuz: ['a', 3, 12, 'Rear delt fly', 'arka omuz acis reverse fly'],
    // kol
    halterkol: ['a', 3, 10, 'Barbell curl', 'halterle kol bukme biceps curl pazi'],
    dambilkol: ['a', 3, 10, 'Dumbbell curl', 'dambilla kol bukme biceps curl pazi'],
    cekic: ['a', 3, 10, 'Hammer curl', 'cekic kol bukme hammer curl pazi biceps'],
    scott: ['a', 3, 10, 'Preacher curl', 'scott sehpada kol bukme biceps preacher pazi'],
    kablokol: ['a', 3, 12, 'Cable curl', 'kabloda kol bukme biceps curl pazi'],
    arkakol: ['a', 3, 12, 'Triceps pushdown', 'arka kol itis triceps pushdown kablo'],
    basustu: ['a', 3, 12, 'Overhead triceps extension', 'bas ustu arka kol triceps'],
    alinarka: ['a', 3, 10, 'Skull crusher', 'yatarak arka kol triceps skull crusher'],
    sehpadips: ['t', 3, 12, 'Bench dip', 'sehpada dips triceps arka kol evde'],
    // karın
    plank: ['s', 3, 30, 'Plank', 'karin evde'],
    yanplank: ['s', 3, 20, 'Side plank', 'yan karin evde'],
    mekik: ['t', 3, 15, 'Crunch', 'mekik karin sit up evde'],
    tammekik: ['t', 3, 12, 'Sit-up', 'tam mekik karin evde'],
    bacakkaldirma: ['t', 3, 12, 'Leg raise', 'bacak kaldirma karin leg raise evde'],
    asilibacak: ['t', 3, 8, 'Hanging leg raise', 'asili bacak kaldirma karin barfiks'],
    rus: ['t', 3, 20, 'Russian twist', 'rus donusu karin evde'],
    tekerlek: ['t', 3, 8, 'Ab wheel', 'karin tekerlegi rollout'],
    olubocek: ['t', 3, 10, 'Dead bug', 'olu bocek karin evde'],
    kablokarin: ['a', 3, 12, 'Cable crunch', 'kabloda mekik karin'],
    superman: ['t', 3, 12, 'Superman', 'bel sirt evde'],
    // bütün vücut
    kettlebell: ['a', 3, 15, 'Kettlebell swing', 'savurma swing'],
    burpee: ['t', 3, 10, 'Burpee', 'evde kardiyo'],
    dagci: ['s', 3, 30, 'Mountain climber', 'dag tirmanisi evde karin kardiyo'],
    acilkapan: ['s', 3, 30, 'Jumping jacks', 'ziplayarak acil kapan evde jumping jack kardiyo'],
    ip: ['s', 3, 60, 'Jump rope', 'ip atlama kardiyo'],
    ciftci: ['s', 3, 30, 'Farmer’s walk', 'ciftci yuruyusu farmer walk'],
  };
  /** Hareketin çalıştırdığı yerler: "asıl|yardımcı". Vücut çizimi (vucut.js) bununla boyanır */
  const KAS = {
    squat: 'onbacak kalca|arkabacak bel', onsquat: 'onbacak kalca|bel', goblet: 'onbacak kalca', vsquat: 'onbacak kalca', deadlift: 'kalca arkabacak bel|sirt trapez onkol onbacak', romen: 'arkabacak kalca|bel',
    bacakpres: 'onbacak kalca', bacakbukme: 'arkabacak', bacakacma: 'onbacak', hamle: 'onbacak kalca|arkabacak', vhamle: 'onbacak kalca|arkabacak', bulgar: 'onbacak kalca|arkabacak', kalcaitis: 'kalca|arkabacak', kopru: 'kalca|arkabacak', baldir: 'baldir', icbacak: 'onbacak', disbacak: 'kalca', duvar: 'onbacak|kalca',
    bench: 'gogus|omuz arkakol', egikbench: 'gogus|omuz arkakol', dambilpres: 'gogus|omuz arkakol', egikdambil: 'gogus|omuz arkakol', goguspres: 'gogus|omuz arkakol', fly: 'gogus', kelebek: 'gogus', kablofly: 'gogus', sinav: 'gogus|omuz arkakol karin', dizsinav: 'gogus|omuz arkakol', dips: 'gogus arkakol|omuz',
    kurek: 'sirt|trapez pazi', halterkurek: 'sirt|trapez pazi bel', dambilkurek: 'sirt|trapez pazi', onsirt: 'sirt|pazi', duzkol: 'sirt', barfiks: 'sirt|pazi onkol', terskurek: 'sirt|trapez pazi', sirtacma: 'bel|kalca arkabacak', yuzcekis: 'omuz trapez', silkme: 'trapez|onkol',
    omuzpres: 'omuz|arkakol', dambilomuz: 'omuz|arkakol', arnold: 'omuz|arkakol', yanacis: 'omuz', onacis: 'omuz', arkaomuz: 'omuz|trapez',
    halterkol: 'pazi|onkol', dambilkol: 'pazi|onkol', cekic: 'pazi onkol', scott: 'pazi|onkol', kablokol: 'pazi|onkol', arkakol: 'arkakol', basustu: 'arkakol', alinarka: 'arkakol', sehpadips: 'arkakol|gogus omuz',
    plank: 'karin|yankarin bel', yanplank: 'yankarin|karin', mekik: 'karin', tammekik: 'karin', bacakkaldirma: 'karin', asilibacak: 'karin|onkol', rus: 'yankarin|karin', tekerlek: 'karin|sirt', olubocek: 'karin', kablokarin: 'karin', superman: 'bel|kalca',
    kettlebell: 'kalca arkabacak|bel', burpee: 'onbacak gogus|omuz arkakol karin', dagci: 'karin|onbacak omuz', acilkapan: 'baldir|onbacak omuz', ip: 'baldir|onkol', ciftci: 'onkol trapez|karin',
  };
  /** Başka sporlarda en çok çalışan yerler. Adı yazılan sporun neresini çalıştırdığı bilinmez */
  const SPOR_KAS = { hali: 'onbacak arkabacak kalca baldir', kosu: 'onbacak arkabacak kalca baldir', yuruyus: 'onbacak baldir', yuzme: 'sirt omuz arkakol', bisiklet: 'onbacak kalca baldir' };
  /** Önden arkaya, yukarıdan aşağıya */
  const KASLAR = ['omuz', 'gogus', 'pazi', 'onkol', 'karin', 'yankarin', 'onbacak', 'trapez', 'sirt', 'arkakol', 'bel', 'kalca', 'arkabacak', 'baldir'];
  /** Haftada en az iki gün çalışması istenen büyük bölgeler. Ön kol, bel, yan karın ve üst sırt bunlarla birlikte çalışır, ayrıca sayılmaz */
  const BUYUK = ['gogus', 'sirt', 'omuz', 'pazi', 'arkakol', 'karin', 'kalca', 'onbacak', 'arkabacak', 'baldir'];
  const kasAdi = (k) => {
    switch (k) {
      case 'omuz': return iki('Omuz', 'Shoulders');
      case 'gogus': return iki('Göğüs', 'Chest');
      case 'pazi': return iki('Pazı', 'Biceps');
      case 'onkol': return iki('Ön kol', 'Forearms');
      case 'karin': return iki('Karın', 'Abs');
      case 'yankarin': return iki('Yan karın', 'Obliques');
      case 'onbacak': return iki('Ön bacak', 'Quads');
      case 'trapez': return iki('Üst sırt', 'Upper back');
      case 'sirt': return iki('Sırt', 'Back');
      case 'arkakol': return iki('Arka kol', 'Triceps');
      case 'bel': return iki('Bel', 'Lower back');
      case 'kalca': return iki('Kalça', 'Glutes');
      case 'arkabacak': return iki('Arka bacak', 'Hamstrings');
      default: return iki('Baldır', 'Calves');
    }
  };
  const ayir = (t) => { const [a = '', b = ''] = String(t || '').split('|'); const l = (x) => x.split(' ').filter((k) => KASLAR.includes(k)); return { ana: l(a), yan: l(b) }; };
  const kas = (id) => ayir(Object.hasOwn(KAS, id) ? KAS[id] : '');
  const sporKas = (spor) => ayir(Object.hasOwn(SPOR_KAS, spor) ? SPOR_KAS[spor] : '').ana;
  /** Türkçe harf, büyük küçük ayrımı aranırken sayılmaz */
  const sade = (t) => String(t).toLocaleLowerCase('tr').replace(/\u0131/g, 'i').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  const ad = (id) => (Object.hasOwn(L, id) ? L[id][3] : null);
  const hazir = (id) => (Object.hasOwn(L, id) ? { id, tur: L[id][0], set: L[id][1], hedef: L[id][2], ad: ad(id) } : null);
  /** Yazdıkça bulur: her sözcük adın ya da öteki adların bir sözcüğünün başında aranır, adı öyle başlayan öne gelir */
  const ara = (q) => {
    const s = sade(q).split(' ').filter(Boolean);
    const puan = (id) => {
      const adi = sade(ad(id));
      const hepsi = `${adi} ${sade(L[id][4])}`.split(' ');
      if (!s.every((w) => hepsi.some((h) => h.startsWith(w)))) return 0;
      return adi.startsWith(s.join(' ')) ? 3 : s.every((w) => adi.split(' ').some((h) => h.startsWith(w))) ? 2 : 1;
    };
    return Object.keys(L).map((id, i) => ({ id, i, p: s.length ? puan(id) : 1 })).filter((x) => x.p).sort((a, b) => b.p - a.p || a.i - b.i).map((x) => hazir(x.id));
  };
  /** Bölgeyi asıl çalıştıran hazır hareketler, listedeki sırayla */
  const kasinkiler = (k) => Object.keys(L).filter((id) => kas(id).ana.includes(k)).map(hazir);
  const Hareketler = { L, KAS, KASLAR, BUYUK, kasinkiler, ad, hazir, ara, sade, ayir, kas, kasAdi, sporKas };
  if (typeof module !== 'undefined' && module.exports) module.exports = Hareketler;
  else kok.Hareketler = Hareketler;
})(typeof globalThis !== 'undefined' ? globalThis : this);
