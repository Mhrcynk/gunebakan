/* Spor Yap: hazır hareket listesi. Kimlik -> [tür, set, hedef, Türkçe ad, İngilizce ad, aranınca bulunsun diye öteki adları, düz harfle]
   tür: a ağırlık ve tekrar, t yalnızca tekrar, s süre (hedef saniye). Kimlik kayıtta durur, değiştirilmez ve silinmez; ad değişebilir. */
(function (kok) {
  'use strict';
  const { iki } = typeof Dock === 'undefined' ? require('../../ortak/dil.js') : Dock;
  const L = {
    // bacak ve kalça
    squat: ['a', 3, 8, () => iki('Squat', 'Squat'), 'comelme bacak'],
    onsquat: ['a', 3, 8, () => iki('Önden squat', 'Front squat'), 'comelme bacak'],
    goblet: ['a', 3, 10, () => iki('Goblet squat', 'Goblet squat'), 'comelme dambil bacak'],
    vsquat: ['t', 3, 15, () => iki('Vücut ağırlığıyla squat', 'Bodyweight squat'), 'comelme evde bacak'],
    deadlift: ['a', 3, 5, () => iki('Deadlift', 'Deadlift'), 'yerden kaldirma sirt'],
    romen: ['a', 3, 8, () => iki('Romen deadlift', 'Romanian deadlift'), 'rdl arka bacak'],
    bacakpres: ['a', 3, 10, () => iki('Bacak pres', 'Leg press'), 'leg press makine'],
    bacakbukme: ['a', 3, 12, () => iki('Bacak bükme', 'Leg curl'), 'leg curl hamstring arka bacak'],
    bacakacma: ['a', 3, 12, () => iki('Bacak açma', 'Leg extension'), 'leg extension on bacak'],
    hamle: ['a', 3, 10, () => iki('Dambılla hamle', 'Dumbbell lunge'), 'lunge bacak'],
    vhamle: ['t', 3, 12, () => iki('Hamle', 'Lunge'), 'lunge evde bacak'],
    bulgar: ['a', 3, 10, () => iki('Bulgar squat', 'Bulgarian split squat'), 'tek bacak'],
    kalcaitis: ['a', 3, 10, () => iki('Kalça itiş', 'Hip thrust'), 'hip thrust'],
    kopru: ['t', 3, 15, () => iki('Kalça köprüsü', 'Glute bridge'), 'glute bridge evde'],
    baldir: ['a', 3, 15, () => iki('Baldır kaldırma', 'Calf raise'), 'calf raise kalf'],
    icbacak: ['a', 3, 12, () => iki('İç bacak', 'Hip adduction'), 'adduktor makine'],
    disbacak: ['a', 3, 12, () => iki('Dış bacak', 'Hip abduction'), 'abduktor makine'],
    duvar: ['s', 3, 30, () => iki('Duvarda oturma', 'Wall sit'), 'wall sit evde bacak'],
    // göğüs
    bench: ['a', 3, 8, () => iki('Bench pres', 'Bench press'), 'gogus pres bench press halter'],
    egikbench: ['a', 3, 8, () => iki('Eğik bench pres', 'Incline bench press'), 'incline ust gogus'],
    dambilpres: ['a', 3, 10, () => iki('Dambıl pres', 'Dumbbell press'), 'gogus dumbbell press'],
    egikdambil: ['a', 3, 10, () => iki('Eğik sehpada dambıl pres', 'Incline dumbbell press'), 'incline ust gogus'],
    goguspres: ['a', 3, 10, () => iki('Göğüs pres makinesi', 'Chest press machine'), 'chest press'],
    fly: ['a', 3, 12, () => iki('Göğüs açış', 'Chest fly'), 'fly dambil'],
    kelebek: ['a', 3, 12, () => iki('Kelebek', 'Pec deck'), 'pec deck butterfly gogus makine'],
    kablofly: ['a', 3, 12, () => iki('Kabloda göğüs açış', 'Cable fly'), 'crossover fly'],
    sinav: ['t', 3, 10, () => iki('Şınav', 'Push-up'), 'push up evde gogus'],
    dizsinav: ['t', 3, 10, () => iki('Diz üstü şınav', 'Knee push-up'), 'push up evde gogus'],
    dips: ['t', 3, 8, () => iki('Paralel bar', 'Dips'), 'dips gogus arka kol'],
    // sırt
    kurek: ['a', 3, 10, () => iki('Kürek çekiş', 'Seated row'), 'row sirt kablo'],
    halterkurek: ['a', 3, 8, () => iki('Halterle kürek çekiş', 'Barbell row'), 'bent over row sirt'],
    dambilkurek: ['a', 3, 10, () => iki('Tek kol dambıl çekiş', 'One-arm dumbbell row'), 'row sirt kurek'],
    onsirt: ['a', 3, 10, () => iki('Önden sırt çekiş', 'Lat pulldown'), 'lat pulldown kanat makine'],
    duzkol: ['a', 3, 12, () => iki('Düz kol çekiş', 'Straight-arm pulldown'), 'pullover kanat'],
    barfiks: ['t', 3, 6, () => iki('Barfikste çekiş', 'Pull-up'), 'pull up chin up barfiks sirt'],
    terskurek: ['t', 3, 10, () => iki('Ters kürek çekiş', 'Inverted row'), 'row sirt evde'],
    sirtacma: ['t', 3, 12, () => iki('Sırt açma', 'Back extension'), 'hyperextension bel'],
    yuzcekis: ['a', 3, 15, () => iki('Yüze çekiş', 'Face pull'), 'face pull arka omuz'],
    silkme: ['a', 3, 12, () => iki('Omuz silkme', 'Shrug'), 'shrug trapez'],
    // omuz
    omuzpres: ['a', 3, 8, () => iki('Omuz pres', 'Shoulder press'), 'shoulder press overhead military'],
    dambilomuz: ['a', 3, 10, () => iki('Dambılla omuz pres', 'Dumbbell shoulder press'), 'shoulder press'],
    arnold: ['a', 3, 10, () => iki('Arnold pres', 'Arnold press'), 'omuz'],
    yanacis: ['a', 3, 12, () => iki('Yana açış', 'Lateral raise'), 'lateral raise omuz'],
    onacis: ['a', 3, 12, () => iki('Öne kaldırış', 'Front raise'), 'front raise omuz'],
    arkaomuz: ['a', 3, 12, () => iki('Arka omuz açış', 'Rear delt fly'), 'reverse fly'],
    // kol
    halterkol: ['a', 3, 10, () => iki('Halterle kol bükme', 'Barbell curl'), 'biceps curl pazi'],
    dambilkol: ['a', 3, 10, () => iki('Dambılla kol bükme', 'Dumbbell curl'), 'biceps curl pazi'],
    cekic: ['a', 3, 10, () => iki('Çekiç kol bükme', 'Hammer curl'), 'hammer curl pazi biceps'],
    scott: ['a', 3, 10, () => iki('Scott sehpada kol bükme', 'Preacher curl'), 'biceps preacher pazi'],
    kablokol: ['a', 3, 12, () => iki('Kabloda kol bükme', 'Cable curl'), 'biceps curl pazi'],
    arkakol: ['a', 3, 12, () => iki('Arka kol itiş', 'Triceps pushdown'), 'triceps pushdown kablo'],
    basustu: ['a', 3, 12, () => iki('Baş üstü arka kol', 'Overhead triceps extension'), 'triceps'],
    alinarka: ['a', 3, 10, () => iki('Yatarak arka kol', 'Skull crusher'), 'triceps skull crusher'],
    sehpadips: ['t', 3, 12, () => iki('Sehpada dips', 'Bench dip'), 'triceps arka kol evde'],
    // karın
    plank: ['s', 3, 30, () => iki('Plank', 'Plank'), 'karin evde'],
    yanplank: ['s', 3, 20, () => iki('Yan plank', 'Side plank'), 'karin evde'],
    mekik: ['t', 3, 15, () => iki('Mekik', 'Crunch'), 'karin sit up evde'],
    tammekik: ['t', 3, 12, () => iki('Tam mekik', 'Sit-up'), 'karin evde'],
    bacakkaldirma: ['t', 3, 12, () => iki('Bacak kaldırma', 'Leg raise'), 'karin leg raise evde'],
    asilibacak: ['t', 3, 8, () => iki('Asılı bacak kaldırma', 'Hanging leg raise'), 'karin barfiks'],
    rus: ['t', 3, 20, () => iki('Rus dönüşü', 'Russian twist'), 'karin evde'],
    tekerlek: ['t', 3, 8, () => iki('Karın tekerleği', 'Ab wheel'), 'rollout'],
    olubocek: ['t', 3, 10, () => iki('Ölü böcek', 'Dead bug'), 'karin evde'],
    kablokarin: ['a', 3, 12, () => iki('Kabloda mekik', 'Cable crunch'), 'karin'],
    superman: ['t', 3, 12, () => iki('Superman', 'Superman'), 'bel sirt evde'],
    // bütün vücut
    kettlebell: ['a', 3, 15, () => iki('Kettlebell savurma', 'Kettlebell swing'), 'swing'],
    burpee: ['t', 3, 10, () => iki('Burpee', 'Burpee'), 'evde kardiyo'],
    dagci: ['s', 3, 30, () => iki('Dağ tırmanışı', 'Mountain climber'), 'evde karin kardiyo'],
    acilkapan: ['s', 3, 30, () => iki('Zıplayarak açıl kapan', 'Jumping jacks'), 'evde jumping jack kardiyo'],
    ip: ['s', 3, 60, () => iki('İp atlama', 'Jump rope'), 'kardiyo'],
    ciftci: ['s', 3, 30, () => iki('Çiftçi yürüyüşü', 'Farmer’s walk'), 'farmer walk'],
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
  const ad = (id) => (Object.hasOwn(L, id) ? L[id][3]() : null);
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
  const Hareketler = { L, KAS, KASLAR, ad, hazir, ara, sade, ayir, kas, kasAdi, sporKas };
  if (typeof module !== 'undefined' && module.exports) module.exports = Hareketler;
  else kok.Hareketler = Hareketler;
})(typeof globalThis !== 'undefined' ? globalThis : this);
