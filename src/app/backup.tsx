import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Enter } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { Button, Icon, IconButton, Txt } from '@/components/ui';
import { backupName, gained, makeBackup, mergeChains, readBackup } from '@/lib/backup';
import { canBackup, leaveSisters, pickFile, readSisters, saveFile } from '@/lib/backupFile';
import { restore } from '@/state/model';
import { useStore } from '@/state/store';

type Note = { ok: boolean; text: string } | null;
const Result = ({ note }: { note: Note }) =>
  note && (
    <Enter y={6} style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
      {note.ok && <Icon name="check" />}
      <Txt accessibilityLiveRegion="polite" style={{ flex: 1 }}>{note.text}</Txt>
    </Enter>
  );

/** Kayıtları dosyaya alma ve dosyadan geri yükleme. Geri yüklemek hiçbir şeyi silmez */
export default function BackupPage() {
  const { state, today, dispatch } = useStore();
  const [saved, setSaved] = useState<Note>(null);
  const [loaded, setLoaded] = useState<Note>(null);
  // Zinciri olmayan ama yan uygulama kullanan da kaydını alabilir
  const any = state.chains.length > 0 || Object.keys(makeBackup([], readSisters(), today).yan).length > 0;
  if (!canBackup) return <Redirect href="/settings" />;
  const save = async () => {
    const ok = await saveFile(backupName(today), JSON.stringify(makeBackup(state.chains, readSisters(), today), null, 1));
    setSaved(ok ? { ok: true, text: 'Dosya hazır. Telefonun ya da bilgisayarın değişirse buradan geri yüklersin.' } : null);
  };
  const load = async () => {
    const text = await pickFile();
    if (text === null) return;
    const b = readBackup(text);
    if (!b) return setLoaded({ ok: false, text: 'Bu dosyada Günebakan kaydı bulunamadı. Hiçbir şey değişmedi.' });
    // Dosya da uygulamanın kendi kaydı gibi süzülür: bozuk zincir ekranı bozmaz
    const chains = restore(JSON.stringify({ version: 1, chains: b.zincirler }), today).chains;
    const after = mergeChains(state.chains, chains);
    const { chains: c, days: d } = gained(state.chains, after);
    dispatch({ type: 'restore', chains });
    const sisters = leaveSisters(b.yan);
    const got = [c ? `${c} zincir` : '', d ? `${d} gün` : ''].filter(Boolean).join(' ve ');
    setLoaded({ ok: true, text: `${got ? `${got} eklendi.` : 'Zincirlerin zaten tamdı.'}${sisters ? ' Yan uygulamaların kaydı, onları açınca gelir.' : ''}` });
  };
  return (
    <Screen>
      <IconButton icon="back" label="Geri" onPress={() => (router.canGoBack() ? router.back() : router.replace('/settings'))} style={{ marginLeft: -14 }} />
      <Txt kind="display" accessibilityRole="header">Yedek</Txt>
      <Txt style={{ marginTop: 10 }}>Zincirlerin, yazdığın cümleler ve yan uygulamalardaki kayıtların tek dosyada durur. Özel notların da içindedir, dosyayı kendine sakla.</Txt>
      <Button title="Dosyaya kaydet" disabled={!any} onPress={save} style={{ marginTop: 18 }} />
      <Result note={saved} />
      <Txt kind="label" accessibilityRole="header" style={{ marginTop: 30 }}>Geri yükle</Txt>
      <Txt style={{ marginTop: 4 }}>Eksik olanlar eklenir, şimdiki kayıtların silinmez.</Txt>
      <Button title="Dosya seç" look="outline" onPress={load} style={{ marginTop: 14 }} />
      <Result note={loaded} />
      <View style={{ flex: 1 }} />
      <Txt kind="note" style={{ marginTop: 26 }}>Dile Gel ve Geçer’deki ses kayıtların dosyaya girmez. Arkadaşların da girmez, onlar hesabında durur.</Txt>
    </Screen>
  );
}
