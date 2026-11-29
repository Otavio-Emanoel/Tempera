import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import api from '../services/api';
import { tokenStorage } from '../services/tokenStorage';
import type { UserProfile } from '../types/api';
import type { RegisterDTO, GoogleAuthDTO } from '../types/auth';

export type AuthInitialRoute = 'Splash' | 'AuthChoice' | 'Login' | 'Register';

interface AuthContextType {
  isAuthenticated: boolean;
  isGuest: boolean;
  isLoading: boolean;
  user: UserProfile | null;
  authInitialRoute: AuthInitialRoute;
  enterAsGuest: () => Promise<void>;
  login: (email: string, pass: string) => Promise<void>;
  register: (data: RegisterDTO) => Promise<void>;
  googleAuth: (data?: GoogleAuthDTO) => Promise<void>;
  logout: () => Promise<void>;
  navigateToAuth: (screen: 'Login' | 'Register' | 'AuthChoice') => void;
  finishAuthSuccess: () => void;
  setProfileUser: (user: UserProfile | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [isGuest, setIsGuest] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authInitialRoute, setAuthInitialRoute] = useState<AuthInitialRoute>('Splash');

  useEffect(() => {
    let isMounted = true;

    async function restoreSession() {
      try {
        const { token, user: cachedUser, isGuest: guestMode } = await tokenStorage.initAsync();
        if (!isMounted) return;

        if (token) {
          setIsAuthenticated(true);
          setIsGuest(false);
          setUser(cachedUser);

          // Verifica e atualiza o perfil em segundo plano de forma silenciosa
          api.auth
            .getMe()
            .then((freshUser) => {
              if (isMounted && freshUser) {
                setUser(freshUser);
                tokenStorage.setUser(freshUser);
              }
            })
            .catch((err) => {
              // Se foi 401 e a renovação de token no interceptor falhou, limpa sessão inválida
              if (err?.statusCode === 401) {
                tokenStorage.removeToken();
                if (isMounted) {
                  setUser(null);
                  setIsAuthenticated(false);
                }
              }
            });
        } else if (guestMode) {
          setIsAuthenticated(true);
          setIsGuest(true);
          setUser(null);
        } else {
          setIsAuthenticated(false);
          setIsGuest(false);
          setUser(null);
        }
      } catch (err) {
        console.warn('Falha ao restaurar sessão de login salva:', err);
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      isMounted = false;
    };
  }, []);

  const enterAsGuest = async () => {
    try {
      if (tokenStorage.getToken()) {
        await api.auth.logout();
      } else {
        tokenStorage.removeToken();
      }
    } catch {
      // Garante transição limpa para visitante mesmo em falha de rede
    }
    tokenStorage.setIsGuest(true);
    setIsGuest(true);
    setUser(null);
    setIsAuthenticated(true);
  };

  const login = async (email: string, pass: string) => {
    const res = await api.auth.login({ email, password: pass });
    tokenStorage.setIsGuest(false);
    setIsGuest(false);
    if (res?.user) {
      setUser(res.user);
    }
    setIsAuthenticated(true);
  };

  const register = async (data: RegisterDTO) => {
    const res = await api.auth.register(data);
    tokenStorage.setIsGuest(false);
    setIsGuest(false);
    if (res?.user) {
      setUser(res.user);
    }
    setIsAuthenticated(true);
  };

  const googleAuth = async (data?: GoogleAuthDTO) => {
    const res = await api.auth.googleAuth(data);
    tokenStorage.setIsGuest(false);
    setIsGuest(false);
    if (res?.user) {
      setUser(res.user);
    }
    setIsAuthenticated(true);
  };

  const finishAuthSuccess = () => {
    // Chamado após login ou cadastro bem-sucedido
    const cachedUser = tokenStorage.getUser<UserProfile>();
    tokenStorage.setIsGuest(false);
    setIsGuest(false);
    setUser(cachedUser);
    setIsAuthenticated(true);
  };

  const logout = async () => {
    try {
      await api.auth.logout();
    } catch {
      // Garante limpeza local mesmo em falha de rede
    }
    tokenStorage.setIsGuest(false);
    setIsGuest(false);
    setUser(null);
    setAuthInitialRoute('AuthChoice');
    setIsAuthenticated(false);
  };

  const navigateToAuth = (screen: 'Login' | 'Register' | 'AuthChoice') => {
    tokenStorage.removeToken();
    tokenStorage.setIsGuest(false);
    setIsGuest(false);
    setUser(null);
    setAuthInitialRoute(screen);
    setIsAuthenticated(false);
  };

  const setProfileUser = (updatedUser: UserProfile | null) => {
    setUser(updatedUser);
    if (updatedUser) {
      tokenStorage.setUser(updatedUser);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        isGuest,
        isLoading,
        user,
        authInitialRoute,
        enterAsGuest,
        login,
        register,
        googleAuth,
        logout,
        navigateToAuth,
        finishAuthSuccess,
        setProfileUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
