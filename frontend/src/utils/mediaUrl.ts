const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333/api';
const API_HOST = API_BASE_URL.replace(/\/api\/?$/, '');

/**
 * Normaliza e resolve URLs de mídia (imagens de receitas, vídeos de preparo e avatares)
 * para o frontend Web, traduzindo hosts internos do Docker/Storage Emulator para a API pública.
 */
export function resolveMediaUrl(url?: string | null): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('data:')) return trimmed;
  if (trimmed.startsWith('/avatars/nano/')) return trimmed;

  if (trimmed.includes('firebase-emulator:') || trimmed.includes('localhost:9199')) {
    const temperaMatch = trimmed.match(/(?:tempera(?:\/|%2F))((?:avatars|recipes|steps|dishes|general)(?:\/|%2F)[^?#]+)/);
    if (temperaMatch) {
      return `${API_BASE_URL}/media/tempera/${decodeURIComponent(temperaMatch[1])}`;
    }
    const parts = trimmed.split('appspot.com/')[1] || trimmed.split('/o/')[1];
    if (parts) {
      return `${API_BASE_URL}/media/${decodeURIComponent(parts.split('?')[0])}`;
    }
  }

  if (trimmed.startsWith('/api/media/')) {
    return `${API_HOST}${trimmed}`;
  }

  return trimmed;
}

/**
 * Extrai o ID de vídeo do YouTube a partir de links padrão, encurtados (youtu.be),
 * Shorts ou Embed. Retorna null para URLs diretas de MP4/WebM/MOV.
 */
export function extractYouTubeVideoId(url?: string | null): string | null {
  if (!url) return null;
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  return match ? match[1] : null;
}

