/** Haftan, oturan zincir ve Bugün'deki sıra (2 Ocak 2027) */
import { emptyState, reduce, restore } from '@/state/model';
import { makeBackup, readBackup } from '../backup';
import { DAY, toDay, toISO, WEEK } from '../calendar';
import { BLANK, type Chain, dayOrder, dayParts, mustParts, nextNudge, type Seen, settleFor, unsettles, weekChains, weekDue, weekLine } from '../chains';
import { fromTree, toTree } from '../cloudDoc';
import { monthPage } from '../month';
import { ownWord } from '../ownWord';
import { planReminders } from '../reminders';
import { ringCard } from '../ringCard';
import { freeSisters, sisterFor } from '../sisters';
import { sozListesi } from '../../../ortak/soz';

const MON = toDay('2027-04-05');
const SUN = MON + 6 * DAY;
const SEEN: Seen = { year: 2027, sunday: null, comeback: {} };
/** Pazartesiden geriye haftalar: her birinde kaç gün yapıldı, sonuncusu geçen hafta */
const back = (...n: number[]) => Object.fromEntries(n.flatMap((k, i) => Array.from({ length: k }, (_, d) => [toISO(MON - (n.length - i) * WEEK + d * DAY), 1 as const])));
const chain = (o: Partial<Chain> = {}): Chain => ({ ...BLANK, id: 'k', name: 'Kitap', goal: 4, start: '2027-01-04', ...o });
const at = (day: number, h: number) => { const d = new Date(day); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h); };
const full = (n: number, k = 4) => Array(n).fill(k) as number[];

describe('haftan ne zaman çıkar', () => {
  const c = chain({ days: back(4) });
  test('pazar 17.00 ile salı arasında, görülmediyse', () => {
    expect([weekDue([c], SEEN, at(SUN, 16), SUN), weekDue([c], SEEN, at(SUN, 17), SUN), weekDue([c], SEEN, at(SUN + DAY, 9), SUN + DAY), weekDue([c], SEEN, at(SUN + 2 * DAY, 23), SUN + 2 * DAY), weekDue([c], SEEN, at(SUN + 3 * DAY, 9), SUN + 3 * DAY)]).toEqual([null, MON, MON, MON, null]);
    expect(weekDue([c], { ...SEEN, sunday: toISO(MON) }, at(SUN + DAY, 9), SUN + DAY)).toBeNull();
    // Geçen haftayı pazartesi kapatan bu pazar yine görür
    expect(weekDue([c], { ...SEEN, sunday: toISO(MON - WEEK) }, at(SUN, 18), SUN)).toBe(MON);
  });
  test('o hafta zincir yoksa çıkmaz', () => {
    expect(weekDue([chain({ start: toISO(SUN + DAY) })], SEEN, at(SUN + DAY, 9), SUN + DAY)).toBeNull();
    expect(weekDue([chain({ archived: true })], SEEN, at(SUN, 18), SUN)).toBeNull();
    expect(weekChains([c, chain({ id: 'x', start: toISO(SUN + DAY) })], MON).map((x) => x.id)).toEqual(['k']);
  });
});

describe('oturan zincir', () => {
  test('son 13 haftanın 12 tanesinde kapanınca sorulur', () => {
    expect(settleFor(chain({ days: back(...full(13)) }), SEEN, MON)).toEqual({ closed: 13, of: 13 });
    expect(settleFor(chain({ days: back(...full(5), 2, ...full(7)) }), SEEN, MON)).toEqual({ closed: 12, of: 13 });
    expect(settleFor(chain({ days: back(...full(5), 2, 0, ...full(6)) }), SEEN, MON)).toBeNull();
    expect(settleFor(chain({ start: '2027-01-11', days: back(...full(12)) }), SEEN, MON)).toBeNull();
  });
  test('bırakma zincirinde, arkadaşla yürüyende ve yeni yanıtlanmışta sorulmaz', () => {
    const days = back(...full(13));
    expect(settleFor(chain({ days, quit: true }), SEEN, MON)).toBeNull();
    expect(settleFor(chain({ days, ortak: { kod: 'x' } as Chain['ortak'] }), SEEN, MON)).toBeNull();
    expect(settleFor(chain({ days }), { ...SEEN, oturdu: { k: toISO(MON - WEEK) } }, MON)).toBeNull();
    expect(settleFor(chain({ days }), { ...SEEN, oturdu: { k: toISO(MON - 12 * WEEK) } }, MON)).not.toBeNull();
  });
  test('kabul edilince her gün sorulmaz, hatırlatılmaz, güneşi bekletmez', () => {
    const s = reduce({ ...emptyState(MON), chains: [chain({ days: back(...full(13)) })] }, { type: 'settle', id: 'k', on: true, today: MON });
    const c = s.chains[0];
    expect(c.oturdu).toBe('2027-04-05');
    expect([mustParts([c], MON).all, dayParts([c], MON).all]).toEqual([[], []]);
    expect(weekLine(c, MON, MON)).toBe('Pazar günü sorulur');
    expect(planReminders([c], at(MON, 8), MON).filter((r) => r.slot === 'daily')).toEqual([]);
    expect(nextNudge([c], { ...s.seen, sunday: '2027-03-29' }, at(MON, 9), MON)).toBeNull();
    // Hesaptan ve cihazdan aynı döner
    expect(fromTree(toTree(s), s, MON).chains[0].oturdu).toBe('2027-04-05');
    expect(restore(JSON.stringify(s), MON).chains[0].oturdu).toBe('2027-04-05');
    const open = reduce(s, { type: 'settle', id: 'k', on: false, today: MON });
    expect(open.chains[0].oturdu).toBeUndefined();
  });
  test('iki hafta yarım kalınca yeniden her gün sorulması önerilir', () => {
    const c = chain({ oturdu: '2027-03-15', days: back(4, 4, 1) });
    expect(unsettles({ ...c, days: { ...c.days, [toISO(MON)]: 1 } }, MON)).toBe(true);
    expect(unsettles(c, MON - WEEK)).toBe(false);
    expect(unsettles({ ...c, oturdu: undefined }, MON)).toBe(false);
  });
});

