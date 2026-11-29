'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import SplashScreen from '../components/splash/SplashScreen';
import AuthChoiceScreen from '../components/auth/AuthChoiceScreen';
import LoginScreen from '../components/auth/LoginScreen';
import RegisterScreen from '../components/auth/RegisterScreen';
import { checkHasActiveSession } from '../components/auth/authShared';

type ScreenState = 'splash' | 'authChoice' | 'login' | 'register';

export default function Home() {
  const router = useRouter();
  const [currentScreen, setCurrentScreen] = useState<ScreenState>('splash');
  const sessionCheckRef = useRef<Promise<boolean> | null>(null);

  useEffect(() => {
    let active = true;
    const requestedScreen =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search).get('screen')
        : null;
    const promise = checkHasActiveSession();
    sessionCheckRef.current = promise;

    promise.then((hasSession) => {
      if (!active) return;
      if (hasSession) {
        router.replace('/feed');
        return;
      }
      if (requestedScreen === 'choice') {
        setCurrentScreen('authChoice');
      }
    });

    return () => {
      active = false;
    };
  }, [router]);

  const handleInitializationComplete = async () => {
    const hasSession = await (sessionCheckRef.current ?? checkHasActiveSession());
    if (hasSession) {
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
    <main className="relative min-h-screen w-full flex flex-col bg-[#FFF9F2] text-[#0C0A09] overflow-x-hidden">
      <div className="w-full flex-1 flex flex-col transition-opacity duration-200">
        {currentScreen === 'splash' && (
          <SplashScreen onInitializationComplete={handleInitializationComplete} />
        )}

        {currentScreen === 'authChoice' && (
          <div className="animate-page-enter w-full flex-1 flex flex-col">
            <AuthChoiceScreen
              onNavigateToLogin={handleNavigateToLogin}
              onNavigateToRegister={handleNavigateToRegister}
              onNavigateToGuest={handleNavigateToGuest}
            />
          </div>
        )}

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
