/** Beş uygulamanın paylaşma yazısı ve bağlantısı. Kişisel bilgi taşımaz: kayıt, ad ya da gün eklenmez */
const KOK = 'https://mhrcynk.github.io/zincir/';
export const PAYLAS = {
  gunebakan: { yazi: 'Günebakan: haftada kaç gün seçtiysen o kadar parça, bir halka.', adres: KOK },
  gecer: { yazi: 'Geçer: sigarayı bırakırken yanında.', adres: `${KOK}gecer/` },
  ingilizce: { yazi: 'Dile Gel: haftada bir İngilizce konuşma, günde dört kelime.', adres: `${KOK}ingilizce/` },
  kitap: { yazi: 'Sayfa Arası: basılı kitapta kaldığın sayfa ve yılın rafı.', adres: `${KOK}kitap/` },
  izle: { yazi: 'Devamı Var: dizide kaldığın bölüm, hep belli.', adres: `${KOK}izle/` },
};
export const PAYLAS_NOT = 'Bağlantısını bir arkadaşına gönder';
export const KOPYALANDI = 'Bağlantı kopyalandı, istediğin yere yapıştır';
export const PAYLASILAMADI = 'Açılamadı, bir daha dokun';
