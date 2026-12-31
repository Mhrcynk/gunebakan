// eslint-disable-next-line @typescript-eslint/no-require-imports
const A = require('../../../public/kitap/arama.js');

/* Kaynakların 31 Aralık 2026'da verdiği cevaplardan kısaltıldı. Open Library: [ad, yazar, sayfa, baskı adı, dil, ISBN, eser no] */
type Ol = [string, string, number, string, string?, string?, string?];
const ol = (...l: Ol[]) => ({ docs: l.map(([title, yazar, sayfa, baski, dil, isbn, no], i) => ({ key: `/works/${no || `OL${title}${i}W`}`, title, author_name: yazar ? [yazar] : undefined, number_of_pages_median: sayfa || undefined, editions: { docs: [{ title: baski, ...(dil ? { language: dil.split(',') } : {}), ...(isbn ? { isbn: [isbn] } : {}) }] } })) });
/* Inventaire: [no, ad, yazar, adın dili, asıl dil, asıl ad, Open Library eser no] */
type Ek = [number, string, string, string, string, string, string?];
const EK: Record<string, Ek> = {
  sir: [133734573, 'Sırların Sırrı', 'Dan Brown', 'tr', 'en', 'The Secret of Secrets', 'OL44031808W'],
  dahl: [1164830, 'Dünya Şampiyonu Danny', 'Roald Dahl', 'tr', 'en', 'Danny, the Champion of the World'],
  ask: [6097842, 'Aşk', 'Elif Şafak', 'tr', 'en', 'The Forty Rules of Love', 'OL20411060W'],
  morrison: [3614534, 'Aşk', 'Toni Morrison', 'tr', 'en', 'Love', 'OL15843891W'],
  kolera: [499396, 'Kolera Günlerinde Aşk', 'Gabriel García Márquez', 'tr', 'es', 'El amor en los tiempos del cólera'],
  kurk: [6092439, 'Kürk Mantolu Madonna', 'Sabahattin Ali', 'tr', 'tr', 'Kürk Mantolu Madonna', 'OL24327596W'],
  venus: [677592, 'Kürklü Venüs', 'Leopold von Sacher-Masoch', 'tr', 'de', 'Venus im Pelz'],
  opera: [378237, 'Aşk Operası', '', 'tr', 'it', 'La serva padrona'],
  habits: [98178602, 'Atomic Habits', 'James Clear', 'en', 'en', 'Atomic Habits', 'OL17930368W'],
  tarhan: [136429834, 'Huzur', 'Abdülhak Hamid Tarhan', 'tr', 'tr', 'Huzur'],
  tanpinar: [4658280, 'Huzur', 'Ahmet Hamdi Tanpınar', 'tr', 'tr', 'Huzur'],
  bin: [208460, '1984', 'George Orwell', 'tr', 'en', '1984'],
};
const YOK = { docs: [] };
type Kaynak = { ol?: unknown; tr?: unknown; ek?: string[]; gec?: number; hata?: 'ol' | 'ek' | 'hepsi' };
/** Kaynakların yerine geçer, sorulan adresleri yazar */
const kaynak = ({ ol: o = YOK, tr = YOK, ek = [], gec = 0, hata }: Kaynak) => {
  const sorulan: string[] = [];
  const getir = async (adres: string) => {
    sorulan.push(adres);
    const u = new URL(adres);
    const ekten = u.host === 'inventaire.io';
    if (hata === 'hepsi' || hata === (ekten ? 'ek' : 'ol')) throw new Error('503');
    if (!ekten) return /language:tur$/.test(u.searchParams.get('q') || '') ? tr : o;
    if (gec) await new Promise((r) => setTimeout(r, gec));
    if (u.pathname === '/api/search') return { results: ek.map((k) => ({ uri: `wd:Q${EK[k][0]}`, label: EK[k][1], description: '' })) };
    const entities: Record<string, unknown> = {};
    for (const [no, ad, yazar, adDili, asilDil, asil, eser] of Object.values(EK)) {
      entities[`wd:Q${no}`] = { originalLang: asilDil, labels: { [adDili]: ad }, claims: { ...(yazar ? { 'wdt:P50': [yazar] } : {}), 'wdt:P1476': [asil], ...(eser ? { 'wdt:P648': [eser] } : {}) } };
      if (yazar) entities[yazar] = { labels: { tr: yazar } };
    }
    return { entities };
  };
  return { getir, sorulan };
};
type Satir = { ad: string; yazar: string; sayfa: number; dil: string };
const bul = async (soru: string, k: Kaynak, sabir = 2500) => {
  const { getir, sorulan } = kaynak(k);
  const cizilen: Satir[][] = [];
  await A.bul(soru, { getir, ciz: (l: Satir[]) => cizilen.push(l), sabir });
  return { l: cizilen[cizilen.length - 1], cizilen, sorulan };
};
const adlar = (l: Satir[]) => l.map((k) => `${k.ad}, ${k.yazar}`);

