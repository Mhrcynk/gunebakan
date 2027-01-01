import { Nunito_400Regular } from '@expo-google-fonts/nunito/400Regular';
import { Nunito_700Bold } from '@expo-google-fonts/nunito/700Bold';
import { useFonts } from 'expo-font';

/** Temel iki ağırlık index.html içinde. Diğerleri ilk çizimi bekletmez. */
export const useFontsReady = (): boolean => {
  useFonts({ Nunito_400Regular, Nunito_700Bold });
  return true;
};
