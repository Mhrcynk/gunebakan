import { bekleyenYedek, kayip } from '../../ortak/kayit';
import { Backup, SISTER_KEYS } from './backup';
import type { SisterId } from './sisters';

export const canBackup = true;
/** Giriş yapmayanın kaydı nasıl gidebilir */
export const loss = (): string => kayip();
const IDS = Object.keys(SISTER_KEYS) as SisterId[];
export const readSisters = (): Partial<Record<SisterId, string | null>> => {
  try {
    return Object.fromEntries(IDS.map((id) => [id, localStorage.getItem(SISTER_KEYS[id])]));
  } catch {
    return {};
  }
};
/** Telefonda paylaşma penceresi açılır ki kişi yerini seçsin; ana ekrandan açılan iPhone sayfası dosya indiremez */
export const saveFile = async (name: string, text: string): Promise<boolean> => {
  const file = new File([text], name, { type: 'application/json' });
  if (/iPhone|iPad|Android/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (e) {
      if ((e as { name?: string }).name === 'AbortError') return false;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
  return true;
};
/** Seçilen dosyanın metni, vazgeçilirse null */
export const pickFile = (): Promise<string | null> =>
  new Promise((done) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.style.display = 'none';
    input.addEventListener('change', () => {
      const f = input.files?.[0];
      input.remove();
      if (!f || f.size > 20_000_000) return done(f ? '' : null);
      f.text().then(done, () => done(''));
    });
    input.addEventListener('cancel', () => (input.remove(), done(null)));
    document.body.append(input);
    input.click();
  });
/** Yan uygulama kendi kaydını kendisi birleştirir: buraya bırakılanı ilk açılışında alır (ortak/kayit.js). Alınmamış eski dosya durur, yenisi yanına eklenir. kime: açık hesap. Kaç uygulamaya bırakıldığını döndürür */
export const leaveSisters = (yan: Backup['yan'], kime: string | null): number => {
  let n = 0;
  for (const id of IDS) {
    if (!yan[id]) continue;
    try {
      const yer = `${SISTER_KEYS[id]}/yedek`;
      localStorage.setItem(yer, JSON.stringify([...bekleyenYedek(localStorage.getItem(yer)), { kime, kayit: yan[id] }]));
      n++;
    } catch {
      // Yer yoksa öteki kayıtlar yine yüklenir
    }
  }
  return n;
};
/** Tarayıcıdan kaydı kendiliğinden silmemesi istenir. Firefox bunu kişiye sorar, orada istenmez */
export const keepStorage = (): void => {
  if (/Firefox/.test(navigator.userAgent)) return;
  navigator.storage?.persist?.().catch(() => {});
};
