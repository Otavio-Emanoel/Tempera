'use client';

import React, { useState } from 'react';
import SplashScreen from '../components/splash/SplashScreen';
import AuthChoiceScreen from '../components/auth/AuthChoiceScreen';
import LoginScreen from '../components/auth/LoginScreen';
import RegisterScreen from '../components/auth/RegisterScreen';

type ScreenState = 'splash' | 'authChoice' | 'login' | 'register';

export default function Home() {
  const [currentScreen, setCurrentScreen] = useState<ScreenState>('splash');
  const [isExiting, setIsExiting] = useState(false);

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
    alert('Modo Visitante: Explorando o Tempera Web com recursos de degustação!');
  };

  const handleLoginSuccess = () => {
    alert('Login realizado com sucesso! Bem-vindo ao Tempera.');
    navigateTo('authChoice');
  };

  const handleRegisterSuccess = () => {
    alert('Conta criada com sucesso! Redirecionando...');
    navigateTo('authChoice');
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

        {/* 3. TELA DE LOGIN (COM LOGO TEMPERA.WEBP E LAYOUT SPLIT-SCREEN) */}
        {currentScreen === 'login' && (
          <LoginScreen
            onBack={handleBackToAuthChoice}
            onNavigateToRegister={handleNavigateToRegister}
            onNavigateToGuest={handleNavigateToGuest}
            onLoginSuccess={handleLoginSuccess}
          />
        )}

        {/* 4. TELA DE CADASTRO (COM LOGO TEMPERA.WEBP E LAYOUT SPLIT-SCREEN) */}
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
