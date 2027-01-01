import { kapiKarari, kaydiBekle } from '../../../ortak/kapi';

test('yan uygulamanın kapısı: giriş sormaz, hesaptaki kaydı bekler', () => {
  const bos = { veri: false, hesapli: false, hesap: null, donuyor: false };
  expect(kapiKarari({ ...bos, veri: true })).toBe('gir');
  expect(kapiKarari({ ...bos, veri: true, hesapli: true })).toBe('bekle');
  expect(kapiKarari({ ...bos, hesap: { uid: 'a' } })).toBe('bekle');
  expect(kapiKarari({ ...bos, donuyor: true })).toBe('bekle');
  expect(kapiKarari(bos)).toBe('disari');
});
test('hesaptaki kayıt gelmeden uygulama açılmaz', async () => {
  const is = { belli: () => true, hesap: () => ({ uid: 'a' }), esitle: async () => true, sure: 30 };
  expect(await kaydiBekle(is)).toBe('gir');
  expect(await kaydiBekle({ ...is, hesap: () => null })).toBe('kapali');
  expect(await kaydiBekle({ ...is, esitle: async () => false })).toBe('yok');
  expect(await kaydiBekle({ ...is, belli: () => false })).toBe('yok');
});
