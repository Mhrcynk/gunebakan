import type { Auth } from 'firebase/auth';

export const girisYap: (auth: Auth, uygulama: string) => Promise<unknown>;
export const donusuBitir: (auth: Auth, uygulama: string) => Promise<true | null>;
