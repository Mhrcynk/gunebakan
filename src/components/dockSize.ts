import { OLCU } from '../../ortak/dock';

/** Alttaki çubuğun boyu. dockRoom ekranın kendi alt boşluğunu da ekler */
export const DOCK_SPACE = OLCU.boy;
export const dockRoom = (bottom: number) => DOCK_SPACE + Math.max(OLCU.alt, bottom);
