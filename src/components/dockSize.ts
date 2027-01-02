import { OLCU } from '../../ortak/dock';

/** Alttaki çubuğun boyu ve üstündeki pay. dockRoom ekranın kendi alt boşluğunu da ekler */
export const DOCK_SPACE = OLCU.boy + 12;
export const dockRoom = (bottom: number) => DOCK_SPACE + Math.max(OLCU.alt, bottom);
