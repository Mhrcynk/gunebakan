import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { AppState as Lifecycle, Platform } from 'react-native';

import { Day, localToday, toISO } from '@/lib/calendar';
import { isClosed, isComeback, countIn, Mark, withReturn } from '@/lib/chains';
import { mondayOf } from '@/lib/calendar';
import { keepStorage } from '@/lib/backupFile';
import { useLook } from '@/lib/look';
import { openCloud, type Account, type Cloud, type Extra } from '@/lib/cloud';
import { cloudConfig } from '@/lib/cloudConfig';
import { deviceId, clearDevice, stopPush } from '@/lib/push';
import { askBox, dropAsk, dropNotes, keepNotes, lastNotes, leftWith, peekBox, watchBox } from '@/lib/sisterBox';
import { settled, type SisterId, type SisterNotes } from '@/lib/sisters';
import { emptyState, Action, AppState, restore } from './model';
import { type Together, useTogether } from './together';
import { pending, reduceSynced, Synced, SyncAction } from './sync';
import { dil, iki } from '../../ortak/dil';

const KEY = 'zincir/v1';
/** Buluttaki kaydın bu cihazda bilinen son hâli */
const CLOUD_KEY = 'zincir/v1/bulut';
/** Sunucunun reddettiği kayıt ne kadar sonra yeniden denenir */
const RETRY = 60_000;

export type CloudState = {
  /** loading: hesabın açık olup olmadığı henüz bilinmiyor */
  status: 'none' | 'loading' | 'out' | 'in';
  /** Giriş yapıldı ama zincirler daha gelmedi */
  fetching: boolean;
  email: string;
  /** Google'daki ad soyad ve resim adresi */
  name: string;
  photo: string;
  error: string;
  signIn: () => void;
  signOut: () => void;
  /** Hesabı ve bütün kayıtları siler. Olduysa true */
  erase: () => Promise<boolean>;
  /** Bildirim göndericisinin açık anahtarı, gönderici hiç çalışmadıysa boş */
  pushKey: string;
  devices: string[];
  /** Bu cihazdaki kaydın hesabı, girişsizde null */
  owner: string | null;
  /** Yan uygulamaların bağlı zincirleri ve haftaları */
  sisters: SisterNotes;
  /** Yan uygulamayı zincire bağlar, boş kimlik bağı kaldırır. Hesapta da girişsizde de çalışır */
  linkSister: (id: SisterId, chain: string) => void;
  saveDevice: (device: string, sub: string | null) => Promise<void>;
};
type Store = {
  cloud: CloudState;
  together: Together;
  state: AppState;
  dispatch: (a: Action) => void;
  ready: boolean;
  /** Kayıt okunamadıysa ya da yazılamadıysa true */
  saveFailed: boolean;
  today: Day;
  /** Günü işaretler; halkayı kapattı mı ve geri dönüş mü, onu söyler */
  markDay: (id: string, mark: Mark, day?: Day) => { closes: boolean; comeback: boolean; index: number };
};
const Context = createContext<Store | null>(null);

