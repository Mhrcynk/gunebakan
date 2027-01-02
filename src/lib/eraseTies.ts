/**
 * Hesap silinirken arkadaşlarda kalan izler: bağlantılar, çağrılar, ortak zincirler. Biri bile silinemezse hesap silinmez,
 * çünkü hesap gidince bu kayıtlara bir daha kimse ulaşamaz. Yeniden denenince kaldığı yerden sürer.
 */
export type Ties = {
  /** Arkadaşlık ve çağrı kayıtlarının kodları, sunucudan */
  bonds: () => Promise<string[]>;
  calls: () => Promise<string[]>;
  removeBond: (kod: string) => Promise<void>;
  refuse: (kod: string) => Promise<void>;
  /** Ortak zincirdekiler. Kayıt yoksa null */
  group: (kod: string) => Promise<{ kisiler: string[]; acan: string } | null>;
  leave: (kod: string, next?: string) => Promise<void>;
  removeGroup: (kod: string) => Promise<void>;
};
const code = (e: unknown) => (e as { code?: string })?.code ?? '';
/** Kayıt zaten yok ya da artık bana kapalı: silinecek bir şeyim kalmamıştır */
const gone = (e: unknown) => ['not-found', 'permission-denied'].includes(code(e));

export const eraseTies = async (uid: string, groups: string[], t: Ties): Promise<void> => {
  const [bonds, calls] = await Promise.all([t.bonds(), t.calls()]);
  const done = await Promise.allSettled([
    ...bonds.map((k) => t.removeBond(k).catch((e) => { if (code(e) !== 'not-found') throw e; })),
    ...calls.map((k) => t.refuse(k).catch((e) => { if (code(e) !== 'not-found') throw e; })),
    ...[...new Set(groups)].map(async (k) => {
      const d = await t.group(k).catch((e) => { if (gone(e)) return null; throw e; });
      if (!d || !d.kisiler.includes(uid)) return;
      await (d.kisiler.length > 2 ? t.leave(k, d.acan === uid ? d.kisiler.find((x) => x !== uid) : undefined) : t.removeGroup(k));
    }),
  ]);
  const failed = done.find((x): x is PromiseRejectedResult => x.status === 'rejected');
  if (failed) throw Object.assign(new Error('arkadas kaydi silinemedi'), { code: code(failed.reason) === 'unavailable' ? 'unavailable' : 'silme/yarim' });
};