test('bir kaynakta olmayan kitap öbüründen gelir', async () => {
  const { l } = await bul('dan brown sırların sırrı', { ek: ['sir', 'dahl'] });
  expect(l).toEqual([{ ad: 'Sırların Sırrı', yazar: 'Dan Brown', sayfa: 0, dil: 'tr' }]);
  const b = await bul('sırların sırrı', { ol: ol(["Sirlarin Sirri - Sirru'l-Esrâr", 'Kolektif', 176, "Sirlarin Sirri - Sirru'l-Esrâr"]), ek: ['sir'] });
  expect(b.l[0]).toMatchObject({ ad: 'Sırların Sırrı', yazar: 'Dan Brown' });
});
test('kısa ad başka kitapların arasında kaybolmaz: adı tam tutan ve Türkçe olan öndedir', async () => {
  const { l } = await bul('aşk', {
    ol: ol(['Go Ask Alice', 'Beatrice Sparks', 185, 'Go Ask Alice', 'eng'], ['Ugly Love', 'Colleen Hoover', 352, 'Çirkin Aşk', 'tur'], ['No quarter asked', 'Janet Dailey', 192, 'No quarter asked', 'eng']),
    tr: ol(['Ugly Love', 'Colleen Hoover', 352, 'Çirkin Aşk', 'tur'], ['Desperate Duchesses', 'Eloisa James', 400, 'Yüregime Ask Düstü', 'tur'], ['Falling in Love Again', 'Cathy Maxwell', 336, 'Geç Kalmış Aşk', 'tur'], ['First love', 'James Patterson', 336, 'Ilk Ask', 'tur'], ['Love', 'Toni Morrison', 208, 'Aşk', 'tur', '', 'OL15843891W']),
    ek: ['ask', 'kolera', 'opera', 'venus', 'habits', 'morrison'],
  });
  expect(adlar(l).slice(0, 3)).toEqual(['Aşk, Elif Şafak', 'Aşk, Toni Morrison', 'Çirkin Aşk, Colleen Hoover']);
  expect(adlar(l)).toContain('Kolera Günlerinde Aşk, Gabriel García Márquez');
  expect(l[1].sayfa).toBe(208);
  expect(adlar(l).join()).not.toMatch(/Opera/);
  const kar = await bul('kar', { ol: ol(['Advanced Inorganic Chemistry', 'Ashutosh Kar', 416, 'Advanced Inorganic Chemistry', 'eng'], ["Winter's Bone", 'Daniel Woodrell', 203, 'קר עד העצם', 'heb'], ['Snow', 'Orhan Pamuk', 496, 'Kar', 'tur'], ['Kar Küresi', 'Beyza Alkoç', 384, 'Kar Küresi', '', '9786057611635']) });
  expect(adlar(kar.l)).toEqual(['Kar, Orhan Pamuk', 'Kar Küresi, Beyza Alkoç', 'Advanced Inorganic Chemistry, Ashutosh Kar']);
});
test('yanlış ya da Türkçe harfsiz yazılan ad bulunur', async () => {
  expect(adlar((await bul('kurk mantolu madona', { ek: ['kurk', 'venus'] })).l)).toEqual(['Kürk Mantolu Madonna, Sabahattin Ali']);
  expect(adlar((await bul('sirlarin siri', { ek: ['sir'] })).l)).toEqual(['Sırların Sırrı, Dan Brown']);
});
test('aynı kitap bir kez çıkar, sayfası bilinen kaynaktan gelir', async () => {
  const { l } = await bul('hayvan çiftliği george orwell', { ol: ol(['Animal Farm', 'George Orwell', 128, 'Hayvan Çiftliği', 'tur'], ['Hayvan Çiftligi', 'George Orwell', 120, 'Hayvan Çiftligi'], ['Hayvan Ciftligi', 'George Orwell', 136, 'Hayvan Ciftligi']) });
  expect(l).toEqual([{ ad: 'Hayvan Çiftliği', yazar: 'George Orwell', sayfa: 128, dil: 'tr' }]);
  const k = await bul('kürk mantolu madonna', { ol: ol(['Kürk Mantolu Madonna', 'Sabahattin Ali', 0, 'Kürk Mantolu Madonna'], ['Kurk mantolu Madonna', 'Sabahattin Ali', 176, 'Kurk mantolu Madonna.', 'tur', '', 'OL24327596W']), ek: ['kurk'] });
  expect(k.l).toEqual([{ ad: 'Kürk Mantolu Madonna', yazar: 'Sabahattin Ali', sayfa: 176, dil: 'tr' }]);
});
test('ad: aranana benzeyen baskının adı yazılır', async () => {
  const o = ol(['Atomic Habits', 'James Clear', 322, 'Atomik Alışkanlıklar', 'tur', '', 'OL17930368W']);
  expect((await bul('atomik alışkanlıklar', { ol: o })).l).toEqual([{ ad: 'Atomik Alışkanlıklar', yazar: 'James Clear', sayfa: 322, dil: 'tr' }]);
  expect((await bul('atomic habits', { ol: o, ek: ['habits'] })).l).toEqual([{ ad: 'Atomic Habits', yazar: 'James Clear', sayfa: 322, dil: 'en' }]);
  // Yazar aranınca Türkçe ad gelir
  expect((await bul('dan brown', { ol: ol(['Inferno', 'Dan Brown', 576, 'Cehennem', 'tur'], ['Origin', 'Dan Brown', 632, 'Origen', 'spa']) })).l.map((k) => k.ad)).toEqual(['Cehennem', 'Origin']);
});
test('dil etiketi yalnızca bilinen dili yazar', async () => {
  const dil = async (...o: Ol) => A.dilAdi((await bul(o[3], { ol: ol(o) })).l[0].dil);
  expect(await dil('Snow', 'Orhan Pamuk', 496, 'Kar', 'tur')).toBe('Türkçe');
  expect(await dil('Inferno', 'Dan Brown', 480, 'Inferno', 'eng')).toBe('İngilizce');
  expect(await dil('Kayip Hizmetci', 'Tarquin Hall', 340, 'Kayip Hizmetci')).toBe('');
  expect(await dil('Dictionary', 'x', 340, 'Dictionary', 'eng,tur')).toBe('');
  expect(await dil('Nanhe Huzur', 'B. A. Ehsan', 0, 'Nanhe Huzur', 'urd')).toBe('');
  // Türkiye'de basılmış ve adı Türkçe
  expect(await dil('Kar Küresi', 'Beyza Alkoç', 384, 'Kar Küresi', '', '9786057611635')).toBe('Türkçe');
  expect(await dil('After', 'Anna Todd', 336, 'After', '', '9786052993941')).toBe('');
  // Türkçe adı aslıyla aynı olan kitabın baskı dili bu kaynaktan bilinmez
  expect((await bul('1984', { ek: ['bin'] })).l[0].dil).toBe('');
  expect([A.dilAdi('xx'), A.dilAdi('')]).toEqual(['', '']);
});
test('kaynaklardan biri kapalıysa öbürü yeter, ikisi de kapalıysa hata olur', async () => {
  const o = ol(['Snow', 'Orhan Pamuk', 496, 'Kar', 'tur']);
  expect(adlar((await bul('kar', { ol: o, ek: ['ask'], hata: 'ek' })).l)).toEqual(['Kar, Orhan Pamuk']);
  expect(adlar((await bul('aşk', { ol: o, ek: ['ask'], hata: 'ol' })).l)).toEqual(['Aşk, Elif Şafak']);
  await expect(bul('kar', { hata: 'hepsi' })).rejects.toThrow('503');
  // Bulunamadı demek için bütün kaynaklar cevap vermiş olmalı
  await expect(bul('kar', { hata: 'ol' })).rejects.toThrow('503');
  expect((await bul('olmayan kitap', {})).l).toEqual([]);
});
test('yavaş kaynak öbürünü bekletmez, geç gelen sona eklenir', async () => {
  expect((await bul('aşk', { ek: ['ask'] })).cizilen).toHaveLength(1);
  const { cizilen } = await bul('aşk', { ol: ol(['Ugly Love', 'Colleen Hoover', 352, 'Çirkin Aşk', 'tur']), ek: ['ask'], gec: 60 }, 10);
  expect(cizilen.map(adlar)).toEqual([['Çirkin Aşk, Colleen Hoover'], ['Çirkin Aşk, Colleen Hoover', 'Aşk, Elif Şafak']]);
});
test('ISBN yalnızca Open Library’ye sorulur, yarım kelime bir kez daha denenir', async () => {
  const { l, sorulan } = await bul('978-605-111-107-0', { ol: ol(['Ask [Perfect Paperback]', 'Elif Şafak', 420, 'Aşk', 'tur']) });
  expect(l).toEqual([{ ad: 'Aşk', yazar: 'Elif Şafak', sayfa: 420, dil: 'tr' }]);
  expect(sorulan.map((x) => [new URL(x).host, new URL(x).searchParams.get('isbn')])).toEqual([['openlibrary.org', '9786051111070']]);
  expect((await bul('tutunamay', {})).sorulan.map((x) => new URL(x).searchParams.get('q')).filter(Boolean)).toEqual(['tutunamay', 'tutunamay language:tur', 'tutunamay*']);
  expect([A.isbn('978-975-363-802-9'), A.isbn('kürk'), A.isbn('080442957x')]).toEqual(['9789753638029', null, '080442957X']);
  expect(A.sade('Sapiens: "Hayvanlardan" Tanrılara? OR')).toBe('Sapiens Hayvanlardan Tanrılara or');
});
test('yazar adı başka alfabeyleyse Latin harflisi yazılır', () => {
  const rus = { title: 'Suç ve Ceza', author_name: ['Фёдор Михайлович Достоевский'], author_alternative_name: ['Ф. Достоевский', 'Dostoevsky, Fyodor', 'Fiodor . . . [et al. ] Dostoevskiï', 'Fyodor Mikhailovich Dostoyevsky', 'Fiodor Dostoievski'] };
  expect(A.olAdaylari({ docs: [rus] }, 'suç ve ceza')[0].yazar).toBe('Fyodor Mikhailovich Dostoyevsky');
  expect(A.olAdaylari({ docs: [{ ...rus, author_alternative_name: undefined }] }, 'suç')[0].yazar).toBe(rus.author_name[0]);
  expect(A.olAdaylari(null, 'x')).toEqual([]);
});
test('aynı adlı kitaplarda iki kaynakta da olan öne geçer, adında geçmeyen tutulmaz', async () => {
  const huzur = await bul('huzur', { ol: ol(['Shantaram', 'Gregory David Roberts', 944, 'Shantaram'], ['Huzur', 'Ahmet Hamdi Tanpınar', 356, 'Huzur.', 'tur']), ek: ['tarhan', 'tanpinar'] });
  expect(adlar(huzur.l)).toEqual(['Huzur, Ahmet Hamdi Tanpınar', 'Huzur, Abdülhak Hamid Tarhan']);
  // Türkçe baskısı olan kitap, öbür kaynak İngilizce aslını verse de Türkçedir
  const l = A.liste([{ ad: '1984', yazar: 'George Orwell', sayfa: 314, dil: 'tr', no: 'a', ol: 1, ek: '' }, { ad: '1984', yazar: 'George Orwell', sayfa: 0, dil: 'en', no: 'a', inv: 1, ek: '', ekten: true }], '1984');
  expect(l).toEqual([{ ad: '1984', yazar: 'George Orwell', sayfa: 314, dil: 'tr' }]);
});
