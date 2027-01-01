"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import AvatarStage, { type AvatarMode } from "@/components/hall/AvatarStage";
import HallBoothProp from "@/components/hall/HallBoothProp";
import HallAdvMessage from "@/components/hall/HallAdvMessage";
import HallChatComposer from "@/components/hall/HallChatComposer";
import HallPhasePill from "@/components/hall/HallPhasePill";
import CurtainTransition from "@/components/hall/CurtainTransition";
import HallAtmosphere from "@/components/hall/HallAtmosphere";
import HallExperienceControls from "@/components/hall/HallExperienceControls";
import HallTitleScreen from "@/components/hall/HallTitleScreen";
import TypewriterDialogue, {
  useTypewriterGate,
} from "@/components/hall/TypewriterDialogue";
import HallDebugPanel, {
  type HallDebugSnapshot,
} from "@/components/hall/HallDebugPanel";
import HallFeedbackButton from "@/components/hall/HallFeedbackButton";
import HallTarotPick from "@/components/hall/HallTarotPick";
import HallTarotTray from "@/components/hall/HallTarotTray";
import { HallPendingAck } from "@/components/hall/HallPendingAck";
import { HallQuickReplyChips } from "@/components/hall/HallQuickReplyChips";
import { HallTesouCapture } from "@/components/hall/HallTesouCapture";
import SpecialistSelect from "@/components/hall/SpecialistSelect";
import type { HallTarotDraw } from "@/lib/hall-tarot-draw";
import {
  DEFAULT_HALL_APPEARANCE,
  hallBrightnessClassName,
  hallShellClassName,
  type HallAppearance,
} from "@/lib/hall-appearance";
import { jumpHallSessionToTurn } from "@/lib/hall-debug";
import {
  HALL_ENTRY_TAROT_OPTIONS,
  HALL_LIGHT_TEMPERAMENT_QUESTIONS,
  HALL_PALM_FEATURE_QUESTIONS,
} from "@/lib/hall-entry";
import {
  DEFAULT_HALL_MOTION_SETTINGS,
  type HallMotionSettings,
} from "@/lib/hall-motion";
import {
  DEFAULT_HALL_BG_SOURCE,
  DEFAULT_HALL_ROSTER_MODE,
  hallShellBgClassName,
  isSpecialistVisibleInRoster,
  listHallSpecialistsForRoster,
  type HallBgSource,
  type HallRosterMode,
} from "@/lib/hall-prototype";
import type { HallPublicSession } from "@/lib/hall-session";
import { hallReadingCompleteCopy } from "@/lib/hall-session-complete";
import {
  hallGreetingLine,
  isHallSpecialistId,
  type HallSpecialistId,
} from "@/lib/hall-specialists";
import type { HallPalmFeatures } from "@/lib/hall-palm";
import {
  createSpeechInputSession,
  isSpeechInputSupported,
} from "@/lib/speech-input";
import { getHallAudioEngine } from "@/lib/hall/audioEngine";
import {
  HALL_BGM_CORRIDOR,
  hallBgmTrackForSpecialist,
} from "@/lib/hall/hall-audio-constants";
import {
  readHallExperiencePrefs,
  writeHallExperiencePrefs,
} from "@/lib/hall/hall-experience-prefs";
import { usePrefersReducedMotion } from "@/lib/hall/use-prefers-reduced-motion";
import { useHallChatScroll } from "@/lib/hall/use-hall-chat-scroll";
import { canUndoHallTurn } from "@/lib/hall/hall-undo-turn";
import { pickInstantBackchannel } from "@/lib/hall/hall-instant-backchannels";
import { canPurchaseExtensionSet } from "@/lib/hall/hall-extension-sets";
import { hallQuickChoicesForPhase } from "@/lib/hall/hall-quick-choices";
import { resolveHallExpressionSlot } from "@/lib/hall/hall-portrait-expressions";
import {
  hallTargetTurns,
  resolveHallConsultationPhase,
} from "@/lib/hall/sessionPhases";
import { getDefaultTtsProvider, prefetchHallTts } from "@/lib/tts";

type EntryForm = {
  birthDate: string;
  birthTime: string;
  birthTimeUnknown: boolean;
  birthPlace: string;
  bloodType: string;
  topic: string;
  lightChoices: Record<string, string>;
  tarotCardNumber: number | null;
  tarotIsReversed: boolean | null;
  tarotDraws: HallTarotDraw[] | null;
  palmFeatures: HallPalmFeatures;
  palmImageBase64: string | null;
  palmImageProvided: boolean;
};

const INITIAL_FORM: EntryForm = {
  birthDate: "",
  birthTime: "",
  birthTimeUnknown: false,
  birthPlace: "",
  bloodType: "",
  topic: "",
  lightChoices: {},
  tarotCardNumber: null,
  tarotIsReversed: null,
  tarotDraws: null,
  palmFeatures: {},
  palmImageBase64: null,
  palmImageProvided: false,
};

function palmDataUrlToBase64(dataUrl: string): string {
  const comma = dataUrl.indexOf(",");
  return comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
}

