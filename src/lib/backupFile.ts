import type { Backup } from './backup';

/** iPhone uygulamasında kayıt telefonda kalır, dosya yalnızca tarayıcıda gerekir */
export const canBackup = false;
/** Giriş yapmayanın kaydı nasıl gidebilir */
export const LOSS = 'Uygulama silinirse kaydın da gider.';
export const readSisters = (): Partial<Record<keyof Backup['yan'], string | null>> => ({});
export const saveFile = async (_name: string, _text: string): Promise<boolean> => false;
export const pickFile = async (): Promise<string | null> => null;
export const leaveSisters = (_yan: Backup['yan']): number => 0;
export const keepStorage = (): void => {};
