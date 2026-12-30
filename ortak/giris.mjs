/**
 * Günebakan'ın ve yan uygulamaların ortak Google girişi.
 *
 * Tarayıcıda Firebase'in penceresi kullanılır. iPhone'da ana ekrana eklenen uygulamada açılan pencere
 * uygulamadan ayrı bir kutudadır, sonucu geri veremez ve signInWithPopup hiç bitmez. Orada pencere yerine
 * aynı sayfa Google'a gider, public/giris/ üzerinden geri döner.
 */
import { GoogleAuthProvider, signInWithCredential, signInWithPopup } from 'firebase/auth';

/** Firebase'in kendi açtığı web istemcisi. Gizli değildir, giriş penceresinin adresinde görünür */
const ISTEMCI = '899617575595-06p0o9oksn04irb5r6at2uq8i3g36f1m.apps.googleusercontent.com';
/** Google Cloud > İstemciler içinde "Yetkilendirilen yönlendirme URI'leri" listesinde aynen durmalı */
const DONUS = `${location.origin}/gunebakan/giris/`;
const SURE = 15 * 60e3;

const hata = (code) => Object.assign(new Error(code), { code });
const simgeden = () => navigator.standalone === true;
const rastgele = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

export const girisYap = (auth, uygulama) => {
  if (!simgeden()) {
    const g = new GoogleAuthProvider();
    g.setCustomParameters({ prompt: 'select_account' });
    return signInWithPopup(auth, g);
  }
  const state = `${uygulama}.${rastgele()}`;
  localStorage.setItem(`giris/${uygulama}`, JSON.stringify({ state, t: Date.now() }));
  const q = new URLSearchParams({ client_id: ISTEMCI, redirect_uri: DONUS, response_type: 'token', scope: 'openid email profile', prompt: 'select_account', state });
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${q}`);
  // Sayfa değişmek üzere. Vazgeçip geri gelinirse düğme yeniden açılsın
  return new Promise((_, olmadi) => {
    const vazgecti = () => olmadi(hata('auth/popup-closed-by-user'));
    window.addEventListener('pageshow', (e) => e.persisted && vazgecti(), { once: true });
    setTimeout(vazgecti, 12000);
  });
};

/** Google'dan dönüldüyse girişi bitirir. Dönüş yoksa null, bittiyse true, olmadıysa hata fırlatır */
export const donusuBitir = async (auth, uygulama) => {
  if (!location.hash.startsWith('#giris&')) return null;
  const p = new URLSearchParams(location.hash.slice(7));
  history.replaceState(history.state, '', location.pathname + location.search);
  const anahtar = `giris/${uygulama}`;
  let bekleyen = null;
  try {
    bekleyen = JSON.parse(localStorage.getItem(anahtar));
  } catch (e) { /* bozuksa yok sayılır */ }
  localStorage.removeItem(anahtar);
  // Yalnızca bu cihazdan az önce başlatılan giriş kabul edilir
  if (!bekleyen || bekleyen.state !== p.get('state') || Date.now() - bekleyen.t > SURE) throw hata('giris/eslesmedi');
  if (p.get('error')) throw hata(p.get('error') === 'access_denied' ? 'auth/popup-closed-by-user' : `giris/${p.get('error')}`);
  if (!p.get('access_token')) throw hata('giris/bos');
  await signInWithCredential(auth, GoogleAuthProvider.credential(null, p.get('access_token')));
  return true;
};
