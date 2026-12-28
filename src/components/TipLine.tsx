import { Linking } from 'react-native';

import { Tip } from '@/lib/advice';
import { font } from '@/theme';
import { Press } from './motion';
import { Txt } from './ui';

/** Öneri ve dayanağı. Kaynağa dokununca yayın açılır. */
export function TipLine({ tip }: { tip: Tip }) {
  return (
    <>
      <Txt>{tip.text}</Txt>
      {!!tip.source && (
        <Press accessibilityRole="link" accessibilityLabel={`Kaynak: ${tip.source}`} hitSlop={8} onPress={() => tip.url && Linking.openURL(tip.url).catch(() => {})} style={{ alignSelf: 'flex-start', marginTop: 6, minHeight: 28, justifyContent: 'center' }}>
          <Txt kind="note">Kaynak: <Txt kind="note" style={{ fontFamily: font.semibold, textDecorationLine: 'underline' }}>{tip.source}</Txt></Txt>
        </Press>
      )}
    </>
  );
}
