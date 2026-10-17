/**
 * Normaliza e resolve a URL do avatar para a web,
 * garantindo compatibilidade com o Firebase Storage Emulator ou API pública.
 */
export function resolveAvatarUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('data:image/')) return url;
  if (url.startsWith('/avatars/nano/')) return url;

  // Substitui host interno do Docker por localhost:3333
  if (url.includes('firebase-emulator:') || url.includes('localhost:9199')) {
    const pathMatch = url.match(/(?:tempera(?:\/|%2F))?avatars(?:\/|%2F)([^?#]+)/);
    if (pathMatch) {
      return `http://localhost:3333/api/media/tempera/avatars/${pathMatch[1]}`;
    }
    const parts = url.split('appspot.com/')[1] || url.split('/o/')[1];
    if (parts) {
      return `http://localhost:3333/api/media/${decodeURIComponent(parts)}`;
    }
  }

  // Caminhos relativos
  if (url.startsWith('/api/media/')) {
    return `http://localhost:3333${url}`;
  }

  return url;
}
