import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEYS = {
  TOKEN: '@tempera_auth_token',
  REFRESH_TOKEN: '@tempera_refresh_token',
  USER: '@tempera_user_profile',
  IS_GUEST: '@tempera_is_guest',
};

let inMemoryToken: string | null = null;
let inMemoryRefreshToken: string | null = null;
let inMemoryUser: any = null;
let inMemoryIsGuest: boolean = false;
let isInitialized: boolean = false;

export const tokenStorage = {
  getToken: (): string | null => inMemoryToken,

  setToken: (token: string): void => {
    inMemoryToken = token;
    inMemoryIsGuest = false;
    AsyncStorage.setItem(STORAGE_KEYS.TOKEN, token).catch((e) =>
      console.warn('Failed to save token to AsyncStorage', e)
    );
    AsyncStorage.removeItem(STORAGE_KEYS.IS_GUEST).catch(() => {});
  },

  getRefreshToken: (): string | null => inMemoryRefreshToken,

  setRefreshToken: (token: string): void => {
    inMemoryRefreshToken = token;
    AsyncStorage.setItem(STORAGE_KEYS.REFRESH_TOKEN, token).catch((e) =>
      console.warn('Failed to save refresh token to AsyncStorage', e)
    );
  },

  removeToken: (): void => {
    inMemoryToken = null;
    inMemoryRefreshToken = null;
    inMemoryUser = null;
    inMemoryIsGuest = false;
    AsyncStorage.multiRemove([
      STORAGE_KEYS.TOKEN,
      STORAGE_KEYS.REFRESH_TOKEN,
      STORAGE_KEYS.USER,
      STORAGE_KEYS.IS_GUEST,
    ]).catch((e) =>
      console.warn('Failed to clear AsyncStorage tokens', e)
    );
  },

  getUser: <T>(): T | null => inMemoryUser as T | null,

  setUser: <T>(user: T): void => {
    inMemoryUser = user;
    if (user) {
      AsyncStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user)).catch((e) =>
        console.warn('Failed to save user to AsyncStorage', e)
      );
    } else {
      AsyncStorage.removeItem(STORAGE_KEYS.USER).catch(() => {});
    }
  },

  isGuest: (): boolean => inMemoryIsGuest,

  setIsGuest: (val: boolean): void => {
    inMemoryIsGuest = val;
    if (val) {
      inMemoryToken = null;
      inMemoryRefreshToken = null;
      inMemoryUser = null;
      AsyncStorage.setItem(STORAGE_KEYS.IS_GUEST, 'true').catch(() => {});
      AsyncStorage.multiRemove([
        STORAGE_KEYS.TOKEN,
        STORAGE_KEYS.REFRESH_TOKEN,
        STORAGE_KEYS.USER,
      ]).catch(() => {});
    } else {
      AsyncStorage.removeItem(STORAGE_KEYS.IS_GUEST).catch(() => {});
    }
  },

  isReady: (): boolean => isInitialized,

  initAsync: async (): Promise<{
    token: string | null;
    refreshToken: string | null;
    user: any | null;
    isGuest: boolean;
  }> => {
    try {
      const items = await AsyncStorage.multiGet([
        STORAGE_KEYS.TOKEN,
        STORAGE_KEYS.REFRESH_TOKEN,
        STORAGE_KEYS.USER,
        STORAGE_KEYS.IS_GUEST,
      ]);
      const map: Record<string, string | null> = {};
      items.forEach(([k, v]) => {
        map[k] = v;
      });

      inMemoryToken = map[STORAGE_KEYS.TOKEN] || null;
      inMemoryRefreshToken = map[STORAGE_KEYS.REFRESH_TOKEN] || null;
      inMemoryIsGuest = map[STORAGE_KEYS.IS_GUEST] === 'true';

      const userRaw = map[STORAGE_KEYS.USER];
      if (userRaw) {
        try {
          inMemoryUser = JSON.parse(userRaw);
        } catch {
          inMemoryUser = null;
        }
      } else {
        inMemoryUser = null;
      }
    } catch (e) {
      console.warn('Error reading tokens from AsyncStorage', e);
    } finally {
      isInitialized = true;
    }

    return {
      token: inMemoryToken,
      refreshToken: inMemoryRefreshToken,
      user: inMemoryUser,
      isGuest: inMemoryIsGuest,
    };
  },
};
