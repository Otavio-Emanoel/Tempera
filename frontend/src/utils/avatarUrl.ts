import { resolveMediaUrl } from './mediaUrl';

/**
 * Normaliza e resolve a URL do avatar para a web,
 * garantindo compatibilidade com presets locais do Nano e o Firebase Storage Emulator.
 */
export function resolveAvatarUrl(url?: string | null): string {
  return resolveMediaUrl(url);
}
