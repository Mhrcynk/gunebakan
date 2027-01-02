/** Halkanın renkleri (1 Ocak 2027): yapılan parça yanar, sıradaki kor durur. Başlığın yanındaki halka yalnızca bugün mutlaka yapılması gereken işlerdir */
import { halkaSvg, siradaki } from '../../../ortak/halka';
import { DAY, mondayOf, toDay, toISO } from '../calendar';
import { BLANK, Chain, daysIn, goalOf, mustParts, nextIn, restsIn, withReturn } from '../chains';

const days = (...d: string[]) => Object.fromEntries(d.map((x) => [x, 1 as const]));
const chain = (o: Partial<Chain>): Chain => ({ ...BLANK, id: 'a', name: 'a', start: '2027-01-04', ...o });
const IS = { '2000-01-03': 1 as const };
// Kullanıcının ekranı: dördü 4 Ocak'ta başlıyor, İngilizce salı başladı ve üç gün yapıldı
const kitap = chain({ id: 'k', goal: 4 });
const spor = chain({ id: 'y', goal: 3 });
const excel = chain({ id: 'e', goal: 5, is: IS });
const sigara = chain({ id: 's', goal: 7, quit: true });
const ing = (...d: string[]) => chain({ id: 'i', goal: 5, start: '2026-12-29', days: days('2026-12-29', '2026-12-30', '2026-12-31', ...d) });
const CUMA = toDay('2027-01-01');
const week = mondayOf(CUMA);
const must = (c: Chain[], day: number) => { const p = mustParts(c, day); return [p.all.map((x) => x.id).join(''), p.left.map((x) => x.id).join('')]; };

test('başlamamış iş günü zinciri dinlenen halka değil, beş boş parçadır', () => {
  expect(goalOf(excel, week)).toBe(5);
  expect([kitap, spor, sigara].map((c) => goalOf(c, week))).toEqual([4, 3, 7]);
  expect(goalOf({ ...excel, goal: 3 }, week)).toBe(3);
  expect(daysIn(excel, toDay('2027-01-04'))).toBe(5);
  // Başladıktan sonra bütün haftası izin olan halka yine dinlenir
  const izin = Object.fromEntries([0, 1, 2, 3, 4].map((i) => [toISO(toDay('2027-08-02') + i * DAY), 1 as const]));
  expect(restsIn({ ...excel, izin }, toDay('2027-08-02'))).toBe(true);
});

test('sıradaki parça kor durur: açık haftada hep var, başlamayan, kapanan, geçen ve günü kalmayan haftada yok', () => {
  expect(nextIn(ing(), week, CUMA)).toBe(true);
  expect(nextIn(ing('2027-01-01'), week, CUMA)).toBe(true);
  expect(nextIn(ing('2027-01-01', '2027-01-02'), week, CUMA + DAY)).toBe(false);
  for (const c of [kitap, spor, excel, sigara]) expect(nextIn(c, week, CUMA)).toBe(false);
  expect(nextIn(ing(), week, CUMA + 3 * DAY)).toBe(false);
  // Pazar yapıldı ama halka kapanmadı: bu hafta sırada gün yok
  expect(nextIn(ing('2027-01-03'), week, CUMA + 2 * DAY)).toBe(false);
  // İş günü zincirinde hafta sonu sırada gün yok
  expect(nextIn({ ...excel, days: days('2027-01-04') }, toDay('2027-01-04'), toDay('2027-01-09'))).toBe(false);
  expect(nextIn({ ...ing(), archived: true }, week, CUMA)).toBe(false);
});

test('başlığın yanındaki halka: boş günü olan iş sayılmaz, boş günü bitince sayılır', () => {
  const all = (i: Chain) => [kitap, spor, excel, sigara, i];
  expect(must(all(ing()), CUMA)).toEqual(['', '']);
  // Cuma boş geçti: cumartesi ve pazar artık gerek
  expect(must(all(ing()), CUMA + DAY)).toEqual(['i', 'i']);
  expect(must(all(ing('2027-01-02')), CUMA + DAY)).toEqual(['i', '']);
  // Cuma yapıldı: cumartesi boş geçebilir, pazar gerek
  expect(must(all(ing('2027-01-01')), CUMA)).toEqual(['', '']);
  expect(must(all(ing('2027-01-01')), CUMA + DAY)).toEqual(['', '']);
  expect(must(all(ing('2027-01-01')), CUMA + 2 * DAY)).toEqual(['i', 'i']);
});

test('pazartesi her gün istenen işler birer parçadır, yapılınca parça yerinde kalır', () => {
  const pzt = toDay('2027-01-04');
  const bu = (i: number) => [kitap, spor, excel, sigara].map((c, k) => (k >= 4 - i ? { ...c, days: days('2027-01-04') } : c));
  expect(must(bu(0), pzt)).toEqual(['es', 'es']);
  expect(must(bu(1), pzt)).toEqual(['es', 'e']);
  expect(must(bu(2), pzt)).toEqual(['es', '']);
});

test('izinli, tatil, hafta sonu, kapanmış ve artık kapanamayacak halka bugün istenmez', () => {
  expect(must([{ ...excel, days: days('2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08') }], toDay('2027-01-09'))).toEqual(['', '']);
  expect(must([{ ...excel, izin: { '2027-01-05': 1 }, days: days('2027-01-04') }], toDay('2027-01-05'))).toEqual(['', '']);
  // Pazartesi kaçtı: yedi günlük halka bu hafta kapanamaz
  expect(must([sigara], toDay('2027-01-05'))).toEqual(['', '']);
  expect(must([{ ...spor, days: days('2027-01-04', '2027-01-05', '2027-01-06') }], toDay('2027-01-10'))).toEqual(['', '']);
  // Dönüş halkası kalan günlerin hepsini ister
  const t = toDay('2027-02-12');
  expect(must([withReturn({ ...kitap, goal: 5, days: days('2027-01-05') }, t)], t)).toEqual(['k', 'k']);
});

test('yan uygulamada sıradaki parça aynı kuralla bulunur, yapılan hep yanar', () => {
  const gunler = [null, 1, 1, 1, 0, 0, 0];
  expect(siradaki({ gunler, hedef: 5, dolu: 3 }, 4)).toBe(3);
  expect(siradaki({ gunler: [1, 1, 1, 1, null, null, null], hedef: 4, dolu: 4 }, 3)).toBe(-1);
  expect(siradaki({ gunler: [0, 0, 0, 0, 0, 0, 1], hedef: 4, dolu: 1 }, 6)).toBe(-1);
  const renk = (parca: (number | null)[], o: object) => [...halkaSvg(parca, { sade: true, ...o }).matchAll(/stroke="var\(--g-(dolgu|kor|template)\)"/g)].map((m) => m[1][0]).join('');
  // Önce yapılmayanlar çizilir, üstlerine yananlar
  expect(renk([1, 1, 1, null, null], { sirada: 3 })).toBe('ktddd');
  expect(renk([1, 1, 1, 1, null], { sirada: 4, yeni: 3 })).toBe('kkdddd');
  expect(renk([1, 1, 1], {})).toBe('ddd');
  expect(halkaSvg([1, null], {})).toContain('class="isik"');
  expect(halkaSvg([null, null], {})).not.toContain('class="isik"');
});
