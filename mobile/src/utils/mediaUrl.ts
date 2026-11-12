import { API_BASE_URL } from '../constants/env';

/**
 * Normaliza e resolve URLs de mídia (imagens de receitas, vídeos de preparo e avatares)
 * para exibição consistente no React Native (Emulador Android, iOS Simulator ou rede LAN).
 */
export function resolveMediaUrl(url?: string | null): string | null {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('data:')) {
    return trimmed;
  }

  const apiHost = API_BASE_URL.replace(/\/api\/?$/, '');

  // URLs internas do Firebase Storage Emulator (Docker ou host local)
  if (trimmed.includes('firebase-emulator:') || trimmed.includes('localhost:9199')) {
    const temperaMatch = trimmed.match(/(?:tempera(?:\/|%2F))((?:avatars|recipes|steps|general)(?:\/|%2F)[^?#]+)/);
    if (temperaMatch) {
      return `${API_BASE_URL}/media/tempera/${decodeURIComponent(temperaMatch[1])}`;
    }
    const parts = trimmed.split('appspot.com/')[1] || trimmed.split('/o/')[1];
    if (parts) {
      return `${API_BASE_URL}/media/${decodeURIComponent(parts.split('?')[0])}`;
    }
  }

  // Caminhos relativos servidos pela própria API
  if (trimmed.startsWith('/api/media/')) {
    return `${apiHost}${trimmed}`;
  }

  // Redireciona localhost/127.0.0.1:3333 para o host configurado em EXPO_PUBLIC_API_URL (LAN ou 10.0.2.2)
  if ((trimmed.includes('localhost:3333') || trimmed.includes('127.0.0.1:3333')) && !API_BASE_URL.includes('localhost')) {
    return trimmed
      .replace(/^https?:\/\/localhost:3333/, apiHost)
      .replace(/^https?:\/\/127\.0\.0\.1:3333/, apiHost);
  }

  return trimmed;
}
