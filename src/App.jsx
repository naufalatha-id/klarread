import { useCallback, useEffect, useState } from 'react';
import Header from './components/Header';
import InputHub from './components/InputHub';
import DualPaneWorkspace from './components/DualPaneWorkspace';
import ProgressInsights from './components/ProgressInsights';
import Footer from './components/Footer';
import { SAMPLE_MATERIALS } from './data/sampleMaterials';
import { usePomodoro } from './hooks/usePomodoro';
import { useReadingPrefs } from './hooks/useReadingPrefs';
import { useStudyHistory } from './hooks/useStudyHistory';
import {
  generateStudyPack,
  isLiveAIConfigured,
  probeLiveAIStatus,
} from './services/geminiService';

export default function App() {
  const [activeTab, setActiveTab] = useState('workspace');
  const [workspaceStage, setWorkspaceStage] = useState('input'); // 'input' | 'study'
  const [inputText, setInputText] = useState('');
  const [selectedSampleId, setSelectedSampleId] = useState(null);
  const [outputLanguage, setOutputLanguage] = useState('en');
  const [activeStudyPack, setActiveStudyPack] = useState(null);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [sessionMode, setSessionMode] = useState('demo');
  const [sessionNotice, setSessionNotice] = useState(null);
  const [dismissedNotice, setDismissedNotice] = useState(false);

  const [aiConfigured, setAiConfigured] = useState(() => isLiveAIConfigured());
  const [aiProbed, setAiProbed] = useState(() => isLiveAIConfigured());

  const { prefs, updatePref, resetPrefs } = useReadingPrefs();
  const history = useStudyHistory();
  const {
    addFocusSeconds,
    recordMaterialSession,
    recordQuizResult,
    recordFlashcardReview,
    recordFeynmanResult,
  } = history;

  useEffect(() => {
    let active = true;
    probeLiveAIStatus().then((status) => {
      if (!active) return;
      const configured = Boolean(status.configured);
      setAiConfigured(configured);
      setAiProbed(true);
      if (!configured) {
        setOutputLanguage('en');
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const isStudyingInWorkspace =
    activeTab === 'workspace' &&
    workspaceStage === 'study' &&
    Boolean(activeStudyPack);

  const pomodoro = usePomodoro({
    activeSessionId,
    isStudyingInWorkspace,
    timerSoundEnabled: prefs.timerSoundEnabled,
    onAddFocusSeconds: addFocusSeconds,
  });

  const handleResetReadingPrefs = useCallback(() => {
    const keepClock = prefs.showTimerClock;
    const keepSound = prefs.timerSoundEnabled;
    resetPrefs();
    if (!keepClock) {
      updatePref('showTimerClock', false);
    }
    if (!keepSound) {
      updatePref('timerSoundEnabled', false);
    }
  }, [prefs.showTimerClock, prefs.timerSoundEnabled, resetPrefs, updatePref]);

  function handleInputChange(nextText) {
    setInputText(nextText);
    const matchingSample = SAMPLE_MATERIALS.find(
      (sample) => sample.rawText === nextText
    );
    setSelectedSampleId(matchingSample ? matchingSample.id : null);
  }

  function handleLoadSample(sample) {
    setInputText(sample.rawText);
    setSelectedSampleId(sample.id);
  }

  function handleClearInput() {
    setInputText('');
    setSelectedSampleId(null);
  }

  async function handleGenerateStudyPack() {
    if (isGenerating) return;
    setIsGenerating(true);

    try {
      const matchedSample = SAMPLE_MATERIALS.find(
        (sample) =>
          sample.id === selectedSampleId ||
          sample.rawText.trim() === inputText.trim()
      );

      const result = await generateStudyPack({
        rawText: inputText,
        sampleId: matchedSample?.id ?? null,
        title: matchedSample?.title,
        category: matchedSample?.discipline,
        language: matchedSample || !aiConfigured ? 'en' : outputLanguage,
      });

      const newSessionId = recordMaterialSession(result.pack, inputText);
      setActiveSessionId(newSessionId);
      setActiveStudyPack(result.pack);
      setSessionMode(result.mode);
      setSessionNotice(result.notice);
      if (result.fallbackReason === 'missing_api_key') {
        setAiConfigured(false);
        setAiProbed(true);
        setOutputLanguage('en');
      }
      setDismissedNotice(false);
      setWorkspaceStage('study');
      setActiveTab('workspace');
    } finally {
      setIsGenerating(false);
    }
  }

  function handleBackToInput() {
    setWorkspaceStage('input');
  }

  function handleLogoClick() {
    setActiveTab('workspace');
    setWorkspaceStage('input');
  }

  const handleQuizComplete = useCallback(
    (correct, total) => {
      if (activeSessionId) {
        recordQuizResult(activeSessionId, correct, total);
      }
    },
    [activeSessionId, recordQuizResult]
  );

  const handleCardReviewed = useCallback(() => {
    if (activeSessionId) {
      recordFlashcardReview(activeSessionId);
    }
  }, [activeSessionId, recordFlashcardReview]);

  const handleFeynmanEvaluated = useCallback(
    (scorePct) => {
      if (activeSessionId) {
        recordFeynmanResult(activeSessionId, scorePct);
      }
    },
    [activeSessionId, recordFeynmanResult]
  );

  return (
    <div
      className={`min-h-screen flex flex-col transition-colors duration-150 text-[#111214] ${
        pomodoro.isFocusDimmed && isStudyingInWorkspace
          ? 'bg-[#E9ECEF]'
          : 'bg-[#F4F5F6]'
      }`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2 focus:bg-[#0F766E] focus:text-[#FFFFFF] focus:text-xs focus:font-medium focus:rounded-sm"
      >
        Skip to main content
      </a>

      <Header
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onLogoClick={handleLogoClick}
        pomodoro={pomodoro}
        showTimerClock={prefs.showTimerClock}
        onToggleTimerClock={() =>
          updatePref('showTimerClock', !prefs.showTimerClock)
        }
        timerSoundEnabled={prefs.timerSoundEnabled}
        onToggleTimerSound={() =>
          updatePref('timerSoundEnabled', !prefs.timerSoundEnabled)
        }
        isStudyingInWorkspace={isStudyingInWorkspace}
        aiConfigured={aiConfigured}
        aiProbed={aiProbed}
        sessionMode={sessionMode}
        hasActiveSession={workspaceStage === 'study' && Boolean(activeStudyPack)}
      />

      <main id="main-content" className="flex-1">
        {activeTab === 'insights' ? (
          <ProgressInsights
            history={history}
            onReturnToWorkspace={() => setActiveTab('workspace')}
          />
        ) : workspaceStage === 'study' && activeStudyPack ? (
          <DualPaneWorkspace
            studyPack={activeStudyPack}
            rawText={inputText}
            prefs={prefs}
            onUpdatePref={updatePref}
            onResetPrefs={handleResetReadingPrefs}
            sessionMode={sessionMode}
            generationNotice={!dismissedNotice ? sessionNotice : null}
            onDismissNotice={() => setDismissedNotice(true)}
            isFocusDimmed={pomodoro.isFocusDimmed}
            onBackToInput={handleBackToInput}
            onQuizComplete={handleQuizComplete}
            onCardReviewed={handleCardReviewed}
            onFeynmanEvaluated={handleFeynmanEvaluated}
          />
        ) : (
          <InputHub
            inputText={inputText}
            selectedSampleId={selectedSampleId}
            outputLanguage={aiConfigured ? outputLanguage : 'en'}
            isGenerating={isGenerating}
            isLiveAvailable={aiConfigured}
            onInputChange={handleInputChange}
            onOutputLanguageChange={setOutputLanguage}
            onLoadSample={handleLoadSample}
            onClear={handleClearInput}
            onGenerate={handleGenerateStudyPack}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
