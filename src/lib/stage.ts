import { Platform, useWindowDimensions } from 'react-native';

export const COLUMN = 460;
/**
 * Bilgisayar tarayıcısında ekranlar ortada telefon eninde durur (Frame).
 * Pencere yeterince genişse ana ekran ikiye bölünür: solda liste, sağda seçilen zincir.
 */
export const useStage = () => {
  const { width, height } = useWindowDimensions();
  const desk = Platform.OS === 'web' && width >= 700 && height >= 480;
  return { width: desk ? COLUMN : width, height, desk, split: desk && width >= 1040, full: width };
};
