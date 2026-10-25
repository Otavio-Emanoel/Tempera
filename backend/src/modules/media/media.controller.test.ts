import { describe, expect, it, vi } from 'vitest';
import { getMediaHandler } from './media.controller.js';
import { mediaService } from './media.service.js';

describe('getMediaHandler', () => {
  it('permite carregar mídia pública de outra origem', async () => {
    vi.spyOn(mediaService, 'getFileStream').mockResolvedValue({
      stream: {} as NodeJS.ReadableStream,
      contentType: 'image/webp',
      size: 128,
    });
    const reply = {
      header: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnValue('stream'),
    };

    await getMediaHandler(
      { params: { '*': 'tempera/avatars/avatar.webp' } } as never,
      reply as never
    );

    expect(reply.header).toHaveBeenCalledWith('Cross-Origin-Resource-Policy', 'cross-origin');
  });
});