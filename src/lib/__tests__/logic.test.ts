import { monthRows, rowOf } from '../months';
import { chainYear, dateOf, formatWeek, mondayOf, toDay, toISO, weeksOfYear, DAY } from '../calendar';
import { Chain, countIn, durationName, endOf, goalOf, isComeback, isFinished, isLive, nextMoment, ringsOf, startFor, startLimits, statusText, totalOf, totalText } from '../chains';
import { layoutFor, monthLabels } from '../layout';
import { parseMeasure, shortName } from '../measure';
import { ringArt } from '../pencil';
import { planReminders } from '../reminders';

const chain = (over: Partial<Chain> = {}): Chain => ({
  id: 'a', name: '10 sayfa kitap', tiny: '1 sayfa', cue: 'Kahveden sonra', time: '08:40', why: '', titles: {}, goal: 4,
  start: '2027-01-04', weeks: null, days: {}, notes: {}, archived: false, ...over,
});
const mark = (...isos: string[]) => Object.fromEntries(isos.map((d) => [d, 1 as const]));
const at = (iso: string, h = 7) => { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d, h); };
const NONE = { year: 2027, sunday: null, comeback: {} };

describe('takvim', () => {
  // Zinciri Kırma 2027 PDF'indeki sayılar, ilk halkadan sonuncuya
  const PDF = '4 11 18 25 1 8 15 22 1 8 15 22 29 5 12 19 26 3 10 17 24 31 7 14 21 28 5 12 19 26 2 9 16 23 30 6 13 20 27 4 11 18 25 1 8 15 22 29 6 13 20 27';
  test('2027 halkaları PDF ile aynı', () => expect(weeksOfYear(2027).map(dateOf).join(' ')).toBe(PDF));
  test('yıl sınırı haftayı bölmez', () => {
    expect(chainYear(toDay('2027-01-03'))).toBe(2026);
    expect(chainYear(toDay('2027-01-04'))).toBe(2027);
    expect(chainYear(toDay('2028-01-02'))).toBe(2027);
    expect(chainYear(toDay('2028-01-03'))).toBe(2028);
  });
  test('yirmi yıl boyunca halkalar kesintisiz', () => {
    const all = Array.from({ length: 20 }, (_, i) => weeksOfYear(2026 + i)).flat();
    all.forEach((w, i) => i && expect(w - all[i - 1]).toBe(7 * DAY));
    expect(weeksOfYear(2028)).toHaveLength(52);
    expect(weeksOfYear(2029)).toHaveLength(53);
  });
  test('hafta yazısı', () => expect(formatWeek(toDay('2027-03-29'))).toBe('29 Mart – 4 Nisan'));
});

describe('zincir', () => {
  test('süreli zincir pazartesi başlar, yıllık hemen', () => {
    const thu = toDay('2027-03-18');
    expect(toISO(startFor(thu, 4))).toBe('2027-03-22');
    expect(toISO(startFor(thu, null))).toBe('2027-03-18');
    expect(toISO(startFor(toDay('2027-03-19'), null))).toBe('2027-03-22');
    expect(toISO(startFor(toDay('2027-03-22'), 1))).toBe('2027-03-22');
  });
  test('bir aylık zincir 4 halka, sonra biter', () => {
    const c = chain({ start: '2027-03-01', weeks: 4 });
    expect(ringsOf(c, 2027).map(dateOf)).toEqual([1, 8, 15, 22]);
    expect(toISO(endOf(c) - DAY)).toBe('2027-03-28');
    expect(isLive(c, toDay('2027-03-28'))).toBe(true);
    expect(isFinished(c, toDay('2027-03-29'))).toBe(true);
    expect([1, 4, 6, null].map(durationName)).toEqual(['1 hafta', '1 ay', '6 hafta', 'Bütün yıl']);
  });
  test('yarıda başlayan ilk halkanın hedefi kalan günü aşmaz', () => {
    const c = chain({ start: '2027-03-18', goal: 7 });
    expect(goalOf(c, toDay('2027-03-15'))).toBe(4);
    expect(goalOf(c, toDay('2027-03-22'))).toBe(7);
  });
  test('durum yazısı ve sayım', () => {
    const c = chain({ days: mark('2027-03-15', '2027-03-17') });
    const w = toDay('2027-03-15');
    expect(countIn(c, w)).toBe(2);
    expect(statusText(c, w, toDay('2027-03-18'))).toBe('2 gün oldu, 2 gün daha');
    expect(statusText(c, w, toDay('2027-03-25'))).toBe('2 günde yarım kaldı');
  });
  test('toplam, küçük hâli ayrı sayar', () => {
    const c = chain({ days: { '2027-03-15': 1, '2027-03-16': 2 } });
    expect(totalText(totalOf(c, 2027))).toBe('11 sayfa');
    const walk = chain({ name: 'Yarım saat yürüyüş', tiny: '5 dakika', days: { '2027-03-15': 1, '2027-03-16': 1, '2027-03-17': 2 } });
    expect(totalText(totalOf(walk, 2027))).toBe('1,1 saat');
    expect(totalText(totalOf(chain({ name: 'Sigarasız gün', days: mark('2027-03-15') }), 2027))).toBe('1 gün');
  });
  test('ölçü ve kısa ad', () => {
    expect(parseMeasure('Her sabah 2,5 km koşu')).toEqual({ amount: 2.5, unit: 'km' });
    expect(parseMeasure('Gitar')).toBeNull();
    expect(shortName('20 dakika ispanyolca')).toBe('İspanyolca');
    expect(shortName('Sigarasız gün')).toBe('Sigarasız');
  });
});

