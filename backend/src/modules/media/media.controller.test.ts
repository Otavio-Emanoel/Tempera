import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getMediaHandler,
  normalizeMediaMimeType,
  parseByteRange,
} from './media.controller.js';
import { mediaService } from './media.service.js';

describe('media.controller', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe('normalizeMediaMimeType', () => {
    it('mantém MIME explícito válido removendo parâmetros', () => {
      expect(normalizeMediaMimeType('video/mp4; codecs="avc1"', 'demo.mp4')).toBe('video/mp4');
      expect(normalizeMediaMimeType('IMAGE/WEBP', 'foto.webp')).toBe('image/webp');
    });

    it('infere MIME de vídeos e imagens pela extensão quando enviado como octet-stream ou text/plain', () => {
      expect(normalizeMediaMimeType('application/octet-stream', 'preparo.mp4')).toBe('video/mp4');
      expect(normalizeMediaMimeType('text/plain', 'corte.m4v')).toBe('video/mp4');
      expect(normalizeMediaMimeType('application/octet-stream', 'passo.mov')).toBe('video/quicktime');
      expect(normalizeMediaMimeType('', 'demo.webm')).toBe('video/webm');
      expect(normalizeMediaMimeType('application/octet-stream', 'capa.heic')).toBe('image/heic');
    });
  });

  describe('parseByteRange', () => {
    it('interpreta faixas explícitas, abertas e de sufixo', () => {
      expect(parseByteRange('bytes=0-99', 1000)).toEqual({ start: 0, end: 99 });
      expect(parseByteRange('bytes=250-', 1000)).toEqual({ start: 250, end: 999 });
      expect(parseByteRange('bytes=-150', 1000)).toEqual({ start: 850, end: 999 });
      expect(parseByteRange('bytes=0-9999', 500)).toEqual({ start: 0, end: 499 });
    });

    it('retorna null para faixas inválidas ou fora dos limites', () => {
      expect(parseByteRange('bytes=1000-1200', 1000)).toBeNull();
      expect(parseByteRange('bytes=300-100', 1000)).toBeNull();
      expect(parseByteRange('items=0-10', 1000)).toBeNull();
      expect(parseByteRange('bytes=-', 1000)).toBeNull();
    });
  });

  describe('getMediaHandler', () => {
    it('permite carregar mídia pública de outra origem com Accept-Ranges', async () => {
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
      expect(reply.header).toHaveBeenCalledWith('Accept-Ranges', 'bytes');
    });

    it('responde 206 Partial Content quando o player solicita header Range', async () => {
      vi.spyOn(mediaService, 'getFileMetadata').mockResolvedValue({
        contentType: 'video/mp4',
        size: 2048,
      });
      vi.spyOn(mediaService, 'getFileStream').mockResolvedValue({
        stream: { chunk: true } as unknown as NodeJS.ReadableStream,
        contentType: 'video/mp4',
        size: 2048,
      });

      const reply = {
        header: vi.fn().mockReturnThis(),
        status: vi.fn().mockReturnThis(),
        send: vi.fn().mockReturnValue('partial-stream'),
      };

      await getMediaHandler(
        {
          params: { '*': 'tempera/recipes/preparo.mp4' },
          headers: { range: 'bytes=0-1023' },
        } as never,
        reply as never
      );

      expect(mediaService.getFileStream).toHaveBeenCalledWith('tempera/recipes/preparo.mp4', {
        start: 0,
        end: 1023,
      });
      expect(reply.header).toHaveBeenCalledWith('Content-Type', 'video/mp4');
      expect(reply.header).toHaveBeenCalledWith('Content-Range', 'bytes 0-1023/2048');
      expect(reply.header).toHaveBeenCalledWith('Content-Length', 1024);
      expect(reply.status).toHaveBeenCalledWith(206);
    });

    it('responde 416 quando o Range solicitado está fora do tamanho do arquivo', async () => {
      vi.spyOn(mediaService, 'getFileMetadata').mockResolvedValue({
        contentType: 'video/mp4',
        size: 500,
      });

      const reply = {
        header: vi.fn().mockReturnThis(),
        status: vi.fn().mockReturnThis(),
        send: vi.fn().mockReturnValue(undefined),
      };

      await getMediaHandler(
        {
          params: { '*': 'tempera/recipes/preparo.mp4' },
          headers: { range: 'bytes=900-1200' },
        } as never,
        reply as never
      );

      expect(reply.header).toHaveBeenCalledWith('Content-Range', 'bytes */500');
      expect(reply.status).toHaveBeenCalledWith(416);
    });
  });
});
