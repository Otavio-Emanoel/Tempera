import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import api from '../services/api';
import { tokenStorage } from '../services/tokenStorage';
import type { UserProfile } from '../types/api';
import type { RegisterDTO } from '../types/auth';

export type AuthInitialRoute = 'Splash' | 'AuthChoice' | 'Login' | 'Register';

interface AuthContextType {
  isAuthenticated: boolean;
  isGuest: boolean;
  user: UserProfile | null;
  authInitialRoute: AuthInitialRoute;
  enterAsGuest: () => void;
  login: (email: string, pass: string) => Promise<void>;
  register: (data: RegisterDTO) => Promise<void>;
  logout: () => void;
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
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authInitialRoute, setAuthInitialRoute] = useState<AuthInitialRoute>('Splash');

  useEffect(() => {
    // Sincroniza estado inicial com tokenStorage
    const token = tokenStorage.getToken();
    const guestMode = tokenStorage.isGuest();
    const cachedUser = tokenStorage.getUser<UserProfile>();

    if (token) {
      setIsAuthenticated(true);
      setIsGuest(false);
      setUser(cachedUser);
    } else if (guestMode) {
      setIsAuthenticated(true);
      setIsGuest(true);
      setUser(null);
    }
  }, []);

  const enterAsGuest = () => {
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

  const finishAuthSuccess = () => {
    // Chamado após login ou cadastro bem-sucedido
    const cachedUser = tokenStorage.getUser<UserProfile>();
    tokenStorage.setIsGuest(false);
    setIsGuest(false);
    setUser(cachedUser);
    setIsAuthenticated(true);
  };

  const logout = () => {
    tokenStorage.removeToken();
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
        user,
        authInitialRoute,
        enterAsGuest,
        login,
        register,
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