describe('özel anlar', () => {
  const today = toDay('2027-03-18');
  test('beş günden uzun ara geri dönüştür', () => {
    expect(isComeback(chain({ days: mark('2027-03-12') }), today)).toBe(true);
    expect(isComeback(chain({ days: mark('2027-03-13') }), today)).toBe(false);
    expect(isComeback(chain(), today)).toBe(false);
  });
  test('ara verince bir kez gösterilir', () => {
    const c = chain({ days: mark('2027-03-10') });
    expect(nextMoment([c], NONE, at('2027-03-18'), today)).toEqual({ kind: 'comeback', id: 'a' });
    expect(nextMoment([c], { ...NONE, comeback: { a: '2027-03-18' } }, at('2027-03-18'), today)).toBeNull();
  });
  test('dönüş ekranı günde birden çok çıkmaz, bir hafta sonra yeniden sorar', () => {
    const a = chain({ days: mark('2027-03-10') });
    const b = chain({ id: 'b', days: mark('2027-03-10') });
    expect(nextMoment([a, b], { ...NONE, comeback: { a: '2027-03-18' } }, at('2027-03-18'), today)).toBeNull();
    expect(nextMoment([a, b], { ...NONE, comeback: { a: '2027-03-18' } }, at('2027-03-19'), toDay('2027-03-19'))).toEqual({ kind: 'comeback', id: 'b' });
    expect(nextMoment([a], { ...NONE, comeback: { a: '2027-03-18' } }, at('2027-03-20'), toDay('2027-03-20'))).toBeNull();
    expect(nextMoment([a], { ...NONE, comeback: { a: '2027-03-18' } }, at('2027-03-25'), toDay('2027-03-25'))).toEqual({ kind: 'comeback', id: 'a' });
  });
  test('bugün kapanabilecek halka pazar akşamı sorulmaz', () => {
    const c = chain({ days: mark('2027-03-18', '2027-03-19', '2027-03-20') });
    expect(nextMoment([c], NONE, at('2027-03-21', 18), toDay('2027-03-21'))).toBeNull();
  });
  test('yeni yıl yalnızca yeni halka başlayınca sorulur', () => {
    const c = chain({ days: mark('2028-01-01') });
    expect(nextMoment([c], NONE, at('2028-01-02', 9), toDay('2028-01-02'))).toBeNull();
    expect(nextMoment([c], NONE, at('2028-01-03'), toDay('2028-01-03'))).toEqual({ kind: 'newYear' });
  });
  test('yeni yılda başlayacak zincir için yeni yıl sorusu çıkmaz', () => {
    const c = chain({ start: '2028-01-03' });
    expect(nextMoment([c], NONE, at('2028-01-03'), toDay('2028-01-03'))).toBeNull();
  });
  test('en erken seçilen süreli zincir hâlâ sürüyor', () => {
    for (const weeks of [1, 4, 6]) {
      const c = chain({ weeks, start: toISO(startLimits(today, weeks).min) });
      expect(isLive(c, today)).toBe(true);
    }
  });
  test('pazar akşamı yarım kalan zinciri sorar, sabah sormaz', () => {
    const c = chain({ days: mark('2027-03-19', '2027-03-20') });
    const sun = toDay('2027-03-21');
    expect(nextMoment([c], NONE, at('2027-03-21', 18), sun)).toEqual({ kind: 'sunday', id: 'a' });
    expect(nextMoment([c], NONE, at('2027-03-21', 10), sun)).toBeNull();
    expect(nextMoment([c], { ...NONE, sunday: '2027-03-15' }, at('2027-03-21', 18), sun)).toBeNull();
  });
  test('süresi dolan zincir bitiş ekranını açar', () => {
    const c = chain({ start: '2027-03-01', weeks: 2, days: mark('2027-03-14') });
    expect(nextMoment([c], NONE, at('2027-03-18'), today)).toEqual({ kind: 'finish', id: 'a' });
  });
});