test('Bugün’de şart olan üstte, yapılan altta durur, aralarında kişinin sırası kalır', () => {
  const d = toDay('2027-04-08');
  const on = (...x: number[]) => Object.fromEntries(x.map((i) => [toISO(MON + i * DAY), 1 as const]));
  const l = [chain({ id: 'bitti', days: on(0, 3) }), chain({ id: 'rahat', goal: 3, days: on(0) }), chain({ id: 'kapandi', goal: 2, days: on(0, 1) }), chain({ id: 'sart', goal: 7, days: on(0, 1, 2) }), chain({ id: 'rahat2', goal: 3, days: on(1) })];
  expect(dayOrder(l, d).map((c) => c.id)).toEqual(['sart', 'rahat', 'rahat2', 'kapandi', 'bitti']);
  expect(weekLine(l[3], MON, d)).toBe('Bugün şart, 3 gün oldu');
});

test('haftanın cümlesi yedekte, ay sayfasında, zor anda ve eski sözlerde bulunur', () => {
  const c = chain({ days: back(4, 4) });
  const cumleler = { '2027-03-22': 'Yağmurda bile gittim' };
  expect(readBackup(JSON.stringify(makeBackup([c], {}, MON, {}, cumleler)))?.cumleler).toEqual(cumleler);
  const s = { ...emptyState(MON), chains: [c] };
  expect(reduce(s, { type: 'restore', chains: [c], cumleler }).cumleler).toEqual(cumleler);
  expect(reduce({ ...s, cumleler: { '2027-03-22': 'Kendi' } }, { type: 'restore', chains: [c], cumleler }).cumleler).toEqual({ '2027-03-22': 'Kendi' });
  expect(reduce({ ...s, cumleler }, { type: 'weekLine', week: '2027-03-22', text: ' ' }).cumleler).toEqual({});
  expect(monthPage([c], {}, '2027-03', cumleler).line).toBe('Yağmurda bile gittim');
  expect(ownWord(c, MON, cumleler)?.text).toBe('Yağmurda bile gittim');
  expect(JSON.stringify(sozListesi([c], {}, 'k', cumleler))).toContain('Yağmurda bile gittim');
  // Bozuk kayıt ekranı bozmaz
  expect(restore(JSON.stringify({ ...s, cumleler: { x: 'a', '2027-03-22': 3, '2027-03-29': 'Tamam' } }), MON).cumleler).toEqual({ '2027-03-29': 'Tamam' });
});

test('yazılan ada uyan yardımcı bulunur, bağlı olan başka zincire önerilmez', () => {
  expect(['10 sayfa kitap', 'İngilizce çalış', 'Spor Yapıyorum', 'Gym', 'Gitar', 'Erken kalk'].map((n) => sisterFor(n, false))).toEqual(['kitap', 'ingilizce', 'spor', 'spor', null, null]);
  expect([sisterFor('Sigara', true), sisterFor('Şeker', true), sisterFor('Sigara', false)]).toEqual(['gecer', null, null]);
  const notes = { kitap: { zincir: 'k' }, spor: { zincir: 'eski' } };
  const l = [chain(), chain({ id: 'eski', archived: true })];
  expect(freeSisters(notes, l, false).map((s) => s.id)).toEqual(['ingilizce', 'spor']);
  expect(freeSisters(notes, l, false, 'k').map((s) => s.id)).toEqual(['ingilizce', 'kitap', 'spor']);
  expect(freeSisters(notes, l, true).map((s) => s.id)).toEqual(['gecer']);
});

test('paylaşılan görselde yalnızca zincir, hafta ve toplam vardır, özel işaretler bozmaz', () => {
  const svg = ringCard({ name: 'A & B <kitap>', week: '5 – 11 Nisan', title: 'halka kapandı', sum: 'Şimdiye kadar 44 gün', days: 4, goal: 4, of: 7, rays: 3, total: 52, seed: 5 });
  expect(svg).toContain('A &amp; B &lt;kitap&gt;');
  expect(svg).not.toMatch(/undefined|NaN|var\(/);
  expect(svg.match(/<line /g)).toHaveLength(52);
});
