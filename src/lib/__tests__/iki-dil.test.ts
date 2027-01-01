/** İki dil: her görünen metnin İngilizcesi vardır, İngilizcesinde Türkçe kalmaz, dil bir kez seçilir. */
import { aralik, cogul, dil, dilBul, dilIle, gundeYaz, gunYaz, iki, kacinci, kisaAralik, sayi, uzunGun, vele } from '../../../ortak/dil';
import { DAY, type Day, mondayOf, toISO } from '../calendar';
import { BLANK, type Chain, statusText } from '../chains';
import { type Account, due, keyOf, payloadOf } from '../dispatch';

const { existsSync, readdirSync, readFileSync } = jest.requireActual('fs') as {
  existsSync: (f: string) => boolean;
  readdirSync: (d: string, o: { withFileTypes: true }) => { name: string; isDirectory: () => boolean }[];
  readFileSync: (f: string, e: 'utf8') => string;
};
const oku = (f: string) => readFileSync(f, 'utf8');
const gez = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (/^(__tests__|testing)$/.test(f.name) ? [] : f.isDirectory() ? gez(`${d}/${f.name}`) : [`${d}/${f.name}`]));
const YAN = ['gecer', 'ingilizce', 'kitap', 'spor'];
const KOD = [...gez('src'), ...gez('widgets'), ...gez('ortak').filter((f) => !/bulut|giris|\/sw\.js|\/dil\.js/.test(f)), 'bildirim/gonderici.ts', ...YAN.flatMap((a) => [`public/${a}/uygulama.js`, `public/${a}/kayit.js`]), 'public/kitap/arama.js', 'public/spor/hareketler.js'].filter((f) => /\.(js|tsx?)$/.test(f));

