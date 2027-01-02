import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { Enter } from '@/components/motion';
import { Screen } from '@/components/Screen';
import { PageHead } from '@/components/Head';
import { Button, Icon, Txt } from '@/components/ui';
import { backupName, gained, makeBackup, mergeChains, readBackup } from '@/lib/backup';
import { canBackup, leaveSisters, pickFile, readSisters, saveFile } from '@/lib/backupFile';
import { restore } from '@/state/model';
import { useStore } from '@/state/store';
import { cogul, iki } from '../../ortak/dil';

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
  const { state, today, dispatch, cloud } = useStore();
  const [saved, setSaved] = useState<Note>(null);
  const [loaded, setLoaded] = useState<Note>(null);
  // Zinciri olmayan ama yan uygulama kullanan da kaydını alabilir
  const any = state.chains.length > 0 || Object.keys(makeBackup([], readSisters(), today, {}, {}, cloud.owner).yan).length > 0;
  if (!canBackup) return <Redirect href="/settings" />;
  const save = async () => {
    const ok = await saveFile(backupName(today), JSON.stringify(makeBackup(state.chains, readSisters(), today, state.izin, state.cumleler, cloud.owner), null, 1));
    setSaved(ok ? { ok: true, text: iki('Dosya hazır. Telefonun ya da bilgisayarın değişirse buradan geri yüklersin.', 'The file is ready. If you change your phone or computer, you can restore it here.') } : null);
  };
  const load = async () => {
    const text = await pickFile();
    if (text === null) return;
    const b = readBackup(text);
    if (!b) return setLoaded({ ok: false, text: iki('Bu dosyada Günebakan kaydı bulunamadı. Hiçbir şey değişmedi.', 'No Günebakan record was found in this file. Nothing changed.') });
    // Dosya da uygulamanın kendi kaydı gibi süzülür: bozuk zincir ekranı bozmaz
    const chains = restore(JSON.stringify({ version: 1, chains: b.zincirler }), today).chains;
    const after = mergeChains(state.chains, chains);
    const { chains: c, days: d } = gained(state.chains, after);
    dispatch({ type: 'restore', chains, izin: b.izin, cumleler: b.cumleler });
    const sisters = leaveSisters(b.yan, cloud.owner);
    const got = [c ? iki(`${c} zincir`, cogul(c, 'chain')) : '', d ? iki(`${d} gün`, cogul(d, 'day')) : ''].filter(Boolean).join(iki(' ve ', ' and '));
    setLoaded({ ok: true, text: `${got ? `${got} eklendi.` : iki('Zincirlerin zaten tamdı.', 'Your chains were already complete.')}${sisters ? iki(' Yan uygulamaların kaydı, onları açınca gelir.', ' The side apps’ records arrive when you open them.') : ''}` });
  };
  return (
    <Screen>
      <PageHead title={iki('Yedek', 'Backup')} onBack={() => (router.canGoBack() ? router.back() : router.replace('/settings'))} />
      <Txt>{iki('Zincirlerin, yazdığın cümleler ve yan uygulamalardaki kayıtların tek dosyada durur. Özel notların da içindedir, dosyayı kendine sakla.', 'Your chains, the sentences you wrote and your records in the side apps go into one file. Your private notes are in it too, so keep the file to yourself.')}</Txt>
      <Button title={iki('Dosyaya kaydet', 'Save to a file')} disabled={!any} onPress={save} style={{ marginTop: 18 }} />
      <Result note={saved} />
      <Txt kind="label" accessibilityRole="header" style={{ marginTop: 30 }}>{iki('Geri yükle', 'Restore')}</Txt>
      <Txt style={{ marginTop: 4 }}>{iki('Eksik olanlar eklenir, şimdiki kayıtların silinmez.', 'What’s missing is added, your current record isn’t deleted.')}</Txt>
      <Button title={iki('Dosya seç', 'Choose a file')} look="outline" onPress={load} style={{ marginTop: 14 }} />
      <Result note={loaded} />
      <View style={{ flex: 1 }} />
      <Txt kind="note" style={{ marginTop: 26 }}>{iki('İngilizce Öğren ve Sigarayı Bırak’taki ses kayıtların dosyaya girmez. Arkadaşların da girmez, onlar hesabında durur.', 'Your voice recordings in Learn English and Quit Smoking don’t go into the file. Neither do your friends, they stay in your account.')}</Txt>
    </Screen>
  );
}
