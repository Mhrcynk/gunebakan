import { iki } from '../../ortak/dil';
import type { Backup } from './backup';

/** iPhone uygulamasında kayıt telefonda kalır, dosya yalnızca tarayıcıda gerekir */
export const canBackup = false;
/** Giriş yapmayanın kaydı nasıl gidebilir */
export const loss = (): string => iki('Uygulama silinirse kaydın da gider.', 'If the app is deleted, your record goes too.');
export const readSisters = (): Partial<Record<keyof Backup['yan'], string | null>> => ({});
export const saveFile = async (_name: string, _text: string): Promise<boolean> => false;
export const pickFile = async (): Promise<string | null> => null;
export const leaveSisters = (_yan: Backup['yan'], _kime: string | null): number => 0;
export const keepStorage = (): void => {};
