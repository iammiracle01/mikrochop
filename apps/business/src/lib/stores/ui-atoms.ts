import { atom } from 'jotai';

export const sidebarOpenAtom       = atom<boolean>(true);
export const sidebarMobileOpenAtom = atom<boolean>(false);
export const themeAtom             = atom<'light' | 'dark' | 'system'>('system');
export const toastsAtom            = atom<{ id: string; message: string; type?: 'success' | 'error' | 'info' }[]>([]);
