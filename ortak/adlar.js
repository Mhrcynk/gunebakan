import { iki } from './dil.js';

/** Beş uygulamanın adı, tek yerde. Yan uygulamanın adı ne işe yaradığını söyler, dile göre değişir (1 Ocak 2027, kullanıcı kararı) */
export const ADLAR = {
  gunebakan: 'Günebakan',
  get gecer() { return iki('Sigarayı Bırak', 'Quit Smoking'); },
  get ingilizce() { return iki('İngilizce Öğren', 'Learn English'); },
  get kitap() { return iki('Kitap Oku', 'Read Books'); },
  get spor() { return iki('Spor Yap', 'Work Out'); },
};
