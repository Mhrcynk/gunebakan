import { Day, ISODate, toISO } from './calendar';
import type { Chain } from './chains';
import type { SisterId } from './sisters';
import { type Leave, readLeave } from './workdays';

/** Kayıt dosyası: zincirler ve yan uygulamaların bu cihazdaki kaydı. Hesap kimliği, arkadaşlar ve resim girmez */
export type Backup = { uygulama: 'gunebakan'; surum: 1; tarih: ISODate; zincirler: Chain[]; /** İzin günleri. Eski dosyada yoktur */ izin?: Leave; /** Haftan'da yazılan cümleler */ cumleler?: Record<ISODate, string>; yan: Partial<Record<SisterId, unknown>> };
export const SISTER_KEYS: Record<SisterId, string> = { gecer: 'gecer/v1', ingilizce: 'ingilizce/v1', kitap: 'kitap/v1', spor: 'spor/v1' };

/** owner: açık hesabın kimliği, girişsizde null. Bu cihazda daha önce kullanılan başka hesabın yan uygulama kaydı dosyaya girmez */
export const makeBackup = (chains: Chain[], sisters: Partial<Record<SisterId, string | null>>, today: Day, leave: Leave = {}, lines: Record<ISODate, string> = {}, owner: string | null = null): Backup => {
  const yan: Backup['yan'] = {};
  for (const id of Object.keys(SISTER_KEYS) as SisterId[]) {
    try {
      const { uid, ...rest } = JSON.parse(sisters[id] ?? 'null') ?? {};
      if (uid && uid !== owner) continue;
      if (Object.keys(rest).length) yan[id] = rest;
    } catch {
      // Okunamayan kayıt dosyaya girmez, ötekiler yine yazılır
    }
  }
  return { uygulama: 'gunebakan', surum: 1, tarih: toISO(today), zincirler: chains.map(({ ortak: _tie, izin: _leave, ...c }) => c), ...(Object.keys(leave).length ? { izin: leave } : null), ...(Object.keys(lines).length ? { cumleler: lines } : null), yan };
};
export const backupName = (today: Day) => `gunebakan-${toISO(today)}.json`;

/** Dosya bizim değilse ya da bozuksa null */
export const readBackup = (text: string): Backup | null => {
  try {
    const b = JSON.parse(text) as Partial<Backup> | null;
    if (b?.uygulama !== 'gunebakan' || !Array.isArray(b.zincirler)) return null;
    return { uygulama: 'gunebakan', surum: 1, tarih: b.tarih ?? '', zincirler: b.zincirler, ...(b.izin ? { izin: readLeave(b.izin) } : null), ...(b.cumleler && typeof b.cumleler === 'object' ? { cumleler: b.cumleler } : null), yan: b.yan && typeof b.yan === 'object' ? b.yan : {} };
  } catch {
    return null;
  }
};

/** Aynı günün dalgası iki kayıtta farklıysa büyük olan doğrudur */
const mostWaves = (a: Chain['waves'] = {}, b: Chain['waves'] = {}) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((g) => [g, Math.max(a[g] ?? 0, b[g] ?? 0)]));
/** Dosyadaki eksik olanı tamamlar, şimdiki hiçbir kaydı değiştirmez ve silmez */
export const mergeChains = (mine: Chain[], file: Chain[]): Chain[] => {
  const known = new Map(mine.map((c) => [c.id, c]));
  const fill = (c: Chain, f: Chain): Chain => ({ ...c, days: { ...f.days, ...c.days }, notes: { ...f.notes, ...c.notes }, lines: { ...f.lines, ...c.lines }, titles: { ...f.titles, ...c.titles }, next: Object.keys(c.next ?? {}).length ? c.next : (f.next ?? {}), ...(c.yapilan || f.yapilan ? { yapilan: { ...f.yapilan, ...c.yapilan } } : null), ...(!c.uc && f.uc && !c.ortak?.kod && !c.yapilan?.[f.uc.id] ? { uc: f.uc } : null), ...(c.past || f.past ? { past: { ...f.past, ...c.past } } : null), ...(c.donus || f.donus ? { donus: { ...f.donus, ...c.donus } } : null), ...(c.waves || f.waves ? { waves: mostWaves(c.waves, f.waves) } : null), start: f.start < c.start ? f.start : c.start });
  return [...mine.map((c) => { const f = file.find((x) => x.id === c.id); return f ? fill(c, f) : c; }), ...file.filter((f) => !known.has(f.id)).map(({ ortak: _tie, ...f }) => f)];
};
/** Geri yüklenince ne değişti */
export const gained = (before: Chain[], after: Chain[]) => {
  const days = (l: Chain[]) => l.reduce((n, c) => n + Object.keys(c.days).length, 0);
  return { chains: after.length - before.length, days: days(after) - days(before) };
};
