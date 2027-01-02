import { Outfit_400Regular } from '@expo-google-fonts/outfit/400Regular';
import { Outfit_500Medium } from '@expo-google-fonts/outfit/500Medium';
import { Outfit_600SemiBold } from '@expo-google-fonts/outfit/600SemiBold';
import { useFonts } from 'expo-font';

/** Yazı tipi hazır mı. Tarayıcıdaki karşılığı fonts.web.ts */
export const useFontsReady = (): boolean => {
  const [loaded, failed] = useFonts({ Outfit_400Regular, Outfit_500Medium, Outfit_600SemiBold });
  return loaded || !!failed;
};
