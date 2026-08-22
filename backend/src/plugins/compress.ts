import type { FastifyInstance } from 'fastify';
// @ts-ignore
import fastifyCompress from '@fastify/compress';
import zlib from 'node:zlib';

export async function registerCompress(app: FastifyInstance) {
  await app.register(fastifyCompress, {
    global: true,
    threshold: 512, // Comprime respostas maiores que 512 bytes
    encodings: ['br', 'gzip', 'deflate'],
    brotliOptions: {
      params: {
        [zlib.constants.BROTLI_PARAM_QUALITY]: 4, // Nível 4: Equilíbrio perfeito entre taxa de compressão e velocidade de CPU
      },
    },
    zlibOptions: {
      level: 6, // Nível 6 padrão para Gzip
    },
  });
}
