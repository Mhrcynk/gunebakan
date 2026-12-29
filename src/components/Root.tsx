import { ReactNode } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export const Root = ({ children }: { children: ReactNode }) => <GestureHandlerRootView style={{ flex: 1 }}>{children}</GestureHandlerRootView>;
