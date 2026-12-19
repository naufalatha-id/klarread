import { useEffect, useRef, useState } from 'react';
import { Clock, EyeOff, Pause, Play, RotateCcw, TimerOff, Volume2, X } from 'lucide-react';

const NAV_TABS = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'insights', label: 'Progress & Insights' },
];

export default function Header({
  activeTab,
  onTabChange,
  onLogoClick,
  pomodoro,
  showTimerClock = true,
  onToggleTimerClock,
  timerSoundEnabled = true,
  onToggleTimerSound,
  isStudyingInWorkspace = false,
  aiConfigured = false,
  aiProbed = false,
  sessionMode = 'demo',
  hasActiveSession = false,
}) {
  const [timerOpen, setTimerOpen] = useState(false);
  const timerContainerRef = useRef(null);

  useEffect(() => {
    if (!timerOpen) return undefined;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setTimerOpen(false);
      }
    }

    function handlePointerDown(event) {
      const target = event.target;
      if (!target) return;
      if (timerContainerRef.current && !timerContainerRef.current.contains(target)) {
        setTimerOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [timerOpen]);

  // Hide status badge completely when Cloud AI is connected and active session is not in Demo Mode
  const showDemoBadge =
    (hasActiveSession && sessionMode === 'demo') || (aiProbed && !aiConfigured);

  const timerAriaLabel = showTimerClock
    ? `Focus Pomodoro Timer: ${pomodoro.formattedTime}, ${pomodoro.phase} phase, ${
        pomodoro.isRunning ? 'running' : 'paused'
      }`
    : `Focus Pomodoro Timer: clock hidden, ${pomodoro.phase} phase, ${
        pomodoro.isRunning ? 'running' : 'paused'
      }`;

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

        {/* Right: Focus Pomodoro Timer + Subtle Demo Mode Indicator (only when in Demo Mode) */}
        <div className="order-2 lg:order-3 h-14 lg:h-full flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Focus Pomodoro Timer Trigger & Popover */}
          <div ref={timerContainerRef} className="sm:relative">
            <button
              type="button"
              aria-expanded={timerOpen}
              aria-controls="pomodoro-popover"
              onClick={() => setTimerOpen((prev) => !prev)}
              title="Open Focus Pomodoro Timer"
              aria-label={timerAriaLabel}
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
              {showTimerClock ? (
                <>
                  <span className="text-xs font-medium tabular-nums">
                    {pomodoro.formattedTime}
                  </span>
                  <span className="hidden sm:inline text-[11px] text-[#5A5F66] capitalize">
                    {pomodoro.phase}
                  </span>
                </>
              ) : (
                <span className="text-xs font-medium capitalize">
                  {pomodoro.phase === 'break' ? 'Break' : 'Focus'}
                </span>
              )}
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

                {/* Timer Options */}
                <div className="mt-3 space-y-2">
                  {isStudyingInWorkspace && (
                    <button
                      type="button"
                      aria-pressed={pomodoro.dimDistractions}
                      onClick={pomodoro.toggleDimDistractions}
                      className={`w-full py-2 px-3 border rounded-sm text-left flex items-center justify-between gap-2 transition-colors duration-75 ${
                        pomodoro.dimDistractions
                          ? 'border-[#0F766E] bg-[#0F766E]/[0.06] text-[#0F766E]'
                          : 'border-[#E2E4E8] bg-[#FFFFFF] text-[#111214] hover:bg-[#F4F5F6]'
                      }`}
                    >
                      <span className="flex items-start gap-2 min-w-0">
                        <EyeOff className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                        <span className="min-w-0">
                          <span className="block text-xs font-medium">
                            Dim Study Panel
                          </span>
                          <span className="block text-[11px] text-[#5A5F66] leading-tight mt-0.5">
                            Dims quiz &amp; recall panel while reading
                          </span>
                        </span>
                      </span>
                      <span className="text-[11px] font-medium uppercase shrink-0">
                        {pomodoro.dimDistractions ? 'On' : 'Off'}
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    aria-pressed={!showTimerClock}
                    onClick={onToggleTimerClock}
                    className={`w-full py-2 px-3 border rounded-sm text-left flex items-center justify-between gap-2 transition-colors duration-75 ${
                      !showTimerClock
                        ? 'border-[#0F766E] bg-[#0F766E]/[0.06] text-[#0F766E]'
                        : 'border-[#E2E4E8] bg-[#FFFFFF] text-[#111214] hover:bg-[#F4F5F6]'
                    }`}
                  >
                    <span className="flex items-start gap-2 min-w-0">
                      <TimerOff className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block text-xs font-medium">
                          Hide Clock
                        </span>
                        <span className="block text-[11px] text-[#5A5F66] leading-tight mt-0.5">
                          Hides ticking digits in header
                        </span>
                      </span>
                    </span>
                    <span className="text-[11px] font-medium uppercase shrink-0">
                      {!showTimerClock ? 'On' : 'Off'}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-pressed={timerSoundEnabled}
                    onClick={onToggleTimerSound}
                    className={`w-full py-2 px-3 border rounded-sm text-left flex items-center justify-between gap-2 transition-colors duration-75 ${
                      timerSoundEnabled
                        ? 'border-[#0F766E] bg-[#0F766E]/[0.06] text-[#0F766E]'
                        : 'border-[#E2E4E8] bg-[#FFFFFF] text-[#111214] hover:bg-[#F4F5F6]'
                    }`}
                  >
                    <span className="flex items-start gap-2 min-w-0">
                      <Volume2 className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span className="min-w-0">
                        <span className="block text-xs font-medium">
                          Timer Chime
                        </span>
                        <span className="block text-[11px] text-[#5A5F66] leading-tight mt-0.5">
                          Soft sound when timer ends
                        </span>
                      </span>
                    </span>
                    <span className="text-[11px] font-medium uppercase shrink-0">
                      {timerSoundEnabled ? 'On' : 'Off'}
                    </span>
                  </button>
                </div>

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

          {/* Subtle Demo Mode Indicator (hidden when Cloud AI is active) */}
          {showDemoBadge && (
            <div
              role="status"
              aria-label="Running in Demo Mode"
              className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 border border-[#E2E4E8] rounded-sm bg-[#F4F5F6]/70 whitespace-nowrap shrink-0"
            >
              <span
                aria-hidden="true"
                className="w-1.5 h-1.5 rounded-full bg-[#14B8A6] shrink-0"
              />
              <span className="text-xs font-medium text-[#5A5F66] whitespace-nowrap">
                Demo Mode
              </span>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
