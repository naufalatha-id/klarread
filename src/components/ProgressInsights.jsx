import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  Clock,
  Layers,
  Trash2,
} from 'lucide-react';

function formatFocusDuration(seconds) {
  if (!seconds || seconds <= 0) return '0m';
  if (seconds < 60) return '<1m';
  const totalMinutes = Math.floor(seconds / 60);
  if (totalMinutes < 60) return `${totalMinutes}m`;
  const hours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;
  return remainingMinutes > 0 ? `${hours}h ${remainingMinutes}m` : `${hours}h`;
}

function formatSessionTimestamp(isoString) {
  if (!isoString) return '—';
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ProgressInsights({
  history,
  onReturnToWorkspace,
}) {
  const [confirmingClear, setConfirmingClear] = useState(false);

  const {
    sessions,
    totalMaterials,
    averageQuizScore,
    totalFocusSeconds,
    totalFlashcardsReviewed,
    totalFeynmanChecks,
    weakTopics,
    clearHistory,
  } = history;

  const weakestTopic = weakTopics[0] ?? null;

  const kpis = [
    {
      id: 'materials',
      label: 'Materials Simplified',
      value: String(totalMaterials).padStart(2, '0'),
      note: totalMaterials === 1 ? '1 study session logged' : `${totalMaterials} study sessions logged`,
      icon: BookOpenCheck,
    },
    {
      id: 'quiz-avg',
      label: 'Average Quiz Score',
      value: averageQuizScore !== null ? `${averageQuizScore}%` : '—',
      note:
        weakTopics.length > 0
          ? `Across ${weakTopics.reduce((sum, t) => sum + t.quizCount, 0)} completed quizzes`
          : 'Complete a quiz to record',
      icon: BarChart3,
    },
    {
      id: 'focus-time',
      label: 'Focus Time',
      value: formatFocusDuration(totalFocusSeconds),
      note:
        totalFocusSeconds > 0
          ? `${totalFocusSeconds}s active reading time`
          : 'Tracked while studying',
      icon: Clock,
    },
    {
      id: 'flashcards',
      label: 'Flashcards Reviewed',
      value: String(totalFlashcardsReviewed).padStart(2, '0'),
      note:
        totalFeynmanChecks > 0
          ? `Plus ${totalFeynmanChecks} Feynman ${totalFeynmanChecks === 1 ? 'check' : 'checks'}`
          : 'Spaced-repetition self-ratings',
      icon: Layers,
    },
  ];

  function handleConfirmClear() {
    clearHistory();
    setConfirmingClear(false);
  }

  return (
    <section
      id="panel-insights"
      role="tabpanel"
      aria-labelledby="nav-tab-insights"
      className="editorial-enter max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14"
    >
      {/* Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 sm:mb-10">
        <div className="max-w-2xl">
          <p className="text-xs font-medium uppercase tracking-[0.08em] text-[#5A5F66] mb-3 tabular-nums">
            02 / Self-Measurement Hub
          </p>
          <h1 className="font-display text-3xl sm:text-[36px] font-semibold text-[#111214] leading-[1.15] tracking-[-0.02em]">
            Progress &amp; Insights
          </h1>
          <p className="mt-3 text-base text-[#5A5F66] leading-relaxed">
            Private, browser-local analytics for tracking comprehension accuracy, active focus time, and topics requiring review.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {sessions.length > 0 && !confirmingClear && (
            <button
              type="button"
              onClick={() => setConfirmingClear(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#5A5F66] bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm hover:text-[#B91C1C] hover:border-[#B91C1C]/40 transition-colors duration-75"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear History</span>
            </button>
          )}

          {sessions.length > 0 && confirmingClear && (
            <div
              role="group"
              aria-label="Confirm clearing study history"
              className="inline-flex items-center gap-1.5 p-1 bg-[#FFFFFF] border border-[#B91C1C]/50 rounded-sm"
            >
              <button
                type="button"
                onClick={handleConfirmClear}
                className="px-2.5 py-1 text-xs font-medium bg-[#B91C1C] text-[#FFFFFF] rounded-xs hover:bg-[#991B1B] transition-colors duration-75"
              >
                Confirm Clear
              </button>
              <button
                type="button"
                onClick={() => setConfirmingClear(false)}
                className="px-2.5 py-1 text-xs font-medium text-[#5A5F66] hover:text-[#111214] rounded-xs transition-colors duration-75"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onReturnToWorkspace}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#FFFFFF] bg-[#0F766E] rounded-sm hover:bg-[#0D655E] transition-colors duration-75"
          >
            <span>Open Workspace</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* 4-Column Metric Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm divide-y sm:divide-y-0 sm:divide-x divide-[#E2E4E8]">
        {kpis.map((metric) => {
          const Icon = metric.icon;
          return (
            <div key={metric.id} className="p-6 flex flex-col justify-between gap-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-[0.05em] text-[#5A5F66]">
                  {metric.label}
                </span>
                <Icon className="w-4 h-4 text-[#5A5F66]" aria-hidden="true" />
              </div>

              <div>
                <p className="font-display text-3xl font-semibold text-[#111214] tabular-nums tracking-[-0.02em]">
                  {metric.value}
                </p>
                <p className="mt-1.5 text-xs text-[#5A5F66]">{metric.note}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Weak-Topic Alert + Topic Mastery Breakdown */}
      <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weak-Topic Alert Panel */}
        <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm p-6 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#111214]">
              <AlertTriangle
                className={`w-4 h-4 ${
                  weakestTopic && weakestTopic.averageScore < 75
                    ? 'text-[#B45309]'
                    : 'text-[#0F766E]'
                }`}
                aria-hidden="true"
              />
              <span>Weak-Topic Alert</span>
            </div>

            {weakestTopic ? (
              <div className="mt-4">
                <p className="text-xs text-[#5A5F66] uppercase tracking-[0.05em]">
                  Lowest Average Mastery
                </p>
                <h2 className="mt-1 font-display text-xl font-semibold text-[#111214]">
                  {weakestTopic.category}
                </h2>
                <p className="mt-2 text-sm text-[#5A5F66] leading-relaxed">
                  Averaging{' '}
                  <span className="font-semibold text-[#111214] tabular-nums">
                    {weakestTopic.averageScore}%
                  </span>{' '}
                  across{' '}
                  <span className="tabular-nums">
                    {weakestTopic.quizCount}{' '}
                    {weakestTopic.quizCount === 1 ? 'quiz' : 'quizzes'}
                  </span>
                  . Revisit the plain-language summary and prioritized flashcards to close this gap.
                </p>
              </div>
            ) : (
              <div className="mt-4">
                <h2 className="font-display text-lg font-semibold text-[#111214]">
                  No diagnostic data yet
                </h2>
                <p className="mt-2 text-sm text-[#5A5F66] leading-relaxed">
                  Complete at least one quiz in the Study Workspace to identify your lowest-scoring discipline and receive targeted review prompts.
                </p>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#E2E4E8] flex items-center justify-between gap-3">
            <span className="text-xs text-[#5A5F66]">
              {weakestTopic ? 'Priority Review Target' : 'Awaiting first quiz'}
            </span>
            <button
              type="button"
              onClick={onReturnToWorkspace}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] hover:underline"
            >
              <span>Open Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Topic Mastery Bars */}
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm">
          <div className="px-6 py-4 border-b border-[#E2E4E8] flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-[#111214]">
              Topic Mastery Breakdown
            </h2>
            <span className="text-xs text-[#5A5F66]">Ranked lowest to highest</span>
          </div>

          {weakTopics.length > 0 ? (
            <div className="p-6 space-y-4">
              {weakTopics.map((topic) => (
                <div key={topic.category}>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <span className="text-sm font-medium text-[#111214]">
                      {topic.category}
                    </span>
                    <span className="text-xs text-[#5A5F66] tabular-nums">
                      <strong className="font-semibold text-[#111214]">
                        {topic.averageScore}%
                      </strong>{' '}
                      · {topic.quizCount} {topic.quizCount === 1 ? 'quiz' : 'quizzes'}
                    </span>
                  </div>
                  <div
                    role="progressbar"
                    aria-label={`${topic.category} mastery`}
                    aria-valuenow={topic.averageScore}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="h-2.5 w-full bg-[#F4F5F6] border border-[#E2E4E8] rounded-xs overflow-hidden"
                  >
                    <div
                      style={{ width: `${topic.averageScore}%` }}
                      className={`h-full transition-all duration-75 ${
                        topic.averageScore < 60 ? 'bg-[#111214]' : 'bg-[#0F766E]'
                      }`}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center">
              <p className="text-sm font-medium text-[#111214]">
                Topic scores appear after your first completed quiz
              </p>
              <p className="mt-1 text-xs text-[#5A5F66]">
                Each discipline is automatically aggregated and ranked here.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Recent Sessions Ledger */}
      <div className="mt-6 bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E2E4E8] flex items-center justify-between gap-2">
          <h2 className="font-display text-sm font-semibold text-[#111214]">
            Recent Study Sessions
          </h2>
          <span className="text-xs text-[#5A5F66] tabular-nums">
            Stored locally ({sessions.length})
          </span>
        </div>

        {sessions.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-[#111214]">
              No study sessions recorded yet
            </p>
            <p className="mt-1.5 text-xs text-[#5A5F66] max-w-md mx-auto leading-relaxed">
              Load a sample discipline or paste your own lecture notes in the Workspace to begin tracking reading focus, quizzes, and flashcard mastery.
            </p>
            <button
              type="button"
              onClick={onReturnToWorkspace}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#0F766E] text-[#FFFFFF] rounded-sm hover:bg-[#0D655E] transition-colors duration-75"
            >
              <span>Go to Input Hub</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E4E8] bg-[#F4F5F6]/60 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#5A5F66]">
                  <th className="py-3 px-6">Material</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Words</th>
                  <th className="py-3 px-4 text-right">Quiz Score</th>
                  <th className="py-3 px-4 text-right">Feynman</th>
                  <th className="py-3 px-4 text-right">Focus</th>
                  <th className="py-3 px-6 text-right">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E4E8] text-sm">
                {sessions.map((session) => (
                  <tr key={session.id} className="hover:bg-[#F4F5F6]/40">
                    <td className="py-3.5 px-6 font-medium text-[#111214] max-w-[260px] truncate">
                      {session.title}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-xs px-2 py-0.5 border border-[#E2E4E8] bg-[#F4F5F6]/60 text-[#5A5F66] rounded-sm whitespace-nowrap">
                        {session.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-[#5A5F66] tabular-nums">
                      {session.wordCount}
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs font-semibold tabular-nums text-[#111214]">
                      {session.quizScorePct !== null
                        ? `${session.quizScorePct}% (${session.quizCorrect}/${session.quizTotal})`
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-[#5A5F66] tabular-nums">
                      {session.lastFeynmanScorePct !== null
                        ? `${session.lastFeynmanScorePct}%`
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-right text-xs text-[#5A5F66] tabular-nums">
                      {formatFocusDuration(session.focusSeconds)}
                    </td>
                    <td className="py-3.5 px-6 text-right text-xs text-[#5A5F66] tabular-nums whitespace-nowrap">
                      {formatSessionTimestamp(session.updatedAt || session.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
