let inMemoryToken: string | null = null;
let inMemoryUser: any = null;

export const tokenStorage = {
  getToken: (): string | null => inMemoryToken,
  setToken: (token: string): void => {
    inMemoryToken = token;
  },
  removeToken: (): void => {
    inMemoryToken = null;
    inMemoryUser = null;
  },
  getUser: <T>(): T | null => inMemoryUser as T | null,
  setUser: <T>(user: T): void => {
    inMemoryUser = user;
  },
};
