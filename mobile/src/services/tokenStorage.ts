let inMemoryToken: string | null = null;
let inMemoryUser: any = null;
let inMemoryIsGuest: boolean = false;

export const tokenStorage = {
  getToken: (): string | null => inMemoryToken,
  setToken: (token: string): void => {
    inMemoryToken = token;
    inMemoryIsGuest = false;
  },
  removeToken: (): void => {
    inMemoryToken = null;
    inMemoryUser = null;
    inMemoryIsGuest = false;
  },
  getUser: <T>(): T | null => inMemoryUser as T | null,
  setUser: <T>(user: T): void => {
    inMemoryUser = user;
  },
  isGuest: (): boolean => inMemoryIsGuest,
  setIsGuest: (val: boolean): void => {
    inMemoryIsGuest = val;
    if (val) {
      inMemoryToken = null;
      inMemoryUser = null;
    }
  },
};

