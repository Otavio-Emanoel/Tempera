import { API_BASE_URL } from '../constants/env';
import { NANO_AVATAR_PRESETS } from '../constants/nanoAvatars';

/**
 * Normaliza e resolve a URL da foto de perfil para exibição no React Native.
 * Lida de forma resiliente com:
 * 1. Imagens base64 (data:image/...).
 * 2. Avatares presets do mascote Nano.
 * 3. URLs do Firebase Storage Emulator (substituindo o host do docker pela API do app).
 * 4. Caminhos relativos (/api/media/...).
 * 5. Redirecionamento de localhost quando rodando em dispositivo móvel físico.
 */
export function resolveAvatarUrl(photoURL?: string | null): string | null {
  if (!photoURL) return null;

  // 1. Data URLs em base64
  if (photoURL.startsWith('data:image/')) {
    return photoURL;
  }

  // 2. Presets do Mascote Nano
  if (photoURL.startsWith('/avatars/nano/')) {
    const preset = NANO_AVATAR_PRESETS.find(
      (p) => p.url === photoURL || photoURL.includes(p.id)
    );
    if (preset?.base64Uri) {
      return preset.base64Uri;
    }
    const baseUrl = API_BASE_URL.replace(/\/api\/?$/, '');
    return `${baseUrl}${photoURL}`;
  }

  // 3. URLs com o host interno do docker do emulador
  if (photoURL.includes('firebase-emulator:') || photoURL.includes('localhost:9199')) {
    const pathMatch = photoURL.match(/(?:tempera(?:\/|%2F))?avatars(?:\/|%2F)([^?#]+)/);
    if (pathMatch) {
      return `${API_BASE_URL}/media/tempera/avatars/${pathMatch[1]}`;
    }
    const parts = photoURL.split('appspot.com/')[1] || photoURL.split('/o/')[1];
    if (parts) {
      return `${API_BASE_URL}/media/${decodeURIComponent(parts)}`;
    }
  }

  // 4. Caminhos relativos
  if (photoURL.startsWith('/api/media/')) {
    const baseUrl = API_BASE_URL.replace(/\/api\/?$/, '');
    return `${baseUrl}${photoURL}`;
  }

  // 5. Se foi salvo como http://localhost:3333 mas o app está conectado em IP de rede local
  if (photoURL.includes('localhost:3333') && !API_BASE_URL.includes('localhost')) {
    const host = API_BASE_URL.replace(/\/api\/?$/, '');
    return photoURL.replace('http://localhost:3333', host);
  }

  return photoURL;
}
