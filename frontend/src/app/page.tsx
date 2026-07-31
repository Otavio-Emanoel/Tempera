'use client';

import React, { useState } from 'react';
import SplashScreen from '../components/splash/SplashScreen';
import AuthChoiceScreen from '../components/auth/AuthChoiceScreen';
import LoginScreen from '../components/auth/LoginScreen';
import RegisterScreen from '../components/auth/RegisterScreen';

export default function Home() {
  const [currentScreen, setCurrentScreen] = useState<'splash' | 'authChoice' | 'login' | 'register'>('splash');

  const handleInitializationComplete = () => {
    setCurrentScreen('authChoice');
  };

  const handleNavigateToLogin = () => {
    setCurrentScreen('login');
  };

  const handleNavigateToRegister = () => {
    setCurrentScreen('register');
  };

  const handleBackToAuthChoice = () => {
    setCurrentScreen('authChoice');
  };

  const handleNavigateToGuest = () => {
    alert('Modo Visitante: Explorando o Tempera Web com recursos de degustação!');
  };

  const handleLoginSuccess = () => {
    alert('Login realizado com sucesso! Bem-vindo ao Tempera.');
    setCurrentScreen('authChoice');
  };

  const handleRegisterSuccess = () => {
    alert('Conta criada com sucesso! Redirecionando...');
    setCurrentScreen('authChoice');
  };

  return (
    <main className="relative min-h-screen w-full flex flex-col bg-[#FFF9F2] text-[#0C0A09] overflow-hidden">
      {/* 1. TELA DE SPLASH RESPONSIVA (EXIBIDA NO CARREGAMENTO INICIAL) */}
      {currentScreen === 'splash' && (
        <SplashScreen onInitializationComplete={handleInitializationComplete} />
      )}

      {/* 2. TELA DE ESCOLHA DE AUTENTICAÇÃO (ENTRE CADASTRO, LOGIN OU VISITANTE) */}
      {currentScreen === 'authChoice' && (
        <AuthChoiceScreen
          onNavigateToLogin={handleNavigateToLogin}
          onNavigateToRegister={handleNavigateToRegister}
          onNavigateToGuest={handleNavigateToGuest}
        />
      )}

      {/* 3. TELA DE LOGIN (LAYOUT SPLIT-SCREEN DESKTOP / STACKED MOBILE) */}
      {currentScreen === 'login' && (
        <LoginScreen
          onBack={handleBackToAuthChoice}
          onNavigateToRegister={handleNavigateToRegister}
          onNavigateToGuest={handleNavigateToGuest}
          onLoginSuccess={handleLoginSuccess}
        />
      )}

      {/* 4. TELA DE CADASTRO (LAYOUT SPLIT-SCREEN DESKTOP / STACKED MOBILE) */}
      {currentScreen === 'register' && (
        <RegisterScreen
          onBack={handleBackToAuthChoice}
          onNavigateToLogin={handleNavigateToLogin}
          onNavigateToGuest={handleNavigateToGuest}
          onRegisterSuccess={handleRegisterSuccess}
        />
      )}
    </main>
  );
}