/** Uygulama açıkken gece yarısı geçerse ya da arka plandan dönülürse gün yenilenir */
const useToday = (): Day => {
  const [today, setToday] = useState(() => localToday());
  useEffect(() => {
    const check = () => setToday(localToday());
    const timer = setInterval(check, 30_000);
    const sub = Lifecycle.addEventListener('change', (next) => next === 'active' && check());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return today;
};

const readCloud = (raw: string | null): Pick<Synced, 'uid' | 'base'> => {
  try {
    const p = JSON.parse(raw ?? 'null') as Partial<Synced> | null;
    return { uid: p?.uid ?? null, base: p?.base ?? null };
  } catch {
    return { uid: null, base: null };
  }
};

const notOpen = () => iki('Google ile giriş şu an çalışmıyor. Biraz sonra yeniden dene.', 'Google sign-in isn’t working right now. Try again in a while.');
const why = (): Record<string, string> => ({
  'auth/operation-not-allowed': notOpen(),
  'auth/configuration-not-found': notOpen(),
  'auth/popup-blocked': iki('Tarayıcı giriş penceresini engelledi. Açılır pencereye izin verip yeniden dene.', 'The browser blocked the sign-in window. Allow pop-ups and try again.'),
  'auth/unauthorized-domain': iki('Google ile giriş bu adreste çalışmıyor. Uygulamayı mhrcynk.github.io/gunebakan adresinden aç.', 'Google sign-in doesn’t work at this address. Open the app at mhrcynk.github.io/gunebakan.'),
  'auth/network-request-failed': iki('İnternet bağlantısı yok. Bağlanınca yeniden dene.', 'There’s no internet connection. Try again when you’re connected.'),
  unavailable: iki('İnternet bağlantısı yok. Hiçbir şey silinmedi, bağlanınca yeniden dene.', 'There’s no internet connection. Nothing was deleted, try again when you’re connected.'),
  'silme/yarim': iki('Arkadaşlarındaki bazı kayıtlar silinemedi, hesabın bu yüzden duruyor. Biraz sonra yeniden dene.', 'Some records shared with your friends couldn’t be deleted, so your account is still here. Try again in a while.'),
  'giris/baska-hesap': iki('Başka bir hesapla girdin. Hiçbir şey silinmedi.', 'You signed in with a different account. Nothing was deleted.'),
  'permission-denied': iki('Google hesabına şu an kaydedilemiyor. Kayıtların bu cihazda duruyor, biraz sonra yeniden denenir.', 'Your record can’t be saved to your Google account right now. It stays on this device and will be tried again in a while.'),
});
const explain = (e: unknown) => {
  const code = typeof e === 'string' ? e : ((e as { code?: string })?.code ?? '');
  // Pencereyi kendisi kapattıysa hata göstermeye gerek yok
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') return '';
  return why()[code] ?? iki(`Google’a bağlanılamadı. Kayıtların bu cihazda duruyor.${code ? ` (${code})` : ''}`, `Couldn’t connect to Google. Your record stays on this device.${code ? ` (${code})` : ''}`);
};

type Opened = { state: CloudState; uid: string | undefined; erasing: boolean; ref: { current: Cloud | null } };
function useCloud(synced: Synced, act: (a: SyncAction | Action) => void, ready: boolean): Opened {
  const cloud = useRef<Cloud | null>(null);
  const [account, setAccount] = useState<Account | null>(null);
  const [status, setStatus] = useState<CloudState['status']>(Platform.OS === 'web' && cloudConfig ? 'loading' : 'none');
  const [extra, setExtra] = useState<Extra>({ key: '', devices: [], english: [], sisters: {} });
  /** Girişsiz kullanılan yan uygulamaların bağı bu cihazdadır */
  const [box, setBox] = useState<SisterNotes>(peekBox);
  /** Hesaptan bu açılışta gelen var mı. Yokken geçen seferki bağlar görünür */
  const [came, setCame] = useState(false);
  const last = useMemo(() => lastNotes(synced.uid), [synced.uid]);
  const [error, setError] = useState('');
  /** Silinirken eşitleme durur, yoksa kayıt yeniden yazılır */
  const [erasing, setErasing] = useState(false);
  const had = useRef<string | null>(null);
  had.current = synced.uid;
  const waiting = useRef(false);
  waiting.current = !!pending(synced);
  /** Reddedilen yazma bu ana kadar yeniden denenmez */
  const hold = useRef(0);
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    if (!ready) return;
    let stop = () => {};
    let gone = false;
    openCloud()
      .then((c) => {
        if (gone) return;
        if (!c) return setStatus('none');
        cloud.current = c;
        let first = true;
        stop = c.onAccount((a) => {
          if (a) act({ type: 'account', uid: a.uid, today: localToday() });
          // Yan uygulamadan çıkıldıysa bu cihaza eski hesabın hatırlatmaları gelmesin
          else if (had.current) {
            dropNotes();
            stopPush().catch(() => {});
            // Yan uygulamadan bilerek çıkıldıysa kayıt bu cihazdan da kalkar, Ben'deki çıkışla aynı. Gönderilmemiş bir şey varsa durur
            if (leftWith() === had.current && !waiting.current) act({ type: 'signedOut', today: localToday() });
          }
          setAccount(a);
          setStatus(a ? 'in' : 'out');
          setError(first && !a && c.failed ? explain(c.failed) : '');
          first = false;
        });
      })
      .catch((e) => {
        console.warn('Google kaydı açılamadı', e);
        setStatus('none');
      });
    return () => {
      gone = true;
      stop();
    };
  }, [ready, act]);

  const uid = account?.uid;
  useEffect(() => {
    if (!ready) return;
    return watchBox((notes, work) => {
      work.forEach((w) => act(w));
      setBox((old) => (JSON.stringify(old) === JSON.stringify(notes) ? old : notes));
    });
  }, [ready, act]);
  // Girişten önce yapılmış, yan uygulamanın daha görmediği seçim hesaba geçer
  useEffect(() => {
    if (!uid || erasing || !cloud.current) return;
    for (const [id, n] of Object.entries(box) as [SisterId, SisterNotes[SisterId]][])
      if (n?.istek && n.istek.z > (n.z ?? 0)) cloud.current.askSister(uid, id, n.istek).then(() => dropAsk(id), () => {});
  }, [uid, erasing, box]);
  useEffect(() => {
    if (!uid || erasing || !cloud.current) return;
    return cloud.current.watch(
      uid,
      (tree) => act({ type: 'remote', tree, today: localToday() }),
      (code) => setError(explain(code)),
      (x) => {
        setExtra(x);
        setCame(true);
        keepNotes(uid, x.sisters);
      },
    );
  }, [uid, erasing, act]);

  // Bildirimi açık cihazda dil değiştiyse gönderici de öğrenir
  useEffect(() => {
    if (!uid || erasing || Platform.OS !== 'web') return;
    const id = deviceId();
    if (extra.devices.includes(id) && extra.english.includes(id) !== (dil() === 'en')) cloud.current?.saveLang(uid, id).catch(() => {});
  }, [uid, erasing, extra]);

  useEffect(() => {
    if (!uid || erasing || synced.uid !== uid) return;
    const patch = pending(synced);
    // Sunucu reddettiyse hemen yeniden denenmez, kayıt bu cihazda bekler
    if (!patch || !cloud.current || Date.now() < hold.current) return;
    act({ type: 'sent', patch });
    cloud.current.send(uid, patch).then(
      () => (act({ type: 'landed', patch }), setError('')),
      (e) => {
        hold.current = Date.now() + RETRY;
        setTimeout(() => setTurn((n) => n + 1), RETRY + 50);
        act({ type: 'rejected', patch });
        setError(explain(e));
      },
    );
  }, [uid, erasing, synced, act, turn]);

  const latest = useRef(synced);
  latest.current = synced;
  const state = useMemo<CloudState>(
    () => ({
      status,
      fetching: status === 'in' && !synced.base && !error,
      owner: synced.uid,
      pushKey: extra.key,
      devices: extra.devices,
      sisters: settled(uid ? { ...box, ...(came ? extra.sisters : last) } : status === 'loading' ? { ...box, ...last } : box),
      linkSister: (id, chain) => {
        const ask = { zincir: chain, z: Date.now() };
        if (uid) return void cloud.current?.askSister(uid, id, ask).catch((e) => setError(explain(e)));
        askBox(id, ask.zincir, ask.z);
        setBox((old) => ({ ...old, [id]: { ...old[id], istek: ask } }));
      },
      saveDevice: async (device, sub) => {
        if (uid) await cloud.current?.saveDevice(uid, device, sub);
      },
      email: account?.email ?? '',
      name: account?.name ?? '',
      photo: account?.photo ?? '',
      error,
      signIn: () => {
        setError('');
        cloud.current?.signIn().catch((e) => setError(explain(e)));
      },
      erase: async () => {
        if (!uid || !cloud.current) return false;
        setError('');
        setErasing(true);
        try {
          await cloud.current.erase(uid, latest.current.app.chains.flatMap((c) => c.ortak?.kod ?? []));
          await stopPush().catch(() => {});
          act({ type: 'signedOut', today: localToday() });
          clearDevice();
          return true;
        } catch (e) {
          setErasing(false);
          setError(explain(e));
          return false;
        }
      },
      signOut: () => {
        cloud.current?.signOut().then(() => act({ type: 'signedOut', today: localToday() }), (e) => setError(explain(e)));
      },
    }),
    [status, account, uid, error, act, extra, box, synced.base, synced.uid, came, last],
  );
  return { state, uid, erasing, ref: cloud };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const today = useToday();
  const [synced, act] = useReducer(reduceSynced, today, (d): Synced => ({ app: emptyState(d), uid: null, base: null }));
  /** Kayıt */
  const saved = synced.app;
  /** Ekranların gördüğü: uzun aradan sonra bu haftanın halkası kalan gün kadar görünür, kayda işaretlenince geçer */
  const state = useMemo(() => {
    const chains = saved.chains.map((c) => withReturn(c, today));
    return chains.every((c, i) => c === saved.chains[i]) ? saved : { ...saved, chains };
  }, [saved, today]);
  const dispatch = act as (a: Action) => void;
  const [ready, setReady] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const latest = useRef(state);
  latest.current = state;

  useEffect(() => {
    Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(CLOUD_KEY)])
      .then(([raw, cloudRaw]) => {
        const loaded = restore(raw, localToday());
        // Kayıt çözülemediyse üstüne yazmadan önce bir kopyası saklanır
        if (raw?.includes('"id"') && !loaded.chains.length) AsyncStorage.setItem(`${KEY}/yedek`, raw).catch(() => {});
        act({ type: 'load', state: { app: loaded, ...readCloud(loaded.chains.length || !raw ? cloudRaw : null) } });
        setReady(true);
      })
      .catch(() => {
        // Okunamayan kaydın üstüne boş kayıt yazmamak için hazır sayma
        setSaveFailed(true);
      });
  }, []);

  useEffect(() => {
    if (!ready) return;
    Promise.all([AsyncStorage.setItem(KEY, JSON.stringify(saved)), AsyncStorage.setItem(CLOUD_KEY, JSON.stringify({ uid: synced.uid, base: synced.base }))])
      .then(() => setSaveFailed(false))
      .catch(() => setSaveFailed(true));
  }, [saved, synced.uid, synced.base, ready]);

  // Giriş yapılmadıysa kaydın tek yeri bu cihazdır: tarayıcıdan silmemesi istenir
  const kept = ready && state.chains.length > 0;
  useEffect(() => {
    if (kept) keepStorage();
  }, [kept]);

  const markDay = useCallback<Store['markDay']>(
    (id, mark, day = today) => {
      const c = latest.current.chains.find((x) => x.id === id);
      if (!c) return { closes: false, comeback: false, index: 0 };
      const week = mondayOf(day);
      const n = countIn(c, week);
      const already = !!c.days[toISO(day)];
      const result = { closes: !already && !isClosed(c, week) && isClosed({ ...c, days: { ...c.days, [toISO(day)]: 1 } }, week), comeback: !already && isComeback(c, day), index: already ? n - 1 : n };
      dispatch({ type: 'mark', id, day: toISO(day), mark, today });
      return result;
    },
    [today, dispatch],
  );

  const opened = useCloud(synced, act, ready);
  const cloud = opened.state;
  // Zincirler hesaptan gelmeden ortak kayda yazılmaz
  const together = useTogether({ cloud: opened.ref, uid: opened.erasing || !synced.base || synced.uid !== opened.uid ? undefined : opened.uid, account: cloud, state: saved, today, dispatch });

  // Başlıkların sığdığı boy ekran çizilirken hesaplanır: yazı boyu değişince bütün ekranlar yeniden çizilir
  const { scale } = useLook();
  const value = useMemo(() => ({ cloud, together, state, dispatch, ready, saveFailed, today, markDay }), [cloud, together, state, dispatch, ready, saveFailed, today, markDay, scale]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useStore = (): Store => {
  const store = useContext(Context);
  if (!store) throw new Error('StoreProvider eksik');
  return store;
};
export const useChain = (id: string | undefined) => useStore().state.chains.find((c) => c.id === id);
export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
