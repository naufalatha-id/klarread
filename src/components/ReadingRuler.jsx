import { useCallback, useEffect, useRef } from 'react';

export default function ReadingRuler({
  enabled,
  fontSize,
  lineHeight,
  children,
}) {
  const containerRef = useRef(null);
  const bandWrapperRef = useRef(null);
  const rafIdRef = useRef(null);
  const currentYRef = useRef(24);
  const pendingClientYRef = useRef(null);

  const bandHeight = Math.round(fontSize * lineHeight * 1.45);
  const keyboardStep = Math.max(18, Math.round(fontSize * lineHeight));

  const applyBandPosition = useCallback(
    (nextY) => {
      const container = containerRef.current;
      const bandWrapper = bandWrapperRef.current;
      if (!container || !bandWrapper) return;

      const maxY = Math.max(0, container.clientHeight - bandHeight);
      const clampedY = Math.min(maxY, Math.max(0, nextY));
      currentYRef.current = clampedY;
      bandWrapper.style.transform = `translate3d(0, ${clampedY}px, 0)`;
    },
    [bandHeight]
  );

  // Sync ruler position when enabled or typography dimensions change
  useEffect(() => {
    if (!enabled) return;
    applyBandPosition(currentYRef.current);
  }, [enabled, bandHeight, applyBandPosition]);

  // Cancel any scheduled animation frame on unmount or disable
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        window.cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
    };
  }, [enabled]);

  function handleMouseMove(event) {
    if (!enabled) return;
    pendingClientYRef.current = event.clientY;

    if (rafIdRef.current !== null) return;

    rafIdRef.current = window.requestAnimationFrame(() => {
      rafIdRef.current = null;
      const container = containerRef.current;
      if (!container || pendingClientYRef.current === null) return;

      const rect = container.getBoundingClientRect();
      const targetY = pendingClientYRef.current - rect.top - bandHeight / 2;
      applyBandPosition(targetY);
    });
  }

  function handleKeyDown(event) {
    if (!enabled) return;
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      applyBandPosition(currentYRef.current + keyboardStep);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      applyBandPosition(currentYRef.current - keyboardStep);
    }
  }

  return (
    <div
      ref={containerRef}
      tabIndex={enabled ? 0 : undefined}
      onMouseMove={handleMouseMove}
      onKeyDown={handleKeyDown}
      aria-label={
        enabled
          ? 'Reading surface with active Reading Ruler. Use Up and Down arrow keys or move pointer to shift spotlight.'
          : undefined
      }
      className="relative overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--reader-focus-ring)]"
    >
      {children}

      {enabled && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
        >
          <div
            ref={bandWrapperRef}
            style={{
              height: `${bandHeight}px`,
              transform: `translate3d(0, ${currentYRef.current}px, 0)`,
              willChange: 'transform',
            }}
            className="relative w-full"
          >
            {/* Top dim scrim anchored above spotlight band */}
            <div
              style={{ backgroundColor: 'var(--reader-scrim)' }}
              className="absolute bottom-full left-0 right-0 h-[10000px]"
            />

            {/* Clear spotlight reading band */}
            <div
              style={{
                borderTop: '1px solid var(--reader-ruler-line)',
                borderBottom: '1px solid var(--reader-ruler-line)',
              }}
              className="w-full h-full bg-transparent"
            />

            {/* Bottom dim scrim anchored below spotlight band */}
            <div
              style={{ backgroundColor: 'var(--reader-scrim)' }}
              className="absolute top-full left-0 right-0 h-[10000px]"
            />
          </div>
        </div>
      )}
    </div>
  );
}
