export const color = {
  ink: '#2A2418',
  sun: '#DD8B3F',
  /** Kendi yazdığın satır: turuncunun beyazda okunan koyusu */
  own: '#A85F1B',
  tint: '#F8D3A2',
  sand: '#FCEFDD',
  template: '#A79B80',
  danger: '#A3341A',
  line: '#E4DFD3',
  faint: '#CFC7B5',
  mute: '#6B6250',
  /** Bilgisayarda sütunun iki yanı */
  side: '#EFE7D6',
  white: '#FFFFFF',
} as const;

/** Tek yazı ailesi: düz, okunaklı, uçları logodaki parçalar gibi yuvarlak */
export const font = {
  /** Ad, başlıklar, düğmeler, zincir adları ve sayılar: logonun kalınlığında */
  heavy: 'Nunito_900Black',
  /** Okunacak cümleler */
  regular: 'Nunito_600SemiBold',
} as const;
