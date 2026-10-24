'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Renderiza filhos diretamente no document.body via portal.
 * Garante que position:fixed seja relativo à viewport,
 * mesmo quando ancestrais têm CSS transform (ex: .neo-shadow:hover).
 */
export function ModalPortal({ children }: { children: React.ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;
  return createPortal(children, document.body);
}

export default ModalPortal;
