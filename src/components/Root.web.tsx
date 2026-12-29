import { ReactNode } from 'react';
import { View } from 'react-native';

/** Tarayıcıda çekme hareketi parmak olaylarıyla yapılır (Pull.web.tsx), hareket kitaplığı yüklenmez */
export const Root = ({ children }: { children: ReactNode }) => <View style={{ flex: 1 }}>{children}</View>;
