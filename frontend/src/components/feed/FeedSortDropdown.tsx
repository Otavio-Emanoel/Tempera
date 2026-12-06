'use client';

import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ArrowUpDown, ChevronDown } from 'lucide-react';
import { RECIPE_SORT_OPTIONS, type RecipeSortOption } from './feedConstants';

interface FeedSortDropdownProps {
  value: RecipeSortOption;
  onChange: (value: RecipeSortOption) => void;
}

type PopoverDivElement = HTMLDivElement & {
  togglePopover?: () => void;
  hidePopover?: () => void;
};

type InvokerButtonAttributes = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  commandfor?: string;
  command?: string;
};

type PopoverDivAttributes = React.HTMLAttributes<HTMLDivElement> & {
  popover?: 'auto' | 'manual' | 'hint';
};

type FocusgroupDivAttributes = React.HTMLAttributes<HTMLDivElement> & {
  focusgroup?: string;
};

/**
 * Menu dropdown Neo-Brutalista para ordenação de receitas no Feed.
 * Usa Popover API, Invoker Commands, CSS Anchor Positioning (com fallback JS)
 * e focusgroup="menu nomemory" (com fallback de teclado para navegadores sem suporte).
 */
export default function FeedSortDropdown({
  value,
  onChange,
}: FeedSortDropdownProps) {
  const uid = useId().replace(/:/g, '');
  const triggerId = `feed-sort-trigger-${uid}`;
  const menuId = `feed-sort-menu-${uid}`;

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<PopoverDivElement | null>(null);
  const groupRef = useRef<HTMLDivElement | null>(null);
  const enterOnOpenRef = useRef(false);
  const lastInteractionWasPointerRef = useRef(false);

  const [isOpen, setIsOpen] = useState(false);

  const activeOption =
    RECIPE_SORT_OPTIONS.find((opt) => opt.value === value) ?? RECIPE_SORT_OPTIONS[0];

  const getMenuItems = useCallback((): HTMLButtonElement[] => {
    const groupEl = groupRef.current;
    if (!groupEl) return [];
    return Array.from(
      groupEl.querySelectorAll<HTMLButtonElement>('button[role="menuitemradio"]')
    ).filter((btn) => !btn.disabled && btn.getAttribute('aria-disabled') !== 'true');
  }, []);

  const hidePopover = useCallback(() => {
    const menuEl = menuRef.current;
    if (!menuEl) return;
    if (typeof menuEl.hidePopover === 'function') {
      try {
        menuEl.hidePopover();
        return;
      } catch {
        // Fallback caso o popover não esteja aberto na top layer
      }
    }
    setIsOpen(false);
  }, []);

  const positionFallbackMenu = useCallback(() => {
    const triggerEl = triggerRef.current;
    const menuEl = menuRef.current;
    if (!triggerEl || !menuEl) return;
    if (typeof CSS !== 'undefined' && CSS.supports?.('position-area', 'block-end')) {
      return;
    }

    const rect = triggerEl.getBoundingClientRect();
    const menuRect = menuEl.getBoundingClientRect();
    const menuWidth = menuRect.width || 220;
    const menuHeight = menuRect.height || 260;
    const margin = 8;

    let left = rect.right - menuWidth;
    left = Math.max(margin, Math.min(left, window.innerWidth - menuWidth - margin));

    const spaceBelow = window.innerHeight - rect.bottom - margin;
    const fitsBelow = spaceBelow >= menuHeight || rect.top < menuHeight + margin;
    let top = fitsBelow ? rect.bottom + 8 : rect.top - menuHeight - 8;
    top = Math.max(margin, Math.min(top, window.innerHeight - menuHeight - margin));

    menuEl.style.left = `${Math.round(left)}px`;
    menuEl.style.top = `${Math.round(top)}px`;
  }, []);

  const handleSelect = useCallback(
    (nextValue: RecipeSortOption) => {
      onChange(nextValue);
      hidePopover();
      triggerRef.current?.focus({ preventScroll: true });
    },
    [hidePopover, onChange]
  );

  useEffect(() => {
    const menuEl = menuRef.current;
    const triggerEl = triggerRef.current;
    const groupEl = groupRef.current;
    if (!menuEl || !triggerEl || !groupEl) return;

    const handleToggle = (event: Event) => {
      const toggleEvent = event as Event & { newState?: string };
      const opened = toggleEvent.newState
        ? toggleEvent.newState === 'open'
        : menuEl.matches(':popover-open');

      setIsOpen(opened);

      if (opened) {
        positionFallbackMenu();
        if (enterOnOpenRef.current) {
          enterOnOpenRef.current = false;
          const items = getMenuItems();
          const checkedItem = items.find(
            (btn) => btn.getAttribute('aria-checked') === 'true'
          );
          (checkedItem ?? items[0])?.focus({ preventScroll: true });
        } else if (lastInteractionWasPointerRef.current) {
          triggerEl.focus({ preventScroll: true });
        }
      } else {
        menuEl.style.left = '';
        menuEl.style.top = '';
      }
    };

    menuEl.addEventListener('toggle', handleToggle);

    // Fallback de navegação por teclado apenas em navegadores sem native focusgroup
    const hasNativeFocusGroup =
      typeof HTMLElement !== 'undefined' && 'focusGroup' in HTMLElement.prototype;

    const handleFallbackKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        hidePopover();
        triggerEl.focus({ preventScroll: true });
        return;
      }

      if (event.key === 'Tab') {
        hidePopover();
        return;
      }

      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;

      const items = getMenuItems();
      if (items.length === 0) return;

      const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement);
      let nextIndex = 0;

      if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = items.length - 1;
      } else if (currentIndex < 0) {
        nextIndex = event.key === 'ArrowUp' ? items.length - 1 : 0;
      } else {
        nextIndex =
          (currentIndex + (event.key === 'ArrowUp' ? -1 : 1) + items.length) %
          items.length;
      }

      event.preventDefault();
      event.stopImmediatePropagation();
      items[nextIndex]?.focus({ preventScroll: true });
    };

    if (!hasNativeFocusGroup) {
      groupEl.setAttribute('role', 'menu');
      groupEl.addEventListener('keydown', handleFallbackKeyDown, true);
    }

    const handleReposition = () => {
      if (menuEl.matches(':popover-open')) {
        positionFallbackMenu();
      }
    };
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, { passive: true });

    return () => {
      menuEl.removeEventListener('toggle', handleToggle);
      if (!hasNativeFocusGroup) {
        groupEl.removeAttribute('role');
        groupEl.removeEventListener('keydown', handleFallbackKeyDown, true);
      }
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition);
    };
  }, [getMenuItems, hidePopover, positionFallbackMenu]);

  useEffect(() => {
    if (!isOpen) return;

    const handleDocumentFocusIn = (event: FocusEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) {
        return;
      }
      hidePopover();
    };

    document.addEventListener('focusin', handleDocumentFocusIn);
    return () => document.removeEventListener('focusin', handleDocumentFocusIn);
  }, [hidePopover, isOpen]);

  const handleTriggerClick = () => {
    const supportsInvokerCommands =
      typeof HTMLButtonElement !== 'undefined' &&
      'commandForElement' in HTMLButtonElement.prototype;

    if (!supportsInvokerCommands) {
      const menuEl = menuRef.current;
      if (menuEl && typeof menuEl.togglePopover === 'function') {
        menuEl.togglePopover();
      } else {
        setIsOpen((prev) => !prev);
      }
    }
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      enterOnOpenRef.current = true;
      lastInteractionWasPointerRef.current = false;
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      enterOnOpenRef.current = true;
      lastInteractionWasPointerRef.current = false;
      if (isOpen) {
        const items = getMenuItems();
        const checkedItem = items.find(
          (btn) => btn.getAttribute('aria-checked') === 'true'
        );
        (checkedItem ?? items[0])?.focus({ preventScroll: true });
      } else {
        triggerRef.current?.click();
      }
    }
  };

  return (
    <div className="relative inline-block">
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Ordenar receitas: ${activeOption.label}`}
        onPointerDown={() => {
          enterOnOpenRef.current = false;
          lastInteractionWasPointerRef.current = true;
        }}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
        {...({ commandfor: menuId, command: 'toggle-popover' } as InvokerButtonAttributes)}
        className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-black font-display neo-border-sm neo-shadow-sm cursor-pointer transition-colors ${
          isOpen
            ? 'bg-[#FED74C] text-[#0C0A09]'
            : 'bg-white hover:bg-[#FFF9F2] text-[#0C0A09]'
        }`}
      >
        <ArrowUpDown className="w-3.5 h-3.5 text-[#F57820] shrink-0" aria-hidden="true" />
        <span className="text-[#787878] hidden sm:inline">Ordenar:</span>
        <span>{activeOption.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#0C0A09] shrink-0 transition-transform duration-150 ${
            isOpen ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Popover imediatamente após o trigger para evitar aria-details implícito */}
      <div
        id={menuId}
        ref={menuRef}
        className="tempera-sort-popover bg-white neo-border neo-shadow rounded-2xl p-1.5 min-w-[220px]"
        {...({ popover: 'auto' } as PopoverDivAttributes)}
      >
        <div
          ref={groupRef}
          className="tempera-sort-menu"
          aria-labelledby={triggerId}
          {...({ focusgroup: 'menu nomemory' } as FocusgroupDivAttributes)}
        >
          <div role="group" aria-label="Opções de ordenação" className="flex flex-col gap-1">
            {RECIPE_SORT_OPTIONS.map((option) => {
              const isSelected = option.value === value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => handleSelect(option.value)}
                  onPointerMove={(e) => {
                    const hit = document.elementFromPoint(e.clientX, e.clientY);
                    if (hit && e.currentTarget.contains(hit)) {
                      e.currentTarget.focus({ preventScroll: true });
                    }
                  }}
                  className={`tempera-sort-option w-full text-left rounded-xl px-2.5 py-2 text-xs font-display cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#FED74C] text-[#0C0A09] font-black neo-border-sm'
                      : 'text-[#0C0A09] font-bold hover:bg-[#FFF9F2] border-2 border-transparent'
                  }`}
                >
                  <span>{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