describe('hatırlatma', () => {
  const today = toDay('2027-03-18'); // perşembe
  test('günde en çok bir bildirim', () => {
    const cs = [chain({ days: mark('2027-03-17') }), chain({ id: 'b', time: '18:30', days: mark('2027-03-17') }), chain({ id: 'c', goal: 7, time: '07:30', days: mark('2027-03-17') })];
    const plan = planReminders(cs, at('2027-03-18', 6), today);
    expect(new Set(plan.map((r) => r.day)).size).toBe(plan.length);
  });
  test('riskteki halka öne geçer', () => {
    const safe = chain({ days: mark('2027-03-15', '2027-03-16', '2027-03-17') });
    const risky = chain({ id: 'b', time: '18:30', days: mark('2027-03-17') });
    const first = planReminders([safe, risky], at('2027-03-18', 6), today)[0];
    expect(first).toMatchObject({ chainId: 'b', kind: 'risk', title: 'Halkana 3 gün kaldı' });
  });
  test('kapanan halka ve işaretli gün için bildirim yok', () => {
    const c = chain({ days: mark('2027-03-15', '2027-03-16', '2027-03-17', '2027-03-18') });
    expect(planReminders([c], at('2027-03-18', 6), today)[0].day).toBe('2027-03-22');
  });
  test('saati geçen gün atlanır, süresi biten zincir hatırlatılmaz', () => {
    const c = chain({ start: '2027-03-15', weeks: 1, days: mark('2027-03-15') });
    const plan = planReminders([c], at('2027-03-18', 12), today);
    expect(plan[0].day).toBe('2027-03-19');
    expect(plan.every((r) => r.day <= '2027-03-21')).toBe(true);
  });
  test('uzun süre açılmazsa seyrekleşir', () => {
    const late = planReminders([chain({ days: mark('2027-03-17') })], at('2027-03-18', 6), today).filter((r) => toDay(r.day) > today + 7 * DAY);
    expect(late.map((r) => r.day)).toEqual(['2027-03-29']);
  });
});

describe('çizim', () => {
  test('halkalar üst üste binmez', () => {
    for (const n of [2, 4, 8, 12, 13, 20, 26, 40, 51, 52, 53])
      for (const wide of [false, true]) {
        const l = layoutFor(n, wide);
        expect(l.spots).toHaveLength(n);
        l.spots.forEach((a, i) => l.spots.slice(0, i).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(2 * l.radius + 4)));
      }
  });
  test('her ay bir kez yazılır', () => expect(monthLabels(layoutFor(52), weeksOfYear(2027), 0, 0).map((m) => m.label)).toHaveLength(12));
  test('çizim kararlı, dolunca taranır', () => {
    expect(ringArt(50, 50, 26, 3, 4, 0, 5).hatch).toHaveLength(0);
    expect(ringArt(50, 50, 26, 4, 4, 0, 5).hatch).toHaveLength(2);
    expect(ringArt(50, 50, 26, 4, 7, 0, 5).hatch).toHaveLength(0);
    expect(ringArt(50, 50, 26, 5, 4, 0, 5).ink).not.toContain('NaN');
  });
  test('bugünün haftası', () => expect(toISO(mondayOf(toDay('2027-03-21')))).toBe('2027-03-15'));
});

describe('aylar görünümü', () => {
  const weeks = weeksOfYear(2027);
  const rows = monthRows(weeks);
  it('52 haftayı eksiksiz ve sırasıyla on iki aya böler', () => {
    expect(rows.map((r) => r.label)[0]).toBe('Ocak');
    expect(rows).toHaveLength(12);
    expect(rows.flatMap((r) => r.weeks)).toEqual(weeks);
    expect(Math.max(...rows.map((r) => r.weeks.length))).toBeLessThanOrEqual(5);
  });
  it('yıl geçişinde aynı adlı ayları karıştırmaz', () => {
    const cross = Array.from({ length: 51 }, (_, i) => Date.UTC(2027, 2, 1) + i * 7 * 86_400_000);
    expect(monthRows(cross).flatMap((r) => r.weeks)).toEqual(cross);
    expect(rowOf(monthRows(cross), cross[50])).toBe(monthRows(cross).length - 1);
  });
});
