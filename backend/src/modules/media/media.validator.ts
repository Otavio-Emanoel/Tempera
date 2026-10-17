/**
 * Validador de Segurança Binária (Magic Bytes).
 * Inspeciona os bytes iniciais do arquivo para verificar a autenticidade real do formato
 * e evitar que scripts executáveis maliciosos sejam disfarçados com extensões falsas.
 */
export function validateMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (!buffer || buffer.length < 12) {
    return false;
  }

  const mime = mimeType.toLowerCase();

  // 1. JPEG (FF D8 FF)
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  // 2. PNG (89 50 4E 47 0D 0A 1A 0A)
  if (mime === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }

  // 3. WebP (RIFF....WEBP)
  if (mime === 'image/webp') {
    const isRiff =
      buffer[0] === 0x52 && buffer[1] === 0x49 && buffer[2] === 0x46 && buffer[3] === 0x46;
    const isWebp =
      buffer[8] === 0x57 && buffer[9] === 0x45 && buffer[10] === 0x42 && buffer[11] === 0x50;
    return isRiff && isWebp;
  }

  // 4. MP4 / QuickTime MOV (ftyp ou moov)
  if (mime === 'video/mp4' || mime === 'video/quicktime') {
    const hasFtyp =
      buffer[4] === 0x66 && buffer[5] === 0x74 && buffer[6] === 0x79 && buffer[7] === 0x70;
    const hasMoov =
      buffer[4] === 0x6d && buffer[5] === 0x6f && buffer[6] === 0x6f && buffer[7] === 0x76;
    return hasFtyp || hasMoov;
  }

  // 5. WebM (1A 45 DF A3 - EBML Header)
  if (mime === 'video/webm') {
    return (
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3
    );
  }

  // 6. HEIC / HEIF (Apple iPhone / ISOBMFF - box ftyp no offset 4)
  if (
    mime === 'image/heic' ||
    mime === 'image/heif' ||
    mime === 'image/heic-sequence' ||
    mime === 'image/heif-sequence'
  ) {
    const hasFtyp =
      buffer[4] === 0x66 && buffer[5] === 0x74 && buffer[6] === 0x79 && buffer[7] === 0x70;
    if (!hasFtyp) return false;

    // Inspeciona marcas compatíveis padrão do ecossistema HEIF/HEIC (offset 8 a 32)
    const brandSlice = buffer.subarray(8, Math.min(buffer.length, 32)).toString('latin1');
    const heifBrands = ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1', 'miaf'];
    return heifBrands.some((b) => brandSlice.includes(b));
  }

  return false;
}

/**
 * Dedução do tipo MIME real inspecionando a assinatura de bytes (Magic Bytes).
 * Essencial para requisições de clientes (como Expo/React Native no iOS ou navegadores)
 * onde requisições locais 'file://' podem vir com 'text/plain' ou 'application/octet-stream'.
 */
export function inferMimeTypeFromMagicBytes(buffer: Buffer): string | null {
  if (!buffer || buffer.length < 12) {
    return null;
  }

  // 1. JPEG (FF D8 FF)
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // 2. PNG (89 50 4E 47 0D 0A 1A 0A)
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // 3. WebP (RIFF....WEBP)
  if (
    buffer[0] === 0x52 &&
    buffer[1] === 0x49 &&
    buffer[2] === 0x46 &&
    buffer[3] === 0x46 &&
    buffer[8] === 0x57 &&
    buffer[9] === 0x45 &&
    buffer[10] === 0x42 &&
    buffer[11] === 0x50
  ) {
    return 'image/webp';
  }

  // 4. HEIC / HEIF / MP4 (ISOBMFF box ftyp no offset 4)
  const hasFtyp =
    buffer[4] === 0x66 && buffer[5] === 0x74 && buffer[6] === 0x79 && buffer[7] === 0x70;
  if (hasFtyp) {
    const brandSlice = buffer.subarray(8, Math.min(buffer.length, 32)).toString('latin1');
    const heifBrands = ['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1', 'miaf'];
    if (heifBrands.some((b) => brandSlice.includes(b))) {
      return 'image/heic';
    }
    return 'video/mp4';
  }

  // 5. WebM (1A 45 DF A3)
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return 'video/webm';
  }

  return null;
}
