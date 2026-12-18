import { useEffect, useRef } from 'react';
import { BookMarked, X } from 'lucide-react';

export default function GlossaryPopover({ item, contentDir = 'ltr', onClose }) {
  const popoverRef = useRef(null);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!item) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    function handlePointerDown(event) {
      const target = event.target;
      if (!target) return;
      if (popoverRef.current && popoverRef.current.contains(target)) return;
      if (target.closest?.('[data-glossary-trigger="true"]')) return;
      onClose();
    }

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [item, onClose]);

  if (!item) return null;

  return (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label={`Glossary definition for ${item.term}`}
      style={{
        backgroundColor: 'var(--reader-surface)',
        borderColor: 'var(--reader-accent)',
        color: 'var(--reader-ink)',
      }}
      className="editorial-enter mt-6 p-4 border rounded-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <BookMarked
            style={{ color: 'var(--reader-accent)' }}
            className="w-4 h-4 shrink-0"
            aria-hidden="true"
          />
          <p dir={contentDir} className="text-sm font-semibold truncate">
            {item.term}
          </p>
        </div>

        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label={`Close glossary definition for ${item.term}`}
          style={{
            color: 'var(--reader-muted)',
            borderColor: 'var(--reader-border)',
          }}
          className="p-1 border rounded-sm hover:opacity-80 transition-opacity duration-75 shrink-0"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      <p dir={contentDir} className="mt-2 text-sm leading-relaxed">
        {item.definition}
      </p>

      <p
        style={{ color: 'var(--reader-muted)' }}
        className="mt-2 text-xs leading-relaxed"
      >
        <span
          style={{ color: 'var(--reader-accent)' }}
          className="font-semibold uppercase tracking-[0.04em] mr-1"
        >
          Analogy:
        </span>
        <span dir={contentDir}>{item.analogy}</span>
      </p>
    </div>
  );
}
