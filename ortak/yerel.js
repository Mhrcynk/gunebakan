/**
 * Giriş yapmadan zincire bağlanmak: yan uygulama ile Günebakan aynı cihazda, aynı adreste durur.
 * Günebakan'ın kaydını (zincir/v1) yalnızca Günebakan yazar. Yan uygulama onu okur, yazacağını aradaki kutuya (yan/v1) bırakır,
 * Günebakan açılınca ya da öne gelince alır (src/lib/sisterBox.web.ts).
 *
 * yan/v1: { <uygulama>: { zincir, haftalar, aylar, izler, z, istek, ac, bas, giden, satir } }
 *   zincir, haftalar, z   bağlı zincir, hafta hafta yapılan iş, bağın seçildiği an (hesapta yan.<uygulama>)
 *   en                    haftalar, aylar ve izler'in İngilizcesi, aynı anahtarlarla
 *   sozler                Kitap Oku'nun alıntıları, halka kapanınca arada bir geri gelir (soz.js)
 *   istek                 Uygulamalar'daki anahtar: { zincir, z }. Yan uygulama açılınca uygular
 *   ac, bas, giden, satir Günebakan'ın alacağı işler: yeni zincir, başlangıç günü, işaretler, yarına bir satır
 * Hesapla girilince aynı işi ortak/bulut.mjs yapar, işlevlerin adı aynıdır. Testi yerel.test.ts içinde.
 */
import * as bag from './bag.js';
import { isaretle } from './donus.js';

export const KUTU = 'yan/v1';
const ZINCIRLER = 'zincir/v1';
const json = (k) => {
  try {
    return JSON.parse(localStorage.getItem(k)) || {};
  } catch (e) {
    return {};
  }
};

/** Günebakan'ın daha almadığı işler zincire işlenmiş gibi görünür */
const islenmis = (zincirler, n) => {
  const l = n.ac && !zincirler.some((c) => c.id === n.ac.id) ? [...zincirler, n.ac] : zincirler;
  return l.map((c) => {
    const o = n.bas && n.bas.id === c.id ? { ...c, start: n.bas.start } : c;
    return n.giden && n.giden[c.id] ? isaretle(o, n.giden[c.id]) : o;
  });
};

/** Bu cihazda Günebakan girişsiz kullanılıyorsa zincirlerine açılan kapı, yoksa null */
export const yerel = (uygulama) => {
  const g = json(ZINCIRLER);
  if (!Array.isArray(g.chains) || !(g.entered || g.chains.length) || json(`${ZINCIRLER}/bulut`).uid) return null;
  const not = () => json(KUTU)[uygulama] || {};
  const yaz = async (v) => {
    const k = json(KUTU);
    localStorage.setItem(KUTU, JSON.stringify({ ...k, [uygulama]: { ...k[uygulama], ...v } }));
  };
  return {
    ...bag,
    oku: async () => {
      const n = not();
      const kayit = json(ZINCIRLER);
      const zincirler = bag.izinle((kayit.chains || []).filter((c) => c && c.id && c.name && c.start), kayit.izin);
      return { profil: null, kayit: null, zincirler: islenmis(zincirler, n), ozet: { zincir: n.zincir || '', haftalar: n.haftalar || {}, ...(n.aylar ? { aylar: n.aylar } : null), ...(n.izler ? { izler: n.izler } : null), ...(n.en ? { en: n.en } : null), ...(n.sozler ? { sozler: n.sozler } : null), z: n.z || 0, ...(n.istek ? { istek: n.istek } : null) }, yan: json(KUTU), cumleler: kayit.cumleler || {} };
    },
    /** Yan uygulamanın kendi kaydı zaten bu cihazdadır */
    yaz: async () => {},
    isaretle: (_uid, zincir, gunler) => {
      const giden = not().giden || {};
      return yaz({ giden: { ...giden, [zincir]: { ...giden[zincir], ...gunler } } });
    },
    zincirAc: (_uid, zincir) => yaz({ ac: zincir }),
    satirYaz: (_uid, zincir, gun, metin) => yaz({ satir: { id: zincir, gun, metin } }),
    baslat: (_uid, zincir, bas) => yaz({ bas: { id: zincir, start: bas } }),
    ozetYaz: (_uid, ozet) => yaz(ozet),
  };
};

/**
 * Hangi zincire işleneceğini kişi seçer, kendiliğinden bağlanmaz ve açılmaz (31 Aralık 2026).
 * istek: Uygulamalar'daki anahtardan gelen seçim. z: buradaki seçimin anı. secildi: burada bir seçim yapıldı mı.
 * Değişecek bir şey yoksa null, varsa { zincir: zincir | null, z }.
 */
export const bagKarari = ({ uygulama, zincirler, ozet, z = 0, secildi }) => {
  const istek = ozet && ozet.istek;
  if (istek && istek.z > z) {
    const c = zincirler.find((x) => x.id === istek.zincir);
    // Seçilen zincir daha gelmediyse beklenir
    return c || !istek.zincir ? { zincir: c || null, z: istek.z } : null;
  }
  // Bu uygulamanın kendi açtığı zincir duruyorsa bağ kopmuştur, yeniden kurulur
  const kendi = !secildi && zincirler.find((c) => c.id === bag.zincirKimligi(uygulama) && !c.archived);
  return kendi ? { zincir: kendi, z: Date.now() } : null;
};
/** Yeni açılacak zincirin kimliği. Aynı uygulamanın eski zinciri duruyorsa onun üstüne yazılmaz */
export const yeniKimlik = (uygulama, zincirler) => {
  const id = bag.zincirKimligi(uygulama);
  return zincirler.some((c) => c.id === id) ? `${id}-${Date.now().toString(36)}` : id;
};
/** Yan uygulamanın açtığı zincir mi: işaretlenene kadar başlangıcı ilk güne göre oynar */
export const kendiZinciri = (uygulama, zincir) => zincir.id.startsWith(bag.zincirKimligi(uygulama)) && !Object.keys(zincir.days || {}).length;
/** Hesaptaki özet güncel mi. Anahtarın isteği özete katılmaz */
export const ozetGuncel = (ozet, uzak, ayni) => {
  if (!uzak) return false;
  const { istek: _istek, ...eski } = uzak;
  return ayni(ozet, eski);
};
