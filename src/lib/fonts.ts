import { Nunito_400Regular } from '@expo-google-fonts/nunito/400Regular';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { Nunito_600SemiBold } from '@expo-google-fonts/nunito/600SemiBold';
import { Nunito_900Black } from '@expo-google-fonts/nunito/900Black';
import { useFonts } from 'expo-font';

/** Yazı tipi hazır mı. Tarayıcıdaki karşılığı fonts.web.ts */
export const useFontsReady = (): boolean => {
  const [loaded, failed] = useFonts({ Nunito_400Regular, Nunito_700Bold, Nunito_600SemiBold, Nunito_900Black });
  return loaded || !!failed;
};
