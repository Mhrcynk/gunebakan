/**
 * Dört uygulamanın ortak renkleri, açık ve koyu. Tarayıcıda ortak/gorunum.js bunları --g-<ad> değişkeni yapar,
 * Günebakan src/theme.web.ts ile, yan uygulamalar stil.css ile bu değişkenleri kullanır. iPhone uygulaması src/theme.ts ile doğrudan okur.
 * Yeni renk buraya iki hâliyle eklenir, ekrana renk kodu yazılmaz. Testi gorunum.test.ts içinde.
 */
export const ACIK = {
  ink: '#2A2418',
  sun: '#DD8B3F',
  /** Turuncunun koyusu: taramanın ikinci katı, bekleyen çağrı noktası */
  deep: '#C2712A',
  /** Arkadaşın yeşili: iki kişilik simgenin ikinci halkası */
  es: '#CFE3C0',
  esKoyu: '#5E9A52',
  /** Üstünde sayı duran tarama */
  hatch: '#DD8B3F',
  hatchDeep: '#C2712A',
  /** Kendi yazdığın satır: turuncunun zeminde okunan hâli */
  own: '#9E5917',
  tint: '#F8D3A2',
  sand: '#FCEFDD',
  template: '#A79B80',
  danger: '#A3341A',
  /** Silme düğmesinin üstüne gelince */
  blush: '#FBEAE5',
  line: '#E4DFD3',
  faint: '#CFC7B5',
  mute: '#6B6250',
  /** Boş alandaki örnek yazı */
  hint: '#7D735F',
  /** Yan uygulamalarda ikinci derece yazı */
  soft: '#4F4839',
  /** Bilgisayarda sütunun iki yanı */
  side: '#EFE7D6',
  /** Zemin. Koyu düğmenin yazısı da budur */
  white: '#FFFFFF',
  /** Dolu düğmenin üstüne gelince */
  hover: '#443B28',
  press: 'rgba(42,36,24,0.07)',
  /** Alttan açılan sayfanın arkası ve kenarı */
  veil: 'rgba(42,36,24,0.45)',
  edge: 'rgba(255,255,255,0)',
  /** Yan uygulamaların kart zeminleri */
  gecer: '#EDF5E6',
  ingilizce: '#E6F1F5',
  kitap: '#FBEEF0',
  /** Uygulamalar ekranında her uygulamanın kendi dolu düğmesi: boyası ve taraması. Yan uygulamanın stil.css'indeki --tint ve --sea ile aynıdır */
  gecerBoya: '#CDE3BC',
  gecerTara: '#5B8F47',
  ingilizceBoya: '#BFDDE8',
  ingilizceTara: '#2F7F9E',
  kitapBoya: '#F0C7CC',
  kitapTara: '#A24B5C',
};
/** "Gece" (kullanıcı seçti, 30 Aralık 2026) */
export const KOYU = {
  ink: '#F3EBDD',
  sun: '#E8994C',
  deep: '#C97A34',
  es: '#35502B',
  esKoyu: '#7FB568',
  hatch: '#8F5522',
  hatchDeep: '#A9672B',
  own: '#F2B36F',
  tint: '#5E4120',
  sand: '#2A2318',
  template: '#7F745D',
  danger: '#F0927A',
  blush: '#3A231B',
  line: '#3A3326',
  faint: '#574E3D',
  mute: '#B8AD97',
  hint: '#A69B85',
  soft: '#D2C7B2',
  side: '#0F0D09',
  white: '#17140E',
  hover: '#D9CFBD',
  press: 'rgba(243,235,221,0.1)',
  veil: 'rgba(0,0,0,0.62)',
  edge: '#3A3326',
  gecer: '#202A1A',
  ingilizce: '#182931',
  kitap: '#2F1C20',
  gecerBoya: '#35502B',
  gecerTara: '#7FB568',
  ingilizceBoya: '#204B5C',
  ingilizceTara: '#5AAAC8',
  kitapBoya: '#5C2E38',
  kitapTara: '#D58696',
};
/** Logoların içi iki görünümde de aynı kalır, yalnızca koyu çizgileri değişir */
export const LOGO_ICI = '#F8D3A2';
/** Büyük yazı: küçük yazılar ve başlıklar ayrı büyür ki düzen kırılmasın */
export const BUYUK = { yazi: 1.2, baslik: 1.1 };

const web = typeof document !== 'undefined';
const ton = (ad, koyu) => (web ? `var(--g-${ad})` : (koyu ? KOYU : ACIK)[ad]);
/** Çizim metnindeki koyu çizgi rengini görünüme uydurur. Tarayıcıda değişkenle, telefonda renk koduyla. zemin: çizginin altındaki daire de uyar */
export const cizgiRengi = (svg, koyu = false, zemin = false) => {
  const o = svg.replace(/#2A2418/gi, ton('ink', koyu)).replace(/#6B6250/gi, ton('mute', koyu));
  return zemin ? o.replace(/#F8D3A2/gi, ton('tint', koyu)) : o;
};
