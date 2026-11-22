'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import RegisterScreen from '../../components/auth/RegisterScreen';
import { checkHasActiveSession } from '../../components/auth/authShared';

export default function RegisterPage() {
  const router = useRouter();
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    let active = true;

    checkHasActiveSession().then((hasSession) => {
      if (!active) return;
      if (hasSession) {
        router.replace('/feed');
        return;
      }
      setIsCheckingSession(false);
    });

    return () => {
      active = false;
    };
  }, [router]);

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/');
    }
  };

  const handleNavigateToLogin = () => {
    router.push('/login');
  };

  const handleNavigateToGuest = () => {
    router.push('/feed');
  };

  const handleRegisterSuccess = () => {
    router.push('/feed');
  };

  if (isCheckingSession) {
    return (
      <main className="relative min-h-screen w-full flex items-center justify-center bg-[#FFF9F2] text-[#0C0A09]">
        <div
          aria-label="Verificando sessão"
          className="w-8 h-8 border-3 border-[#0C0A09] border-t-[#F57820] rounded-full animate-spin"
        />
      </main>
    );
  }

  return (
    <main className="relative min-h-screen w-full flex flex-col bg-[#FFF9F2] text-[#0C0A09]">
      <RegisterScreen
        onBack={handleBack}
        onNavigateToLogin={handleNavigateToLogin}
        onNavigateToGuest={handleNavigateToGuest}
        onRegisterSuccess={handleRegisterSuccess}
      />
    </main>
  );
}
