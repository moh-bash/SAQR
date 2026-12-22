import {create} from 'zustand';

interface AppUiState {
  mobileNavOpen: boolean;
  searchOpen: boolean;
  preferencesOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
  setSearchOpen: (open: boolean) => void;
  setPreferencesOpen: (open: boolean) => void;
}

export const useAppStore = create<AppUiState>()((set) => ({
  mobileNavOpen: false,
  searchOpen: false,
  preferencesOpen: false,
  setMobileNavOpen: (mobileNavOpen) => set({mobileNavOpen}),
  setSearchOpen: (searchOpen) => set({searchOpen}),
  setPreferencesOpen: (preferencesOpen) => set({preferencesOpen}),
}));
