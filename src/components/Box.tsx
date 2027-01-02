import { Children, ReactNode } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

/** Birbirine ait satırlar: çerçevesiz, araları ince çizgili. rows: sonuncunun çizgisi görünmez, içi boşsa yer tutmaz */
export const Box = ({ children, rows, style }: { children: ReactNode; rows?: boolean; style?: StyleProp<ViewStyle> }) => (rows && !Children.toArray(children).length ? null : (
  <View style={[{ overflow: 'hidden' }, rows && { marginTop: 4 }, style]}>
    {rows ? <View style={{ marginBottom: -1 }}>{children}</View> : children}
  </View>
));
