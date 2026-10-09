import { useState, useEffect } from 'react';

export type TabBarMode = 'native' | 'styled';

// Gerenciamento de estado global reativo para alternar entre os modos de navbar
let currentTabBarMode: TabBarMode = 'styled';
const modeListeners = new Set<(mode: TabBarMode) => void>();

export const getTabBarMode = (): TabBarMode => currentTabBarMode;

export const setTabBarMode = (mode: TabBarMode) => {
  currentTabBarMode = mode;
  modeListeners.forEach((listener) => listener(mode));
};

export const toggleTabBarMode = () => {
  setTabBarMode(currentTabBarMode === 'native' ? 'styled' : 'native');
};

export const useTabBarMode = () => {
  const [mode, setMode] = useState<TabBarMode>(currentTabBarMode);

  useEffect(() => {
    modeListeners.add(setMode);
    return () => {
      modeListeners.delete(setMode);
    };
  }, []);

  return {
    mode,
    toggleMode: toggleTabBarMode,
    setMode: setTabBarMode,
  };
};
