'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import SplashScreen from '../components/splash/SplashScreen';
import AuthChoiceScreen from '../components/auth/AuthChoiceScreen';
import LoginScreen from '../components/auth/LoginScreen';
import RegisterScreen from '../components/auth/RegisterScreen';
import { tokenStorage } from '../services/tokenStorage';

type ScreenState = 'splash' | 'authChoice' | 'login' | 'register';

export default function Home() {
  const router = useRouter();
  const [currentScreen, setCurrentScreen] = useState<ScreenState>('splash');

  // Redirecionamento imediato caso o usuário já esteja autenticado
  useEffect(() => {
    const token = tokenStorage.getToken();
    if (token) {
      router.replace('/feed');
    }
  }, [router]);

  const handleInitializationComplete = () => {
    const token = tokenStorage.getToken();
    if (token) {
      router.replace('/feed');
      return;
    }
    setCurrentScreen('authChoice');
  };

  const handleNavigateToLogin = () => {
    router.push('/login');
  };

  const handleNavigateToRegister = () => {
    router.push('/register');
  };

  const handleBackToAuthChoice = () => {
    setCurrentScreen('authChoice');
  };

  const handleNavigateToGuest = () => {
    router.push('/feed');
  };

  const handleLoginSuccess = () => {
    router.push('/feed');
  };

  const handleRegisterSuccess = () => {
    router.push('/feed');
  };

  return (
    <main className="relative min-h-screen w-full flex flex-col bg-[#FFF9F2] text-[#0C0A09] overflow-hidden">
      <div className="w-full flex-1 flex flex-col transition-opacity duration-200">
        {/* 1. TELA DE SPLASH RESPONSIVA */}
        {currentScreen === 'splash' && (
          <SplashScreen onInitializationComplete={handleInitializationComplete} />
        )}

        {/* 2. TELA DE ESCOLHA DE AUTENTICAÇÃO */}
        {currentScreen === 'authChoice' && (
          <div className="animate-page-enter w-full flex-1 flex flex-col">
            <AuthChoiceScreen
              onNavigateToLogin={handleNavigateToLogin}
              onNavigateToRegister={handleNavigateToRegister}
              onNavigateToGuest={handleNavigateToGuest}
            />
          </div>
        )}

        {/* 3. TELA DE LOGIN (Fallback on-page caso acessada via state) */}
        {currentScreen === 'login' && (
          <div className="animate-page-enter w-full flex-1 flex flex-col">
            <LoginScreen
              onBack={handleBackToAuthChoice}
              onNavigateToRegister={handleNavigateToRegister}
              onNavigateToGuest={handleNavigateToGuest}
              onLoginSuccess={handleLoginSuccess}
            />
          </div>
        )}

        {/* 4. TELA DE CADASTRO (Fallback on-page caso acessada via state) */}
        {currentScreen === 'register' && (
          <div className="animate-page-enter w-full flex-1 flex flex-col">
            <RegisterScreen
              onBack={handleBackToAuthChoice}
              onNavigateToLogin={handleNavigateToLogin}
              onNavigateToGuest={handleNavigateToGuest}
              onRegisterSuccess={handleRegisterSuccess}
            />
          </div>
        )}
      </div>
    </main>
  );
}
