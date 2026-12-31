/** Son düzlük: uca dört ya da daha az halka kalınca yılın sekizi yerine son halkalar. */
import { type AimState } from '../aim';
import { toDay, WEEK } from '../calendar';
import { BEHIND, STRETCH, stretchOf, wayBetween } from '../lastStretch';

const BU = toDay('2027-07-12');
const uc = (left: number, kind: AimState['kind'] = 'going'): AimState => ({ aim: { id: 'u', ad: 'Kitapçıda bir gün', n: 10, bas: '2027-05-31' }, done: 10 - left, left, day: null, kind });

describe('son düzlük', () => {
  test('dört halkadan çok kaldıysa, ucu yoksa ya da kazanıldıysa sekiz durur', () => {
    expect(stretchOf(uc(5), BU + 4 * WEEK, BU)).toBeNull();
    expect(stretchOf(null, null, BU)).toBeNull();
    expect(stretchOf(uc(0, 'ready'), BU, BU)).toBeNull();
    // Araya giren izin yolu uzattıysa çizime sığmaz
    expect(stretchOf(uc(3), BU + 6 * WEEK, BU)).toBeNull();
  });
  test('üç eski hafta, bu hafta ve kalanlar sırayla durur, sonuncusu ucun haftasıdır', () => {
    for (let n = 0; n <= 4; n++) {
      const yol = stretchOf(uc(Math.max(1, n)), BU + n * WEEK, BU)!;
      expect(yol.map((s) => s.week)).toEqual(Array.from({ length: BEHIND + 1 + n }, (_, i) => BU + (i - BEHIND) * WEEK));
    }
  });
  test('halkalar kutudan taşmaz ve birbirine değmez, en büyüğü uçtur', () => {
    for (let n = 0; n <= 4; n++) {
      const yol = stretchOf(uc(Math.max(1, n)), BU + n * WEEK, BU)!;
      const son = yol[yol.length - 1];
      yol.forEach((s, i) => {
        const r = s === son ? s.r + 21 : s.r;
        expect(s.x - r).toBeGreaterThanOrEqual(0);
        expect(s.x + r).toBeLessThanOrEqual(STRETCH.width);
        expect(s.y - r).toBeGreaterThanOrEqual(0);
        expect(s.y + r).toBeLessThanOrEqual(STRETCH.height);
        if (s !== son) expect(s.r).toBeLessThan(son.r);
        for (const o of yol.slice(i + 1)) expect(Math.hypot(o.x - s.x, o.y - s.y)).toBeGreaterThan(s.r + o.r + (o === son ? 21 : 6));
      });
      expect(wayBetween(yol, 28)).not.toMatch(/NaN/);
      expect(wayBetween(yol, 28).match(/M/g)).toHaveLength(yol.length - 1);
    }
  });
});
