import Kayit from '../../public/gecer/kayit.js';

/** Sigarayı Bırak ile aynı hesap. Tutar yalnızca ekranda kullanılır, özete kaydedilmez. */
export function savings(raw: unknown, guest = false): number | undefined {
  const record = Kayit.onar(raw);
  if ((guest && record.uid) || !Object.keys(record.sigara).length) return;
  const total = Kayit.biriken(record);
  return Number.isFinite(total) ? Math.max(0, Math.round(total)) : undefined;
}
