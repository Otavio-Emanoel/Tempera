'use client';

import React, { useState } from 'react';
import SplashScreen from '../components/splash/SplashScreen';
import AuthChoiceScreen from '../components/auth/AuthChoiceScreen';
import LoginScreen from '../components/auth/LoginScreen';
import RegisterScreen from '../components/auth/RegisterScreen';
import FeedScreen from '../components/feed/FeedScreen';

type ScreenState = 'splash' | 'authChoice' | 'login' | 'register' | 'feed';

export default function Home() {
  const [currentScreen, setCurrentScreen] = useState<ScreenState>('splash');
  const [isExiting, setIsExiting] = useState(false);
  const [isGuest, setIsGuest] = useState(true);

  // Função para navegar entre telas com transição de saída e entrada
  const navigateTo = (nextScreen: ScreenState) => {
    if (nextScreen === currentScreen) return;
    setIsExiting(true);

    setTimeout(() => {
      setCurrentScreen(nextScreen);
      setIsExiting(false);
    }, 280);
  };

  const handleInitializationComplete = () => {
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
    setIsGuest(true);
    navigateTo('feed');
  };

  const handleLoginSuccess = () => {
    setIsGuest(false);
    navigateTo('feed');
  };

  const handleRegisterSuccess = () => {
    setIsGuest(false);
    navigateTo('feed');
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

        {/* 5. TELA DE FEED PRINCIPAL ADAPTATIVO */}
        {currentScreen === 'feed' && (
          <FeedScreen
            isGuest={isGuest}
            onNavigateToAuthChoice={handleBackToAuthChoice}
            onNavigateToRegister={handleNavigateToRegister}
          />
        )}
      </div>
    </main>
  );
}
