'use client';

import React, { useState } from 'react';
import SplashScreen from '../components/splash/SplashScreen';
import AuthChoiceScreen from '../components/auth/AuthChoiceScreen';

export default function Home() {
  const [currentScreen, setCurrentScreen] = useState<'splash' | 'authChoice' | 'login' | 'register'>('splash');

  const handleInitializationComplete = () => {
    setCurrentScreen('authChoice');
  };

  const handleNavigateToLogin = () => {
    alert('Navegar para Tela de Login (Módulo de Autenticação)');
  };

  const handleNavigateToRegister = () => {
    alert('Navegar para Tela de Cadastro (Módulo de Autenticação)');
  };

  const handleNavigateToGuest = () => {
    alert('Navegar como Visitante (Modo Degustação)');
  };

  return (
    <main className="relative min-h-screen w-full flex flex-col bg-[#FFF9F2] text-[#0C0A09] overflow-hidden">
      {/* 1. TELA DE SPLASH RESPONSIVA (EXIBIDA NO CARREGAMENTO INICIAL) */}
      {currentScreen === 'splash' && (
        <SplashScreen onInitializationComplete={handleInitializationComplete} />
      )}

      {/* 2. TELA DE ESCOLHA DE AUTENTICAÇÃO (CADASTRO / LOGIN / VISITANTE) */}
      {currentScreen === 'authChoice' && (
        <AuthChoiceScreen
          onNavigateToLogin={handleNavigateToLogin}
          onNavigateToRegister={handleNavigateToRegister}
          onNavigateToGuest={handleNavigateToGuest}
        />
      )}
    </main>
  );
}
