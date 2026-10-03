'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import RegisterScreen from '../../components/auth/RegisterScreen';
import { tokenStorage } from '../../services/tokenStorage';

export default function RegisterPage() {
  const router = useRouter();

  useEffect(() => {
    // Se o usuário já estiver logado, redireciona diretamente para o feed
    const token = tokenStorage.getToken();
    if (token) {
      router.replace('/feed');
    }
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
