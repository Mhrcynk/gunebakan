import { createElement, useState } from 'react';
import { Image, Platform, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { cizimi, VARSAYILAN } from '../../ortak/profil';
import { color } from '@/theme';

/** Google'daki resim ya da seçilen çizim. Resim açılmazsa yerine güneş gelir. */
export function Avatar({ pic, size, label }: { pic: string; size: number; label?: string }) {
  const [broken, setBroken] = useState('');
  const photo = pic.startsWith('https://') && broken !== pic;
  // Google küçük resim verir, ekrana göre büyüğü istenir
  const uri = pic.replace(/=s\d+-c$/, `=s${size > 60 ? 384 : 192}-c`);
  const fail = () => setBroken(pic);
  return (
    <View accessible={!!label} accessibilityRole={label ? 'image' : undefined} accessibilityLabel={label} style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: color.sand }}>
      {!photo ? (
        <SvgXml aria-hidden xml={cizimi(pic.startsWith('https://') ? VARSAYILAN : pic)} width={size} height={size} />
      ) : Platform.OS === 'web' ? (
        // Google, başka siteden geldiğini görünce resmi vermeyebiliyor
        createElement('img', { src: uri, alt: '', referrerPolicy: 'no-referrer', onError: fail, style: { width: size, height: size, objectFit: 'cover', display: 'block' } })
      ) : (
        <Image source={{ uri }} onError={fail} style={{ width: size, height: size }} />
      )}
    </View>
  );
}
