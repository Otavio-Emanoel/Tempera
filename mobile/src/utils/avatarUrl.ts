import { API_BASE_URL } from '../constants/env';
import { NANO_AVATAR_PRESETS } from '../constants/nanoAvatars';
import { resolveMediaUrl } from './mediaUrl';

/**
 * Normaliza e resolve a URL da foto de perfil para exibição no React Native.
 */
export function resolveAvatarUrl(photoURL?: string | null): string | null {
  if (!photoURL) return null;

  // Avatares presets do Mascote Nano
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

  return resolveMediaUrl(photoURL);
}
