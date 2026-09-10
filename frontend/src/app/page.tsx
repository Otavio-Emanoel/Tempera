'use client';

import React, { useState } from 'react';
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
  const [isExiting, setIsExiting] = useState(false);

  // Função para navegar entre telas com transição suave
  const navigateTo = (nextScreen: ScreenState) => {
    if (nextScreen === currentScreen) return;
    setIsExiting(true);

    setTimeout(() => {
      setCurrentScreen(nextScreen);
      setIsExiting(false);
    }, 280);
  };

  const handleInitializationComplete = () => {
    const token = tokenStorage.getToken();
    if (token) {
      router.push('/feed');
      return;
    }
    navigateTo('authChoice');
  };

  const handleNavigateToLogin = () => {
    navigateTo('login');
  };

  const handleNavigateToRegister = () => {
    navigateTo('register');
  };

  const handleBackToAuthChoice = () => {
    navigateTo('authChoice');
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
      <div className={isExiting ? 'animate-page-exit' : ''}>
        {/* 1. TELA DE SPLASH RESPONSIVA */}
        {currentScreen === 'splash' && (
          <SplashScreen onInitializationComplete={handleInitializationComplete} />
        )}

        {/* 2. TELA DE ESCOLHA DE AUTENTICAÇÃO */}
        {currentScreen === 'authChoice' && (
          <AuthChoiceScreen
            onNavigateToLogin={handleNavigateToLogin}
            onNavigateToRegister={handleNavigateToRegister}
            onNavigateToGuest={handleNavigateToGuest}
          />
        )}

        {/* 3. TELA DE LOGIN */}
        {currentScreen === 'login' && (
          <LoginScreen
            onBack={handleBackToAuthChoice}
            onNavigateToRegister={handleNavigateToRegister}
            onNavigateToGuest={handleNavigateToGuest}
            onLoginSuccess={handleLoginSuccess}
          />
        )}

        {/* 4. TELA DE CADASTRO */}
        {currentScreen === 'register' && (
          <RegisterScreen
            onBack={handleBackToAuthChoice}
            onNavigateToLogin={handleNavigateToLogin}
            onNavigateToGuest={handleNavigateToGuest}
            onRegisterSuccess={handleRegisterSuccess}
          />
        )}
      </div>
    </main>
  );
}
