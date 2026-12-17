import { useEffect, useRef, useState } from 'react';
import { Clock, EyeOff, Pause, Play, RotateCcw, Sparkles, X } from 'lucide-react';

const NAV_TABS = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'insights', label: 'Progress & Insights' },
];

export default function Header({
  activeTab,
  onTabChange,
  onLogoClick,
  pomodoro,
  aiConfigured,
  aiSource = 'proxy',
  sessionMode,
  sessionNotice,
  hasActiveSession,
}) {
  const [timerOpen, setTimerOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);

  const timerContainerRef = useRef(null);
  const statusContainerRef = useRef(null);

  useEffect(() => {
    if (!timerOpen && !statusOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setTimerOpen(false);
        setStatusOpen(false);
      }
    }

    function handlePointerDown(event) {
      const target = event.target;
      if (!target) return;
      if (timerOpen && timerContainerRef.current && !timerContainerRef.current.contains(target)) {
        setTimerOpen(false);
      }
      if (statusOpen && statusContainerRef.current && !statusContainerRef.current.contains(target)) {
        setStatusOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [timerOpen, statusOpen]);

  const isLiveBadge = hasActiveSession ? sessionMode === 'live' : aiConfigured;
  const badgeLabel = hasActiveSession
    ? sessionMode === 'live'
      ? 'Live AI'
      : 'Demo Mode'
    : aiConfigured
    ? 'Live AI'
    : 'Demo Mode';

  return (
    <header className="sticky top-0 z-30 bg-[#FFFFFF] border-b border-[#E2E4E8]">
      <div className="max-w-[1360px] mx-auto px-3 sm:px-6 lg:px-8 flex flex-wrap lg:flex-nowrap lg:h-16 items-center justify-between">
        {/* Left: Minimal Wordmark + Descriptor */}
        <div className="order-1 h-14 lg:h-full flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onLogoClick}
            className="font-display font-bold text-[19px] tracking-[-0.02em] text-[#111214] hover:text-[#0F766E] transition-colors duration-75 rounded-sm whitespace-nowrap shrink-0"
            aria-label="KlarRead home"
          >
            KlarRead.
          </button>
          <span
            aria-hidden="true"
            className="hidden lg:inline-block h-4 w-px bg-[#E2E4E8]"
          />
          <span className="hidden lg:inline-block text-xs font-medium text-[#5A5F66] whitespace-nowrap">
            Inclusive Study Workspace
          </span>
        </div>

        {/* Center Tabs (Row 2 on < lg, Center on lg+) */}
        <nav
          aria-label="Primary navigation"
          className="order-3 w-full lg:order-2 lg:w-auto border-t border-[#E2E4E8] lg:border-t-0 h-11 lg:h-full flex items-stretch justify-center"
        >
          <div
            role="tablist"
            aria-label="Workspace views"
            className="grid grid-cols-2 w-full sm:w-auto sm:flex h-full"
          >
            {NAV_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  id={`nav-tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  aria-controls={`panel-${tab.id}`}
                  onClick={() => onTabChange(tab.id)}
                  className={`relative h-full px-3 sm:px-5 text-xs sm:text-sm font-medium transition-colors duration-75 flex items-center justify-center whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#111214]'
                      : 'text-[#5A5F66] hover:text-[#111214]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0F766E]"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Right: Focus Pomodoro Timer + AI Status Badge */}
        <div className="order-2 lg:order-3 h-14 lg:h-full flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Focus Pomodoro Timer Trigger & Popover */}
          <div ref={timerContainerRef} className="sm:relative">
            <button
              type="button"
              aria-expanded={timerOpen}
              aria-controls="pomodoro-popover"
              onClick={() => {
                setStatusOpen(false);
                setTimerOpen((prev) => !prev);
              }}
              title="Open Focus Pomodoro Timer"
              aria-label={`Focus Pomodoro Timer: ${pomodoro.formattedTime}, ${pomodoro.phase} phase, ${
                pomodoro.isRunning ? 'running' : 'paused'
              }`}
              className={`flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1.5 border rounded-sm transition-colors duration-75 whitespace-nowrap shrink-0 ${
                pomodoro.isRunning
                  ? 'border-[#0F766E] bg-[#0F766E]/[0.06] text-[#111214]'
                  : 'border-[#E2E4E8] bg-[#FFFFFF] text-[#111214] hover:bg-[#F4F5F6]'
              }`}
            >
              <Clock
                className={`w-3.5 h-3.5 shrink-0 ${
                  pomodoro.isRunning ? 'text-[#0F766E]' : 'text-[#5A5F66]'
                }`}
                aria-hidden="true"
              />
              <span className="text-xs font-medium tabular-nums">
                {pomodoro.formattedTime}
              </span>
              <span className="hidden sm:inline text-[11px] text-[#5A5F66] capitalize">
                {pomodoro.phase}
              </span>
            </button>

            {timerOpen && (
              <div
                id="pomodoro-popover"
                role="dialog"
                aria-label="Focus Pomodoro Timer controls"
                className="editorial-enter fixed left-3 right-3 top-[60px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-72 bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm p-4 z-50"
              >
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E4E8]">
                  <span className="text-xs font-semibold uppercase tracking-[0.06em] text-[#111214]">
                    Focus Pomodoro
                  </span>
                  <button
                    type="button"
                    onClick={() => setTimerOpen(false)}
                    aria-label="Close timer popover"
                    className="p-0.5 text-[#5A5F66] hover:text-[#111214] rounded-sm"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                {/* Phase Switcher */}
                <div
                  role="group"
                  aria-label="Timer phase"
                  className="mt-3 grid grid-cols-2 border border-[#E2E4E8] rounded-sm overflow-hidden"
                >
                  <button
                    type="button"
                    aria-pressed={pomodoro.phase === 'focus'}
                    onClick={() => pomodoro.switchPhase('focus')}
                    className={`py-1.5 text-xs font-medium transition-colors duration-75 ${
                      pomodoro.phase === 'focus'
                        ? 'bg-[#0F766E] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] text-[#5A5F66] hover:text-[#111214]'
                    }`}
                  >
                    Focus 25m
                  </button>
                  <button
                    type="button"
                    aria-pressed={pomodoro.phase === 'break'}
                    onClick={() => pomodoro.switchPhase('break')}
                    className={`py-1.5 text-xs font-medium border-l border-[#E2E4E8] transition-colors duration-75 ${
                      pomodoro.phase === 'break'
                        ? 'bg-[#0F766E] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] text-[#5A5F66] hover:text-[#111214]'
                    }`}
                  >
                    Break 5m
                  </button>
                </div>

                {/* Countdown Readout */}
                <div className="my-4 py-3 border border-[#E2E4E8] rounded-sm bg-[#F4F5F6]/50 text-center">
                  <p className="font-display text-3xl font-semibold text-[#111214] tabular-nums tracking-[-0.02em]">
                    {pomodoro.formattedTime}
                  </p>
                  <p className="mt-1 text-[11px] uppercase tracking-[0.06em] text-[#5A5F66]">
                    {pomodoro.isRunning
                      ? `${pomodoro.phase} active`
                      : `${pomodoro.phase} standby`}
                  </p>
                </div>

                {/* Transport Controls */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={pomodoro.toggleRunning}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium bg-[#0F766E] text-[#FFFFFF] rounded-sm hover:bg-[#0D655E] transition-colors duration-75"
                  >
                    {pomodoro.isRunning ? (
                      <>
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Start</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={pomodoro.resetTimer}
                    className="inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium bg-[#FFFFFF] text-[#111214] border border-[#E2E4E8] rounded-sm hover:bg-[#F4F5F6] transition-colors duration-75"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Reset</span>
                  </button>
                </div>

                {/* Dim Distractions Toggle */}
                <button
                  type="button"
                  aria-pressed={pomodoro.dimDistractions}
                  onClick={pomodoro.toggleDimDistractions}
                  className={`mt-3 w-full py-2 px-3 border rounded-sm text-xs font-medium flex items-center justify-between transition-colors duration-75 ${
                    pomodoro.dimDistractions
                      ? 'border-[#0F766E] bg-[#0F766E]/[0.06] text-[#0F766E]'
                      : 'border-[#E2E4E8] bg-[#FFFFFF] text-[#111214] hover:bg-[#F4F5F6]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Dim Distractions</span>
                  </span>
                  <span className="text-[11px] uppercase">
                    {pomodoro.dimDistractions ? 'On' : 'Off'}
                  </span>
                </button>

                {/* Inline Phase Completion Notice */}
                {pomodoro.completionNotice && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="mt-3 p-2.5 border border-[#0F766E] rounded-sm bg-[#0F766E]/[0.05] text-xs text-[#111214] flex items-start justify-between gap-2"
                  >
                    <span>{pomodoro.completionNotice}</span>
                    <button
                      type="button"
                      onClick={pomodoro.dismissNotice}
                      aria-label="Dismiss timer notice"
                      className="text-[#5A5F66] hover:text-[#111214]"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Runtime AI / Demo Mode Status Badge */}
          <div ref={statusContainerRef} className="sm:relative">
            <button
              type="button"
              aria-expanded={statusOpen}
              aria-controls="ai-status-popover"
              onClick={() => {
                setTimerOpen(false);
                setStatusOpen((prev) => !prev);
              }}
              title="Inspect AI engine status"
              aria-label={`Application mode: ${badgeLabel}. Click for details.`}
              className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 border border-[#E2E4E8] rounded-sm bg-[#FFFFFF] hover:bg-[#F4F5F6] transition-colors duration-75 whitespace-nowrap shrink-0"
            >
              <span
                aria-hidden="true"
                className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                  isLiveBadge ? 'bg-[#0F766E]' : 'bg-[#14B8A6]'
                }`}
              />
              <span className="text-xs font-medium text-[#111214] whitespace-nowrap">
                {badgeLabel}
              </span>
            </button>

            {statusOpen && (
              <div
                id="ai-status-popover"
                role="dialog"
                aria-label="AI runtime status"
                className="editorial-enter fixed left-3 right-3 top-[60px] sm:absolute sm:left-auto sm:right-0 sm:top-auto sm:mt-2 sm:w-72 bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm p-4 z-50"
              >
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E2E4E8]">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.06em] text-[#111214]">
                    <Sparkles className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                    <span>Engine Status</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setStatusOpen(false)}
                    aria-label="Close status popover"
                    className="p-0.5 text-[#5A5F66] hover:text-[#111214] rounded-sm"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                <dl className="mt-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#5A5F66]">API Key</dt>
                    <dd className="font-medium text-[#111214]">
                      {aiConfigured
                        ? aiSource === 'direct_dev'
                          ? 'Configured (Local Dev)'
                          : 'Configured (Server Proxy)'
                        : 'Not configured'}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <dt className="text-[#5A5F66]">Active Session</dt>
                    <dd className="font-medium text-[#111214]">
                      {hasActiveSession
                        ? sessionMode === 'live'
                          ? 'Live Gemini AI'
                          : 'Demo Fallback'
                        : 'Input Standby'}
                    </dd>
                  </div>
                </dl>

                {sessionNotice && (
                  <p className="mt-3 pt-2.5 border-t border-[#E2E4E8] text-[11px] leading-relaxed text-[#5A5F66]">
                    {sessionNotice}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
