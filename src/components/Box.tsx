import { Children, ReactNode } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

import { color } from '@/theme';

/** İnce kenarlı, hafif gölgeli kutu: bir zincir ya da birbirine ait satırlar tek kutudadır. rows: içinde alt alta satır var, sonuncunun çizgisi görünmez */
export const Box = ({ children, rows, style }: { children: ReactNode; rows?: boolean; style?: StyleProp<ViewStyle> }) => (rows && !Children.toArray(children).length ? null : (
  <View style={[{ borderWidth: 1.5, borderColor: color.line, borderRadius: 26, backgroundColor: color.kutu, overflow: 'hidden', boxShadow: `0px 8px 20px -12px ${color.golge}` }, rows && { paddingLeft: 14, paddingRight: 16, marginTop: 8 }, style]}>
    {rows ? <View style={{ marginBottom: -1 }}>{children}</View> : children}
  </View>
));