function HallPageInner() {
  const searchParams = useSearchParams();
  const debugEnabled =
    searchParams.get("debug") === "1" &&
    process.env.NODE_ENV !== "production";
  const skipTitle =
    debugEnabled || searchParams.get("skipTitle") === "1";
  const focusParam = searchParams.get("focus");
  const prefersReducedMotion = usePrefersReducedMotion();

  const [form, setForm] = useState<EntryForm>(INITIAL_FORM);
  const [session, setSession] = useState<HallPublicSession | null>(null);
  const [activeSpecialist, setActiveSpecialist] =
    useState<HallSpecialistId>("sei");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [avatarMode, setAvatarMode] = useState<AvatarMode>("standing");
  const [appearance, setAppearance] = useState<HallAppearance>(
    DEFAULT_HALL_APPEARANCE,
  );
  const [bgSource, setBgSource] = useState<HallBgSource>(DEFAULT_HALL_BG_SOURCE);
  const [rosterMode, setRosterMode] = useState<HallRosterMode>(
    DEFAULT_HALL_ROSTER_MODE,
  );
  const [overrideSystemPrompt, setOverrideSystemPrompt] = useState("");
  const [debugSnapshot, setDebugSnapshot] = useState<HallDebugSnapshot>({
    llmRoute: null,
    latencyMs: null,
    usedPrompt: null,
  });
  const [motionSettings, setMotionSettings] = useState<HallMotionSettings>(
    DEFAULT_HALL_MOTION_SETTINGS,
  );
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [ttsSupported, setTtsSupported] = useState(false);
  const [micSupported, setMicSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const lastSpokenRef = useRef<string | null>(null);
  const ttsRef = useRef(getDefaultTtsProvider());
  const micSessionRef = useRef<ReturnType<typeof createSpeechInputSession>>(null);
  const chatAbortRef = useRef<AbortController | null>(null);
  const micDraftRef = useRef("");
  const curtainDoneRef = useRef<(() => void) | null>(null);
  const readingChimePlayedRef = useRef(false);

  const [hallEntered, setHallEntered] = useState(skipTitle);
  const [curtainActive, setCurtainActive] = useState(false);
  const [audioMuted, setAudioMuted] = useState(false);
  const [effectsReduced, setEffectsReduced] = useState(false);
  const [boothEnterAnim, setBoothEnterAnim] = useState(false);
  const [pendingAck, setPendingAck] = useState<string | null>(null);
  const [resumeUrl, setResumeUrl] = useState<string | null>(null);
  const [resumeBusy, setResumeBusy] = useState(false);
  const resumeHandledRef = useRef(false);

  const visibleSpecialists = useMemo(
    () => listHallSpecialistsForRoster(rosterMode),
    [rosterMode],
  );

  useEffect(() => {
    if (isHallSpecialistId(focusParam)) {
      if (isSpecialistVisibleInRoster(focusParam, rosterMode)) {
        setActiveSpecialist(focusParam);
      }
    }
  }, [focusParam, rosterMode]);

  useEffect(() => {
    if (!isSpecialistVisibleInRoster(activeSpecialist, rosterMode)) {
      setActiveSpecialist(visibleSpecialists[0]?.id ?? "sei");
    }
  }, [activeSpecialist, rosterMode, visibleSpecialists]);


  useEffect(() => {
    setTtsSupported(ttsRef.current.isSupported());
    setMicSupported(isSpeechInputSupported());
    const prefs = readHallExperiencePrefs();
    setAudioMuted(prefs.audioMuted);
    setEffectsReduced(prefs.effectsReduced);
    return () => {
      ttsRef.current.stop();
      micSessionRef.current?.stop();
      micSessionRef.current = null;
      getHallAudioEngine().stopAll();
    };
  }, []);

  useEffect(() => {
    getHallAudioEngine().setMuted(audioMuted);
    writeHallExperiencePrefs({ audioMuted });
  }, [audioMuted]);

  useEffect(() => {
    writeHallExperiencePrefs({ effectsReduced });
  }, [effectsReduced]);

  useEffect(() => {
    getHallAudioEngine().setDucking(Boolean(session) && ttsEnabled && isSpeaking);
  }, [session, ttsEnabled, isSpeaking]);

  useEffect(() => {
    if (!session || audioMuted || !ttsEnabled) return;
    const turns = session.targetTurns ?? hallTargetTurns();
    for (let turn = 0; turn <= 2; turn += 1) {
      const phaseId = resolveHallConsultationPhase({
        turnCount: turn,
        targetTurns: turns,
        readingComplete: false,
      }).id;
      const bc = pickInstantBackchannel(activeSpecialist, {
        turnCount: turn,
        phaseId,
        salt: turn,
      });
      prefetchHallTts(ttsRef.current, bc.script, {
        specialistId: activeSpecialist,
        sessionId: session.id,
      });
    }
  }, [session, activeSpecialist, audioMuted, ttsEnabled]);

  const effectiveMotionSettings = useMemo(
    () =>
      effectsReduced || prefersReducedMotion
        ? { ...motionSettings, enabled: false }
        : motionSettings,
    [effectsReduced, prefersReducedMotion, motionSettings],
  );

  const atmosphereActive =
    hallEntered &&
    !effectsReduced &&
    !prefersReducedMotion &&
    !curtainActive;

  const runCurtain = useCallback(
    (instant: boolean, onDone: () => void) => {
      if (instant) {
        onDone();
        return;
      }
      curtainDoneRef.current = onDone;
      setCurtainActive(true);
      getHallAudioEngine().playSfxKey("curtainOpen");
    },
    [],
  );

  const onCurtainComplete = useCallback(() => {
    setCurtainActive(false);
    const done = curtainDoneRef.current;
    curtainDoneRef.current = null;
    done?.();
  }, []);

  const handleTitleEnter = () => {
    const engine = getHallAudioEngine();
    engine.unlock();
    engine.setMuted(audioMuted);
    runCurtain(prefersReducedMotion || effectsReduced, () => {
      setHallEntered(true);
      engine.crossfadeTo(HALL_BGM_CORRIDOR);
      engine.startNightAmbience();
    });
  };

  useEffect(() => {
    if (!hallEntered || session) return;
    const engine = getHallAudioEngine();
    if (!engine.isUnlocked()) return;
    engine.crossfadeTo(HALL_BGM_CORRIDOR);
    engine.startNightAmbience();
  }, [hallEntered, session]);

  useEffect(() => {
    if (!session) {
      readingChimePlayedRef.current = false;
      return;
    }
    const engine = getHallAudioEngine();
    if (engine.isUnlocked()) {
      engine.crossfadeTo(hallBgmTrackForSpecialist(activeSpecialist));
    }
  }, [session, activeSpecialist]);

  const specialist = useMemo(
    () =>
      visibleSpecialists.find((s) => s.id === activeSpecialist) ??
      visibleSpecialists[0]!,
    [activeSpecialist, visibleSpecialists],
  );

  const turnCount = session?.turnCountBySpecialist[activeSpecialist] ?? 0;
  const targetTurns = session?.targetTurns ?? hallTargetTurns();
  const readingComplete = hallReadingCompleteCopy(turnCount, targetTurns);

  useEffect(() => {
    if (readingComplete && session && !readingChimePlayedRef.current) {
      readingChimePlayedRef.current = true;
      getHallAudioEngine().playSfxKey("crystalChime");
    }
  }, [readingComplete, session]);

  const typewriterAnimate = useTypewriterGate({
    isLatestAssistant: true,
    effectsReduced,
    prefersReducedMotion,
  });

  const bgScene = session ? "booth" : "entry";
  const shellClass = [
    hallShellClassName(
      appearance,
      hallShellBgClassName(bgSource, bgScene, appearance.bgTone),
    ),
    session ? "hall-shell--session hall-shell--booth-wide" : "",
  ]
    .filter(Boolean)
    .join(" ");

  const buildEntryPayload = useCallback(
    (
      specialistId: HallSpecialistId,
      nextForm: EntryForm,
    ): Record<string, unknown> => {
      const base = {
        activeSpecialist: specialistId,
        topic: nextForm.topic,
      };
      switch (specialistId) {
        case "sei":
          return {
            ...base,
            birthDate: nextForm.birthDate,
            birthTime: nextForm.birthTimeUnknown
              ? undefined
              : nextForm.birthTime || undefined,
            birthTimeUnknown: nextForm.birthTimeUnknown || undefined,
            birthPlace: nextForm.birthPlace.trim() || undefined,
          };
        case "dou":
          return {
            ...base,
            birthDate: nextForm.birthDate,
            bloodType: nextForm.bloodType,
            birthTime: nextForm.birthTimeUnknown
              ? undefined
              : nextForm.birthTime || undefined,
            birthTimeUnknown: nextForm.birthTimeUnknown || undefined,
            birthPlace: nextForm.birthPlace.trim() || undefined,
          };
        case "michi":
          return {
            ...base,
            birthDate: nextForm.birthDate,
            lightChoices: nextForm.lightChoices,
          };
        case "you":
          return {
            ...base,
            tarotDraws: nextForm.tarotDraws,
            tarotCardNumber: nextForm.tarotCardNumber,
            tarotIsReversed: nextForm.tarotIsReversed,
          };
        case "tesou": {
          const hasFeatures =
            Object.keys(nextForm.palmFeatures).length > 0;
          return {
            ...base,
            palmFeatures: hasFeatures ? nextForm.palmFeatures : undefined,
            palmImageProvided: nextForm.palmImageProvided || undefined,
          };
        }
        default: {
          const _exhaustive: never = specialistId;
          return _exhaustive;
        }
      }
    },
    [],
  );

  const createSession = useCallback(
    async (payload: Record<string, unknown>) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fetch("/api/hall/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "session create failed");
        const engine = getHallAudioEngine();
        if (!engine.isUnlocked()) {
          engine.unlock();
          engine.setMuted(audioMuted);
        }
        const instant = prefersReducedMotion || effectsReduced;
        await new Promise<void>((resolve) => {
          runCurtain(instant, () => {
            setSession(data.session);
            setActiveSpecialist(data.session.activeSpecialist);
            setBoothEnterAnim(!instant);
            engine.playSfxKey("crystalChime");
            engine.crossfadeTo(
              hallBgmTrackForSpecialist(data.session.activeSpecialist),
            );
            resolve();
          });
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "session create failed");
      } finally {
        setBusy(false);
      }
    },
    [audioMuted, effectsReduced, prefersReducedMotion, runCurtain],
  );

  const onSubmitEntry = async (e: FormEvent) => {
    e.preventDefault();
    await createSession({
      ...buildEntryPayload(activeSpecialist, form),
      ...(form.palmImageBase64
        ? { palmImageBase64: form.palmImageBase64 }
        : {}),
    });
  };

  useEffect(() => {
    const token = searchParams.get("resume")?.trim();
    if (
      !token ||
      session ||
      !hallEntered ||
      resumeHandledRef.current ||
      busy
    ) {
      return;
    }
    resumeHandledRef.current = true;
    void (async () => {
      try {
        const res = await fetch(
          `/api/hall/resume?token=${encodeURIComponent(token)}`,
        );
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "resume failed");
        if (isHallSpecialistId(data.specialistId)) {
          setActiveSpecialist(data.specialistId);
        }
        await createSession({
          resumeFromToken: token,
          resumeBootstrap: true,
          activeSpecialist: data.specialistId,
          topic: "前回の続き",
        });
      } catch (e) {
        setError(e instanceof Error ? e.message : "resume failed");
        resumeHandledRef.current = false;
      }
    })();
  }, [searchParams, session, hallEntered, busy, createSession]);

  const sendMessage = async (messageText: string) => {
    if (!session || !messageText.trim() || busy || readingComplete) return;
    chatAbortRef.current?.abort();
    const controller = new AbortController();
    chatAbortRef.current = controller;
    setBusy(true);
    setError(null);
    const phaseId = resolveHallConsultationPhase({
      turnCount,
      targetTurns: session.targetTurns ?? targetTurns,
      readingComplete: false,
    }).id;
    const bc = pickInstantBackchannel(activeSpecialist, {
      turnCount,
      phaseId,
      salt: turnCount,
    });
    setPendingAck(bc.script);
    if (!audioMuted) {
      getHallAudioEngine().playSfxKey("crystalChime");
    }
    const nextPhaseId = resolveHallConsultationPhase({
      turnCount: turnCount + 1,
      targetTurns: session.targetTurns ?? hallTargetTurns(),
      readingComplete: false,
    }).id;
    const nextBc = pickInstantBackchannel(activeSpecialist, {
      turnCount: turnCount + 1,
      phaseId: nextPhaseId,
      salt: turnCount + 1,
    });
    prefetchHallTts(ttsRef.current, nextBc.script, {
      specialistId: activeSpecialist,
      sessionId: session.id,
    });
    void ttsRef.current
      .speak(bc.script, {
        specialistId: activeSpecialist,
        sessionId: session.id,
      })
      .catch(() => undefined);
    try {
      const res = await fetch("/api/hall/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          sessionId: session.id,
          message: messageText.trim(),
          specialistId: activeSpecialist,
          overrideSystemPrompt: overrideSystemPrompt.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "chat failed");
      setSession(data.session);
      setInput("");
      setPendingAck(null);
      lastSpokenRef.current = null;
      setDebugSnapshot({
        llmRoute: data.llmRoute,
        latencyMs: data.latencyMs,
        usedPrompt: data.usedPrompt,
      });
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return;
      setError(e instanceof Error ? e.message : "chat failed");
    } finally {
      if (chatAbortRef.current === controller) {
        chatAbortRef.current = null;
      }
      setBusy(false);
      setPendingAck(null);
    }
  };

  const sendChat = async () => {
    await sendMessage(input);
  };

  const purchaseExtension = async () => {
    if (!session || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/hall/extend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: session.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "extend failed");
      setSession(data.session);
    } catch (e) {
      setError(e instanceof Error ? e.message : "extend failed");
    } finally {
      setBusy(false);
    }
  };

  const createResumeLink = async () => {
    if (!session || resumeBusy) return;
    setResumeBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/hall/resume", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.id,
          specialistId: activeSpecialist,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "resume link failed");
      setResumeUrl(data.resumeUrl);
    } catch (e) {
      setError(e instanceof Error ? e.message : "resume link failed");
    } finally {
      setResumeBusy(false);
    }
  };

  const undoLastTurn = async () => {
    if (!session || busy) return;
    chatAbortRef.current?.abort();
    chatAbortRef.current = null;
    ttsRef.current.stop();
    setIsSpeaking(false);
    lastSpokenRef.current = null;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/hall/undo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: session.id,
          specialistId: activeSpecialist,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "undo failed");
      setSession(data.session);
      setInput(data.restoredUserText ?? "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "undo failed");
    } finally {
      setBusy(false);
    }
  };


  const visibleMessages =
    session?.messages.filter(
      (m) => !m.specialistId || m.specialistId === activeSpecialist,
    ) ?? [];

  const latestAssistantIndex = useMemo(() => {
    for (let i = visibleMessages.length - 1; i >= 0; i -= 1) {
      if (visibleMessages[i]?.role === "assistant") return i;
    }
    return -1;
  }, [visibleMessages]);

  const latestAssistantText = useMemo(() => {
    for (let i = visibleMessages.length - 1; i >= 0; i -= 1) {
      const m = visibleMessages[i];
      if (m?.role === "assistant") return m.content;
    }
    return hallGreetingLine(activeSpecialist, {
      previousSessionSummary: session?.entry?.repeaterHandoff ?? null,
    });
  }, [visibleMessages, activeSpecialist, session?.entry?.repeaterHandoff]);

  useEffect(() => {
    if (!ttsEnabled || !ttsSupported || !session) return;
    if (lastSpokenRef.current === latestAssistantText) return;
    lastSpokenRef.current = latestAssistantText;
    let cancelled = false;
    void ttsRef.current
      .speak(latestAssistantText, {
        specialistId: activeSpecialist,
        sessionId: session.id,
        onStart: () => {
          if (!cancelled) setIsSpeaking(true);
        },
        onEnd: () => {
          if (!cancelled) setIsSpeaking(false);
        },
        onError: () => {
          if (!cancelled) setIsSpeaking(false);
        },
      })
      .catch(() => {
        if (!cancelled) setIsSpeaking(false);
      });
    return () => {
      cancelled = true;
      ttsRef.current.stop();
      setIsSpeaking(false);
    };
  }, [latestAssistantText, ttsEnabled, ttsSupported, session, activeSpecialist]);

  const replayLatestLine = () => {
    if (!ttsSupported) return;
    ttsRef.current.stop();
    setIsSpeaking(false);
    void ttsRef.current
      .speak(latestAssistantText, {
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
        onError: () => setIsSpeaking(false),
      })
      .catch(() => setIsSpeaking(false));
  };

  const stopSpeaking = () => {
    ttsRef.current.stop();
    setIsSpeaking(false);
  };

  const toggleMic = () => {
    if (!micSupported || readingComplete) return;
    if (listening) {
      micSessionRef.current?.stop();
      micSessionRef.current = null;
      setListening(false);
      return;
    }
    // 認識開始時の下書きを固定し、interim は置換、final で確定（重複追記を防ぐ）
    const baseDraft = input;
    micDraftRef.current = baseDraft;
    const sessionMic = createSpeechInputSession({
      onResult: ({ transcript, isFinal }) => {
        const base = micDraftRef.current;
        const joined = transcript
          ? base.trim()
            ? `${base.trim()} ${transcript}`
            : transcript
          : base;
        setInput(joined);
        if (isFinal) {
          micDraftRef.current = joined;
        }
      },
      onEnd: () => {
        micSessionRef.current = null;
        setListening(false);
      },
      onError: () => {
        micSessionRef.current?.stop();
        micSessionRef.current = null;
        setListening(false);
      },
    });
    if (!sessionMic) return;
    micSessionRef.current = sessionMic;
    setListening(true);
    sessionMic.start();
  };

  const consultationPhase = resolveHallConsultationPhase({
    turnCount,
    targetTurns,
    readingComplete: Boolean(readingComplete),
  });
  const quickChoices = hallQuickChoicesForPhase(consultationPhase.id);
  const expressionSlot =
    pendingAck || busy
      ? "serious"
      : resolveHallExpressionSlot({
          specialistId: activeSpecialist,
          phaseId: consultationPhase.id,
          latestAssistantText,
        });
  const undoVisible = canUndoHallTurn({
    session,
    specialistId: activeSpecialist,
    busy: false,
  });
  const { scrollRef: chatScrollRef, endRef: chatEndRef, onScroll: onChatScroll } =
    useHallChatScroll([
      session?.id,
      visibleMessages.length,
      busy,
      latestAssistantText,
      latestAssistantIndex,
    ]);

  const rosterCopy =
    rosterMode === "five"
      ? "星読み・命式・気質・タロット・手相。5 人の AI 占い師が、静かな部屋で話を聴きます。選んだ 1 人と、じっくり 5 往復。"
      : "星読み・命式・気質・タロット。4 人の AI 占い師が、静かな部屋で話を聴きます。選んだ 1 人と、じっくり 5 往復。";

  const summaryHref = session
    ? `/hall/summary?id=${session.id}${debugEnabled ? "&debug=1" : ""}`
    : "/hall/summary";

  return (
    <main className={`${shellClass} relative`}>
      <HallExperienceControls
        audioMuted={audioMuted}
        effectsReduced={effectsReduced}
        onAudioMutedChange={setAudioMuted}
        onEffectsReducedChange={setEffectsReduced}
      />
      <HallAtmosphere active={atmosphereActive} />
      <CurtainTransition
        active={curtainActive}
        onComplete={onCurtainComplete}
      />
      {!hallEntered ? (
        <HallTitleScreen onEnter={handleTitleEnter} />
      ) : null}
      {hallEntered ? (
      <div
        className={`${hallBrightnessClassName(appearance)} ${
          session
            ? "hall-session-layout relative mx-auto w-full max-w-5xl px-3 pb-[env(safe-area-inset-bottom)] pt-3 sm:px-5"
            : "hall-corridor-fade mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6"
        }`}
      >
        {!session ? (
          <header className="hall-soft-rise space-y-2">
            <p className="text-xs tracking-[0.2em] text-[#cbb89a]">ASTREA HALL</p>
            <h1 className="text-3xl font-medium tracking-wide text-[#f7edd8] sm:text-4xl">
              占いの館
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#d7c6aa]">
              {rosterCopy}
            </p>
            <Link
              href="/"
              className="inline-block text-xs text-[#b9a78a] underline"
            >
              既存のアストレア鑑定へ
            </Link>
          </header>
        ) : null}

        {!session ? (
          <form
            onSubmit={onSubmitEntry}
            className="hall-soft-rise hall-panel-veil space-y-5 border border-[#d8c4a4]/25 p-5"
          >
            <h2 className="text-lg text-[#f3e6d0]">館の入口</h2>

            <fieldset className="space-y-3">
              <legend className="text-sm text-[#f3e6d0]">
                今日の占い師を選ぶ
              </legend>
              <SpecialistSelect
                value={activeSpecialist}
                onChange={setActiveSpecialist}
                specialists={visibleSpecialists}
              />
            </fieldset>

            <p className="text-xs text-[#e8c48c]">
              {specialist.shortLabel} の入り口 — {specialist.craft}
            </p>

            {activeSpecialist === "sei" || activeSpecialist === "dou" ? (
              <label className="block space-y-1 text-sm">
                <span>生年月日</span>
                <input
                  required
                  type="date"
                  value={form.birthDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, birthDate: e.target.value }))
                  }
                  className="w-full border border-[#6f5b45] bg-[#120e0c] px-3 py-2"
                />
              </label>
            ) : null}

            {activeSpecialist === "sei" || activeSpecialist === "dou" ? (
              <>
                <label className="flex items-center gap-2 text-sm text-[#d7c6aa]">
                  <input
                    type="checkbox"
                    checked={form.birthTimeUnknown}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        birthTimeUnknown: e.target.checked,
                        birthTime: e.target.checked ? "" : f.birthTime,
                      }))
                    }
                  />
                  出生時刻は不明（正午などに仮置きしません）
                </label>
                {!form.birthTimeUnknown ? (
                  <label className="block space-y-1 text-sm">
                    <span>出生時刻（任意）</span>
                    <input
                      type="time"
                      value={form.birthTime}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          birthTime: e.target.value,
                          birthTimeUnknown: false,
                        }))
                      }
                      className="w-full border border-[#6f5b45] bg-[#120e0c] px-3 py-2"
                    />
                  </label>
                ) : null}
                <label className="block space-y-1 text-sm">
                  <span>出生地（任意）</span>
                  <input
                    value={form.birthPlace}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, birthPlace: e.target.value }))
                    }
                    placeholder="例: 東京都"
                    className="w-full border border-[#6f5b45] bg-[#120e0c] px-3 py-2"
                  />
                </label>
              </>
            ) : null}

            {activeSpecialist === "dou" ? (
              <label className="block space-y-1 text-sm">
                <span>血液型</span>
                <select
                  required
                  value={form.bloodType}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, bloodType: e.target.value }))
                  }
                  className="w-full border border-[#6f5b45] bg-[#120e0c] px-3 py-2"
                >
                  <option value="" disabled>
                    選んでください
                  </option>
                  <option value="A">A</option>
                  <option value="B">B</option>
                  <option value="O">O</option>
                  <option value="AB">AB</option>
                </select>
              </label>
            ) : null}

            {activeSpecialist === "michi" ? (
              <>
              <label className="block space-y-1 text-sm">
                <span>生年月日（数秘術）</span>
                <input
                  required
                  type="date"
                  value={form.birthDate}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, birthDate: e.target.value }))
                  }
                  className="w-full border border-[#6f5b45] bg-[#120e0c] px-3 py-2"
                />
              </label>
              <fieldset className="space-y-3">
                <legend className="text-sm text-[#f3e6d0]">
                  かんたん気質チェック（3問）
                </legend>
                {HALL_LIGHT_TEMPERAMENT_QUESTIONS.map((q) => (
                  <div key={q.id} className="space-y-2">
                    <p className="text-xs text-[#d7c6aa]">{q.prompt}</p>
                    <div className="flex flex-wrap gap-2">
                      {q.choices.map((c) => {
                        const selected = form.lightChoices[q.id] === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                lightChoices: {
                                  ...f.lightChoices,
                                  [q.id]: c.id,
                                },
                              }))
                            }
                            className={`border px-3 py-1.5 text-xs ${
                              selected
                                ? "border-[#e8c48c] bg-[#e8c48c]/15 text-[#f7edd8]"
                                : "border-[#6f5b45] text-[#cbb89a]"
                            }`}
                          >
                            {c.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </fieldset>
              </>
            ) : null}

            {activeSpecialist === "you" ? (
              <fieldset className="space-y-3">
                <legend className="text-sm text-[#f3e6d0]">
                  裏向きのカードを 3 枚めくる
                </legend>
                <HallTarotPick
                  value={
                    form.tarotDraws && form.tarotDraws.length === 3
                      ? {
                          tarotDraws: form.tarotDraws,
                          tarotCardNumber: form.tarotDraws[0]!.cardNumber,
                          tarotIsReversed: form.tarotDraws[0]!.isReversed,
                        }
                      : null
                  }
                  onChange={(next) =>
                    setForm((f) => ({
                      ...f,
                      tarotDraws: next.tarotDraws,
                      tarotCardNumber: next.tarotCardNumber,
                      tarotIsReversed: next.tarotIsReversed,
                    }))
                  }
                />
              </fieldset>
            ) : null}

            {activeSpecialist === "tesou" ? (
              <fieldset className="space-y-3">
                <legend className="text-sm text-[#f3e6d0]">
                  手の印象を 3 つ選ぶ
                </legend>
                {HALL_PALM_FEATURE_QUESTIONS.map((q) => (
                  <div key={q.id} className="space-y-2">
                    <p className="text-xs text-[#d7c6aa]">{q.prompt}</p>
                    <div className="flex flex-wrap gap-2">
                      {q.choices.map((c) => {
                        const selected = form.palmFeatures[q.id] === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() =>
                              setForm((f) => ({
                                ...f,
                                palmFeatures: {
                                  ...f.palmFeatures,
                                  [q.id]: c.id,
                                },
                              }))
                            }
                            className={`border px-3 py-1.5 text-xs ${
                              selected
                                ? "border-[#e8c48c] bg-[#e8c48c]/15 text-[#f7edd8]"
                                : "border-[#6f5b45] text-[#cbb89a]"
                            }`}
                          >
                            {c.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <HallTesouCapture
                  disabled={busy}
                  onHints={(_, image) => {
                    setForm((f) => ({
                      ...f,
                      palmImageProvided: Boolean(image),
                      palmImageBase64: image
                        ? palmDataUrlToBase64(image.dataUrl)
                        : null,
                    }));
                  }}
                />
              </fieldset>
            ) : null}

            <label className="block space-y-1 text-sm">
              <span>相談テーマ</span>
              <input
                required
                value={form.topic}
                onChange={(e) =>
                  setForm((f) => ({ ...f, topic: e.target.value }))
                }
                placeholder="例: 人間関係、お金、目標、人生の意義"
                className="w-full border border-[#6f5b45] bg-[#120e0c] px-3 py-2"
              />
            </label>

            <button
              type="submit"
              disabled={
                busy ||
                (activeSpecialist === "you" &&
                  !(form.tarotDraws && form.tarotDraws.length === 3)) ||
                (activeSpecialist === "tesou" &&
                  Object.keys(form.palmFeatures).length === 0 &&
                  !form.palmImageProvided)
              }
              className="hall-btn bg-[#e8c48c] px-4 py-2 text-sm text-[#1b1410]"
            >
              {busy ? "準備しています…" : "館に入る"}
            </button>
          </form>
        ) : (
          <div
            className={`hall-adv-stage hall-session-stage min-h-0 flex-1 ${
              boothEnterAnim ? "hall-booth-enter" : ""
            } ${pendingAck ? "hall-booth-kime" : ""}`}
            onAnimationEnd={() => setBoothEnterAnim(false)}
          >
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 pb-2">
              <div className="min-w-0">
                <h2 className="truncate text-sm text-[#f3e6d0] sm:text-base">
                  {specialist.name}
                </h2>
                <p className="truncate text-[11px] text-[#e8c48c]">
                  {specialist.craft} ／ テーマ: {session.topic}
                </p>
                <HallPhasePill
                  turnCount={turnCount}
                  targetTurns={targetTurns}
                  readingComplete={Boolean(readingComplete)}
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {debugEnabled ? (
                  <p
                    className="rounded-sm border border-[#e8c48c]/25 bg-black/25 px-2 py-1 text-[11px] tracking-[0.14em] text-[#e8dcc8]"
                    aria-label="対話の進行（デバッグ）"
                  >
                    {Math.min(Math.max(turnCount, 0), 5)}/5
                  </p>
                ) : null}
                <button
                  type="button"
                  className={`hall-btn border px-3 text-[11px] ${
                    ttsEnabled
                      ? "border-[#e8c48c] bg-[#e8c48c]/15 text-[#f7edd8]"
                      : "border-[#6f5b45] text-[#cbb89a]"
                  }`}
                  onClick={() => {
                    if (ttsEnabled) {
                      stopSpeaking();
                      setTtsEnabled(false);
                    } else {
                      setTtsEnabled(true);
                    }
                  }}
                  disabled={!ttsSupported}
                >
                  音声 {ttsEnabled ? "ON" : "OFF"}
                </button>
                <button
                  type="button"
                  className="hall-btn border border-[#6f5b45] px-3 text-[11px] text-[#cbb89a]"
                  onClick={isSpeaking ? stopSpeaking : replayLatestLine}
                  disabled={!ttsSupported}
                >
                  {isSpeaking ? "停止" : "再生"}
                </button>
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
              <div className="relative min-h-0 flex-1">
                <AvatarStage
                  mode={avatarMode}
                  name={specialist.name}
                  specialistId={activeSpecialist}
                  portraitSize={appearance.portraitSize}
                  portraitVisible={appearance.portraitVisible}
                  onModeChange={debugEnabled ? setAvatarMode : undefined}
                  isSpeaking={isSpeaking}
                  motionSettings={effectiveMotionSettings}
                  expressionSlot={expressionSlot}
                  immersive
                />
                <HallBoothProp specialistId={activeSpecialist} />
                {activeSpecialist === "you" &&
                session.entry?.tarotDraws &&
                session.entry.tarotDraws.length === 3 ? (
                  <div className="pointer-events-none absolute inset-x-0 bottom-2 z-[5] px-2">
                    <HallTarotTray
                      draws={session.entry.tarotDraws}
                      turnCount={turnCount}
                      latestAssistantText={latestAssistantText}
                    />
                  </div>
                ) : null}
              </div>

              <section className="hall-adv-textbox hall-session-chat relative z-10 px-3 py-2 sm:px-3">
                <div
                  ref={chatScrollRef}
                  onScroll={onChatScroll}
                  className="hall-session-messages space-y-3.5 px-0.5 pr-1"
                >
                  {visibleMessages.length === 0 ? (
                    typewriterAnimate && !busy ? (
                      <TypewriterDialogue
                        content={hallGreetingLine(activeSpecialist, {
                          previousSessionSummary:
                            session?.entry?.repeaterHandoff ?? null,
                        })}
                        animate
                      />
                    ) : (
                      <HallAdvMessage
                        role="assistant"
                        content={hallGreetingLine(activeSpecialist, {
                          previousSessionSummary:
                            session?.entry?.repeaterHandoff ?? null,
                        })}
                      />
                    )
                  ) : (
                    visibleMessages.map((m, i) => {
                      const isUser = m.role === "user";
                      if (
                        !isUser &&
                        i === latestAssistantIndex &&
                        typewriterAnimate &&
                        !busy
                      ) {
                        return (
                          <TypewriterDialogue
                            key={`${m.role}-${i}`}
                            content={m.content}
                            animate
                          />
                        );
                      }
                      return (
                        <HallAdvMessage
                          key={`${m.role}-${i}`}
                          role={isUser ? "user" : "assistant"}
                          content={m.content}
                        />
                      );
                    })
                  )}
                  {pendingAck ? (
                    <HallPendingAck text={pendingAck} craftFlash={!effectsReduced} />
                  ) : busy ? (
                    <p className="text-xs text-[#cbb89a]">占い師が考えています…</p>
                  ) : null}
                  <div ref={chatEndRef} />
                </div>

                {readingComplete ? (
                  <div className="mt-3 space-y-2 border-t border-[#e8c48c]/30 pt-3">
                    <p className="text-sm font-medium tracking-wide text-[#f7edd8]">
                      {readingComplete.title}
                    </p>
                    <p className="text-xs leading-relaxed text-[#d7c6aa]">
                      {readingComplete.body}
                    </p>
                    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                      <Link
                        href={summaryHref}
                        className="hall-btn inline-flex items-center justify-center border border-[#e8c48c] bg-[#e8c48c] px-4 text-sm text-[#1b1410]"
                      >
                        {readingComplete.summaryCta}
                      </Link>
                      {session &&
                      canPurchaseExtensionSet(
                        session.entry?.extensionSets ?? 0,
                      ) ? (
                        <button
                          type="button"
                          className="hall-btn border border-[#6f5b45] px-4 text-sm text-[#e8dcc8]"
                          disabled={busy}
                          onClick={() => void purchaseExtension()}
                        >
                          もう少し深く占う（延長 +1 セット）
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="hall-btn border border-[#6f5b45] px-4 text-sm text-[#cbb89a]"
                        disabled={resumeBusy}
                        onClick={() => void createResumeLink()}
                      >
                        再訪リンクを発行
                      </button>
                    </div>
                    {resumeUrl ? (
                      <p className="break-all text-[11px] text-[#b9a78a]">
                        再訪リンク（暗号化トークン付き）: {resumeUrl}
                      </p>
                    ) : null}
                    {debugEnabled ? (
                      <button
                        type="button"
                        className="hall-btn ml-2 border border-[#6f5b45] px-3 text-[11px] text-[#cbb89a]"
                        onClick={() =>
                          setSession((prev) =>
                            prev
                              ? jumpHallSessionToTurn(prev, activeSpecialist, 1)
                              : prev,
                          )
                        }
                      >
                        debug: 1往復へ戻す
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <>
                    <HallQuickReplyChips
                      choices={quickChoices}
                      disabled={busy}
                      onPick={(choice) => void sendMessage(choice.message)}
                    />
                    <HallChatComposer
                    value={input}
                    onChange={setInput}
                    onSend={() => void sendChat()}
                    busy={busy}
                    listening={listening}
                    micSupported={micSupported}
                    onToggleMic={toggleMic}
                    undoVisible={undoVisible || busy}
                    undoDisabled={!undoVisible}
                    onUndo={() => void undoLastTurn()}
                  />
                  </>
                )}
              </section>
            </div>
          </div>
        )}

        {error ? (
          <p className="shrink-0 text-sm text-[#e7b0a0]">{error}</p>
        ) : null}

        {debugEnabled ? (
          <div
            className={
              session
                ? "pointer-events-auto absolute inset-x-0 bottom-0 z-30 max-h-[38vh] overflow-y-auto bg-[#120e0c]/95 px-3 pb-3"
                : "mt-6"
            }
          >
            <HallDebugPanel
              enabled={debugEnabled}
              session={session}
              activeSpecialist={activeSpecialist}
              specialists={visibleSpecialists}
              avatarMode={avatarMode}
              appearance={appearance}
              bgSource={bgSource}
              rosterMode={rosterMode}
              currentTurn={turnCount}
              overrideSystemPrompt={overrideSystemPrompt}
              debugSnapshot={debugSnapshot}
              motionSettings={motionSettings}
              ttsEnabled={ttsEnabled}
              isSpeaking={isSpeaking}
              onSpecialistChange={setActiveSpecialist}
              onAvatarModeChange={setAvatarMode}
              onAppearanceChange={setAppearance}
              onBgSourceChange={setBgSource}
              onRosterModeChange={setRosterMode}
              onMotionSettingsChange={setMotionSettings}
              onTtsEnabledChange={setTtsEnabled}
              onJumpTurn={(turns) => {
                setSession((prev) =>
                  prev
                    ? jumpHallSessionToTurn(prev, activeSpecialist, turns)
                    : prev,
                );
              }}
              onOverrideSystemPromptChange={setOverrideSystemPrompt}
              onApplyPreset={(preset) => {
                const deck = HALL_ENTRY_TAROT_OPTIONS;
                const tarotDraws: HallTarotDraw[] = [
                  {
                    slot: "air",
                    cardNumber: deck[0]!.number,
                    cardName: deck[0]!.name,
                    isReversed: false,
                  },
                  {
                    slot: "hook",
                    cardNumber: deck[1]!.number,
                    cardName: deck[1]!.name,
                    isReversed: true,
                  },
                  {
                    slot: "key",
                    cardNumber: deck[2]!.number,
                    cardName: deck[2]!.name,
                    isReversed: false,
                  },
                ];
                const nextForm: EntryForm = {
                  ...INITIAL_FORM,
                  birthDate: preset.birthDate,
                  bloodType: preset.bloodType,
                  topic: preset.topic,
                  lightChoices: {
                    pace: "c",
                    order: "c",
                    feel: "c",
                  },
                  tarotDraws,
                  tarotCardNumber: tarotDraws[0]!.cardNumber,
                  tarotIsReversed: tarotDraws[0]!.isReversed,
                  palmFeatures: {
                    life: "clear",
                    head: "curve",
                    heart: "up",
                  },
                };
                setForm(nextForm);
                void createSession(buildEntryPayload(activeSpecialist, nextForm));
              }}
              onBigFiveSliderChange={(trait, value) => {
                setSession((prev) =>
                  prev
                    ? { ...prev, bigFive: { ...prev.bigFive, [trait]: value } }
                    : prev,
                );
              }}
            />
          </div>
        ) : null}
      </div>
      ) : null}
      {hallEntered && !session ? (
        <HallFeedbackButton
          specialistLabel={specialist.shortLabel}
          turnCount={turnCount}
          pagePath="/hall"
        />
      ) : null}
    </main>
  );
}

export default function HallPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#1b1612] p-8 text-[#f2e8d8]">
          館を準備しています…
        </main>
      }
    >
      <HallPageInner />
    </Suspense>
  );
}
