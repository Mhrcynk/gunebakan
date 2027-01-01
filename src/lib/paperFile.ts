/** Görsel ve yazdırma tarayıcıda çalışır (paperFile.web.ts). Telefon uygulamasında henüz yok, düğmeleri de çıkmaz */
export type Way = 'share' | 'save' | null;
export const paperWay = (): Way => null;
export const canPrint = (): boolean => false;
export const paperFiles = async (_name: string): Promise<File[]> => [];
export const cardFiles = async (_svg: string, _name: string): Promise<File[]> => [];
/** Vazgeçilirse ya da olmazsa false */
export const sendPapers = async (_files: File[]): Promise<boolean> => false;
export const printPapers = async (): Promise<void> => {};
