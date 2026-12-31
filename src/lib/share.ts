import { iki } from '../../ortak/dil';
import { Platform, Share } from 'react-native';

export type Shared = 'sent' | 'copied' | 'no';
/** Telefonun paylaşma penceresini açar, yoksa bağlantıyı kopyalar. Vazgeçilirse 'no' */
export const shareLink = async (text: string, url: string): Promise<Shared> => {
  if (Platform.OS !== 'web') return Share.share({ message: `${text} ${url}` }).then((r) => (r.action === Share.dismissedAction ? 'no' : 'sent'), () => 'no');
  if (typeof navigator.share === 'function' && /iPhone|iPad|Android/.test(navigator.userAgent)) {
    try {
      await navigator.share({ text, url });
      return 'sent';
    } catch {
      // Vazgeçti ya da tarayıcı dokunuştan sonra geç kaldığımızı söyledi: düğme ekranda durur
      return 'no';
    }
  }
  return copyLink(url);
};
export const copyLink = (url: string): Promise<Shared> => navigator.clipboard?.writeText(url).then(() => 'copied' as const, () => 'no' as const) ?? Promise.resolve('no');
/** Uygulamanın kendi bağlantısı. Kişisel bilgi taşımaz: ad, zincir ya da gün eklenmez */
export const shareApp = () => shareLink(iki('Günebakan: haftada kaç gün seçtiysen o kadar parça, bir halka.', 'Günebakan: one ring a week, with as many pieces as the days you choose.'), 'https://mhrcynk.github.io/gunebakan/');