/** Yazının içindeki yazı ve ifadeleri atlayarak bir sonraki sınırı bulur */
const atla = (s: string, i: number): number => {
  const t = s[i];
  if (t === "'" || t === '"') { for (i++; s[i] !== t; i++) if (s[i] === '\\') i++; return i + 1; }
  if (t === '`') {
    for (i++; s[i] !== '`'; i++) {
      if (s[i] === '\\') i++;
      else if (s[i] === '$' && s[i + 1] === '{') i = kapan(s, i + 2, '}') - 1;
    }
    return i + 1;
  }
  return i + 1;
};
const kapan = (s: string, i: number, son: string): number => {
  for (let d = 0; i < s.length; ) {
    if (!d && s[i] === son) return i + 1;
    if ('([{'.includes(s[i])) d++;
    else if (')]}'.includes(s[i])) d--;
    i = atla(s, i);
  }
  throw new Error('kapanmayan ifade');
};
/** iki(…, …) çağrıları: [Türkçesi, İngilizcesi], geriye kalan kod ayrıca döner */
const ayir = (ham: string): { ciftler: [string, string][]; kalan: string } => {
  const s = ham;
  const ciftler: [string, string][] = [];
  let kalan = '';
  let son = 0;
  for (const m of s.matchAll(/(?<![\w.])(?:window\.Dock\.)?iki\(/g)) {
    if (m.index < son) continue;
    const bas = m.index + m[0].length;
    let i = bas;
    for (let d = 0; d || s[i] !== ','; ) {
      if ('([{'.includes(s[i])) d++;
      else if (')]}'.includes(s[i])) d--;
      i = atla(s, i);
    }
    const bit = kapan(s, i + 1, ')');
    ciftler.push([s.slice(bas, i), s.slice(i + 1, bit - 1).trim()]);
    kalan += s.slice(son, m.index);
    son = bit;
  }
  return { ciftler, kalan: kalan + s.slice(son) };
};
/** Yorumlar çıkar, satır içi adresler kalır */
const yorumsuz = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/([;,{})\s])\/\/ .*$/gm, '$1');
const HARF = /[çğıöşüÇĞİÖŞÜ]/;
/** İki dilde de aynı kalan adlar */
const AD = /Günebakan|Türkçe\b|Barış Özcan|Türkiye/g;
/** Ekranda görünmeyen ya da yalnızca Türkçe cümlede kullanılan satırlar: günlük kaydı, hata, Türkçe ekler, yazılanı okuyan kurallar, İngilizcede hiç çıkmayan düğmeler */
const HARIC = /console\.|quiet\('|new Error\(|const (ADAY|WORD|IN|TO|NTH|OF|too|birarada|duz|turkceYazi|turkceHarf|trDugme|oku|trB) = |\[ğışİ\]|turkce\(sec\)/;

test('dil: seçilen geçerlidir, eski kullanıcı Türkçe kalır, yeni gelende telefona bakılır', () => {
  expect(dilBul('en', true, ['tr-TR'])).toBe('en');
  expect(dilBul('tr', false, ['en-US'])).toBe('tr');
  expect(dilBul(null, true, ['en-US'])).toBe('tr');
  expect(dilBul('fr', false, ['de-DE', 'tr'])).toBe('en');
  expect(dilBul(null, false, ['tr-CY'])).toBe('tr');
  expect(dilBul(null, false, undefined)).toBe('tr');
});
test('dil kısa süre değişir ve hata olsa da geri döner', () => {
  expect(dilIle('en', () => iki('a', 'b'))).toBe('b');
  expect(() => dilIle('en', () => { throw new Error('x'); })).toThrow('x');
  expect(dil()).toBe('tr');
  expect(dilIle(undefined, () => iki('a', 'b'))).toBe('a');
});
test('sayı, gün ve aralık iki dilde doğru yazılır', () => {
  const g = Date.parse('2027-04-07T00:00:00Z');
  const h = Date.parse('2027-03-29T00:00:00Z');
  expect([gunYaz(g), gundeYaz(g), uzunGun(g), kisaAralik(h, g)]).toEqual(['7 Nisan', '7 Nisan’da', '7 Nisan Çarşamba', '29 Mar – 7 Nis']);
  dilIle('en', () => {
    expect([gunYaz(g), gundeYaz(g), uzunGun(g), kisaAralik(h, g), aralik(g, g + 4 * 864e5)]).toEqual(['April 7', 'on April 7', 'Wednesday, April 7', 'Mar 29 – Apr 7', 'April 7 – 11']);
    expect([0, 1, 2].map((n) => cogul(n, 'day'))).toEqual(['0 days', '1 day', '2 days']);
    expect([1, 2, 3, 4, 11, 12, 13, 21, 112].map(kacinci).join()).toBe('1st,2nd,3rd,4th,11th,12th,13th,21st,112th');
    expect([sayi(1250), vele(['A', 'B', 'C'])]).toEqual(['1,250', 'A, B and C']);
  });
});
test('görünen her metnin iki dili vardır', () => {
  const kalanlar: string[] = [];
  const bozuk: string[] = [];
  for (const f of KOD) {
    const { ciftler, kalan } = ayir(yorumsuz(oku(f)));
    for (const s of kalan.split('\n')) if (HARF.test(s.replace(AD, '')) && !HARIC.test(s) && f !== 'src/lib/measure.ts') kalanlar.push(`${f}: ${s.trim().slice(0, 160)}`);
    for (const [tr, en] of ciftler) {
      const e = en.replace(AD, '');
      // Türkçe harf, düz kesme işareti, cümlede tire ve tekil sayıya elle yazılmış çoğul olmaz
      if (HARF.test(e) || /[a-z]'[a-z]/.test(en.replace(/\$\{[^]*\}/g, '')) || / [—–] [a-z]/.test(en) || /\$\{(n|dk|kac|gun)\} (day|week|chain|book|page|word|time|minute|craving|wave)s\b/.test(en)) bozuk.push(`${f}: ${en}`);
      if (/^['`]/.test(tr) && tr !== "' akşamı'" && /^['`]\s*['`]$/.test(en) && HARF.test(tr)) bozuk.push(`${f}: boş ${tr}`);
    }
  }
  expect(kalanlar).toEqual([]);
  expect(bozuk).toEqual([]);
});
test('Türkçe harf taşımayan Türkçe sözcük de tek dilde kalmaz', () => {
  const parcalar = KOD.filter((f) => f.startsWith('src/') && f !== 'src/lib/measure.ts').map((f) => ({ f, ...ayir(yorumsuz(oku(f))) }));
  const sozcuk = (l: string[]) => new Set(l.flatMap((s) => s.replace(/\$\{[^{}]*\}/g, ' ').toLowerCase().match(/[a-zçğıöşü]{3,}/g) ?? []));
  const en = sozcuk(parcalar.flatMap((p) => p.ciftler.map((c) => c[1])));
  const tr = new Set([...sozcuk(parcalar.flatMap((p) => p.ciftler.map((c) => c[0])))].filter((w) => !en.has(w)));
  const kalanlar = parcalar.flatMap(({ f, kalan }) => kalan.split('\n').filter((s) => !HARIC.test(s)).flatMap((s) => [
    // Cümle parçası: `${ad} seni bekliyor`
    ...(s.match(/`[^`]*`|'[^']*'/g) ?? []).map((x) => x.replace(/\$\{[^{}]*\}/g, ' ')).filter((x) => /[a-z] /.test(x) || /^` /.test(x)),
    // Cümlenin içindeki seçim: ${birakma ? 'direndin' : 'oldu'}
    ...[...s.matchAll(/\$\{[^{}]*\? '([^']*)' : '([^']*)'\}/g)].flatMap((m) => [m[1], m[2]]),
  ].filter((x) => !/[/():;?-]/.test(x) && (x.toLowerCase().match(/[a-zçğıöşü]{3,}/g) ?? []).some((w) => tr.has(w))).map((x) => `${f}: ${x.trim()}`)));
  expect(kalanlar).toEqual([]);
});
test('açılışta hesaplanan metin yoktur: dil sonradan belli olur, gönderici iki dilde yazar', () => {
  const erken: string[] = [];
  for (const f of KOD.filter((x) => !x.startsWith('public/') || x === 'public/gecer/kayit.js'))
    for (const satir of yorumsuz(oku(f)).split('\n'))
      if (/^(export )?const \w+(: [^=]+)? = (?!.*=>)(?!function)/.test(satir) && /(?<!return )\biki\(/.test(satir) && !/get \w+\(\)/.test(satir)) erken.push(`${f}: ${satir.slice(0, 120)}`);
  expect(erken).toEqual([]);
});
test('sayfalar iki dildedir', () => {
  const g = oku('public/gizlilik/index.html');
  const [tr, en] = ['tr', 'en'].map((d) => g.slice(g.indexOf(`<div data-dil="${d}"`), g.indexOf('</div>', g.indexOf(`<div data-dil="${d}"`))));
  // Bir dile eklenen madde ötekinde unutulmasın
  for (const e of ['<h2>', '<li>', '<p']) expect([e, en.split(e).length]).toEqual([e, tr.split(e).length]);
  expect(HARF.test(en.replace(AD, ''))).toBe(false);
  // Davetin İngilizce önizlemelisi aynı sayfadır
  const govde = (f: string) => oku(f).trim().split('</head>')[1];
  expect(govde('public/davet/en/index.html')).toBe(govde('public/davet/index.html'));
  expect(oku('public/davet/en/index.html')).toContain('Your friend invites you to Günebakan');
  for (const s of [6, 9, 12, 15, 18, 21]) {
    expect(existsSync(`public/gecer/hatirlat/en/${s}.ics`)).toBe(true);
    const saat = (d: string) => /DTSTART:\S+/.exec(oku(`public/gecer/hatirlat/${d}${s}.ics`))![0];
    expect(saat('en/')).toBe(saat(''));
  }
});
test('Dile Gel’in dersleri İngilizce arayüzde eksiksizdir ve Türkçe göstermez', () => {
  const K = jest.requireActual('../../../public/ingilizce/kayit.js') as { dildeki: (c: unknown, en: unknown) => Icerik };
  type Icerik = { kelimeler: Record<string, { tr: string; en: string; yanlis?: string[] }>; olcum: string[][]; test: Record<string, Record<string, string[][]>>; seviyeler: Record<string, { haftalar: { kur: { tr: string }[]; soyle: { tr: string }[]; anlam: { sik: string[] }; yeni: { sik: string[] } }[] }> };
  const c = JSON.parse(oku('public/ingilizce/icerik.json')) as Icerik;
  const e = K.dildeki(c, JSON.parse(oku('public/ingilizce/icerik-en.json')));
  expect(K.dildeki(c, null)).toBe(c);
  expect(JSON.stringify(e).match(/[^"]*[çğışÇĞİÖŞÜ][^"]*/g)).toBeNull();
  expect(JSON.stringify(e)).not.toContain('undefined');
  const anlam = Object.values(e.kelimeler).map((k) => k.tr);
  expect(anlam.filter((a) => !a)).toEqual([]);
  expect(new Set(anlam).size).toBe(anlam.length);
  // Açıklamada kelimenin kendisi geçerse soru cevabını söyler
  const soyler = (w: string, a: string) => new RegExp(`\\b${w}\\b`, 'i').test(a);
  expect(Object.entries(e.kelimeler).filter(([w, k]) => soyler(w, k.tr)).map(([w]) => w)).toEqual([]);
  expect(e.olcum.filter(([w, a]) => !a || soyler(w, a)).map(([w]) => w)).toEqual([]);
  expect(new Set(e.olcum.map((x) => x[1])).size).toBe(e.olcum.length);
  for (const s of Object.values(e.seviyeler)) for (const h of s.haftalar) {
    for (const x of [...h.kur, ...h.soyle]) expect(x.tr).toBeTruthy();
    for (const q of [h.anlam, h.yeni]) expect(new Set(q.sik).size).toBe(3);
  }
  for (const t of Object.values(e.test)) for (const l of Object.values(t)) for (const [, ...sik] of l) expect(new Set(sik).size).toBe(sik.length);
});
test('rastgele hayatlarda bildirim iki dilde de aynı anahtarla gider, İngilizcesinde Türkçe kalmaz', () => {
  let t = 7;
  const r = (n: number) => { t = (t * 1103515245 + 12345) % 2147483648; return Math.floor((t / 2147483648) * n); };
  let gelen = 0;
  for (let i = 0; i < 150; i++) {
    const [y, m, d] = [2027, r(12), 1 + r(28)];
    const saat = `${String(7 + r(15)).padStart(2, '0')}:${r(2) ? '00' : '30'}`;
    const now = new Date(y, m, d, Number(saat.slice(0, 2)), Number(saat.slice(3)) + r(4));
    const bugun = Date.UTC(y, m, d);
    const chains = Object.fromEntries(Array.from({ length: 1 + r(4) }, (_, k) => {
      const id = `z${k}`;
      const sik = 2 + r(5);
      const days = Object.fromEntries(Array.from({ length: 40 }, (_x, j) => toISO(bugun - (j + (r(3) ? 1 : 0)) * DAY)).filter(() => r(sik) > 0).map((g) => [g, 1 as const]));
      return [id, { ...BLANK, id, name: `Chain ${k}`, quit: r(3) === 0, goal: (1 + r(7)) as 1, time: k ? `${String(7 + r(15)).padStart(2, '0')}:00` : saat, start: toISO(bugun - r(80) * DAY), days, ...(r(4) ? null : { next: { [toISO(bugun - DAY)]: 'Shoes by the door' } }) }];
    }));
    const a = { chains } as unknown as Account;
    const [tr, en] = ['tr', 'en'].map((x) => dilIle(x, () => due(a, now, 0).map((k) => ({ key: keyOf(k), ...payloadOf(k, 'https://x/') }))));
    expect(en.map((k) => k.key)).toEqual(tr.map((k) => k.key));
    for (const k of en) {
      gelen++;
      expect([k.title, k.body, ...k.actions.map((x) => x.title)].filter((s) => HARF.test(s.replace(AD, '')) || /\b1 \w+s\b|undefined|NaN/.test(s))).toEqual([]);
      expect(k.lang).toBe('en');
    }
    dilIle('en', () => {
      for (const c of Object.values(chains) as unknown as Chain[]) {
        const s = statusText(c, mondayOf(bugun as Day), bugun as Day);
        expect([s, HARF.test(s) || /\b1 (days|weeks)\b/.test(s)]).toEqual([s, false]);
      }
    });
  }
  expect(gelen).toBeGreaterThan(40);
});
