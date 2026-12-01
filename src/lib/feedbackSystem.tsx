import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

export type SoundCue =
  | 'click'
  | 'nav'
  | 'correct'
  | 'incorrect'
  | 'xp'
  | 'rankUp'
  | 'certificate'
  | 'notification'
  | 'toolLatch'
  | 'inspectScan'
  | 'repairComplete';

export type MotionPreference = 'system' | 'reduced' | 'full';

interface FeedbackPrefs {
  soundEnabled: boolean;
  soundVolume: number; // 0..1
  motionPreference: MotionPreference;
}

const STORAGE_KEY = 'aerolearn_feedback_prefs_v1';

const DEFAULT_PREFS: FeedbackPrefs = {
  soundEnabled: true,
  soundVolume: 0.45,
  motionPreference: 'system',
};

function loadPrefs(): FeedbackPrefs {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<FeedbackPrefs>;
    return {
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : DEFAULT_PREFS.soundEnabled,
      soundVolume:
        typeof parsed.soundVolume === 'number'
          ? Math.max(0, Math.min(1, parsed.soundVolume))
          : DEFAULT_PREFS.soundVolume,
      motionPreference:
        parsed.motionPreference === 'reduced' ||
        parsed.motionPreference === 'full' ||
        parsed.motionPreference === 'system'
          ? parsed.motionPreference
          : 'system',
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

interface FeedbackContextValue {
  soundEnabled: boolean;
  soundVolume: number;
  motionPreference: MotionPreference;
  shouldReduceMotion: boolean;
  toggleSound: () => void;
  setSoundEnabled: (enabled: boolean) => void;
  setSoundVolume: (volume: number) => void;
  setMotionPreference: (pref: MotionPreference) => void;
  playSound: (cue: SoundCue) => void;
}

const FeedbackContext = createContext<FeedbackContextValue>({
  soundEnabled: true,
  soundVolume: 0.45,
  motionPreference: 'system',
  shouldReduceMotion: false,
  toggleSound: () => {},
  setSoundEnabled: () => {},
  setSoundVolume: () => {},
  setMotionPreference: () => {},
  playSound: () => {},
});

export const FeedbackProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [prefs, setPrefs] = useState<FeedbackPrefs>(() => loadPrefs());
  const [systemReduced, setSystemReduced] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const unlockedRef = useRef(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage errors
    }
  }, [prefs]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setSystemReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setSystemReduced(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  const ensureAudioContext = useCallback(() => {
    if (typeof window === 'undefined') return null;
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current.state === 'suspended') {
      void audioCtxRef.current.resume().catch(() => {});
    }
    return audioCtxRef.current;
  }, []);

  // Unlock Web Audio cleanly on the very first user gesture (no autoplay)
  useEffect(() => {
    const handleUnlock = () => {
      unlockedRef.current = true;
      if (prefs.soundEnabled) {
        ensureAudioContext();
      }
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, [ensureAudioContext, prefs.soundEnabled]);

  const scheduleTone = useCallback(
    (
      ctx: AudioContext,
      freq: number,
      startOffset: number,
      duration: number,
      type: OscillatorType = 'sine',
      gainScale = 1
    ) => {
      const now = ctx.currentTime + startOffset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const peakGain = Math.max(0.001, Math.min(0.28, prefs.soundVolume * 0.22 * gainScale));
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },
    [prefs.soundVolume]
  );

  const playSound = useCallback(
    (cue: SoundCue) => {
      if (!prefs.soundEnabled || prefs.soundVolume <= 0.01 || !unlockedRef.current) return;
      const ctx = ensureAudioContext();
      if (!ctx) return;

      switch (cue) {
        case 'click':
          scheduleTone(ctx, 640, 0, 0.045, 'triangle', 0.45);
          break;
        case 'nav':
          scheduleTone(ctx, 520, 0, 0.055, 'sine', 0.4);
          scheduleTone(ctx, 760, 0.035, 0.06, 'sine', 0.35);
          break;
        case 'correct':
          scheduleTone(ctx, 523.25, 0, 0.09, 'sine', 0.8);
          scheduleTone(ctx, 659.25, 0.075, 0.11, 'sine', 0.85);
          scheduleTone(ctx, 783.99, 0.15, 0.16, 'triangle', 0.8);
          break;
        case 'incorrect':
          scheduleTone(ctx, 250, 0, 0.12, 'sawtooth', 0.45);
          scheduleTone(ctx, 196, 0.1, 0.16, 'sawtooth', 0.4);
          break;
        case 'xp':
          scheduleTone(ctx, 587.33, 0, 0.08, 'sine', 0.7);
          scheduleTone(ctx, 880, 0.065, 0.14, 'triangle', 0.75);
          break;
        case 'rankUp':
        case 'certificate':
          scheduleTone(ctx, 523.25, 0, 0.12, 'triangle', 0.85);
          scheduleTone(ctx, 659.25, 0.09, 0.12, 'triangle', 0.85);
          scheduleTone(ctx, 783.99, 0.18, 0.15, 'triangle', 0.9);
          scheduleTone(ctx, 1046.5, 0.28, 0.28, 'sine', 0.95);
          break;
        case 'notification':
          scheduleTone(ctx, 740, 0, 0.08, 'sine', 0.55);
          scheduleTone(ctx, 987.77, 0.07, 0.12, 'sine', 0.55);
          break;
        case 'toolLatch':
          scheduleTone(ctx, 320, 0, 0.04, 'square', 0.4);
          scheduleTone(ctx, 480, 0.035, 0.05, 'triangle', 0.55);
          break;
        case 'inspectScan':
          scheduleTone(ctx, 880, 0, 0.07, 'sine', 0.45);
          scheduleTone(ctx, 1174.66, 0.06, 0.09, 'sine', 0.4);
          break;
        case 'repairComplete':
          scheduleTone(ctx, 440, 0, 0.09, 'triangle', 0.75);
          scheduleTone(ctx, 554.37, 0.08, 0.09, 'triangle', 0.8);
          scheduleTone(ctx, 659.25, 0.16, 0.18, 'sine', 0.85);
          break;
      }
    },
    [ensureAudioContext, prefs.soundEnabled, prefs.soundVolume, scheduleTone]
  );

  const toggleSound = useCallback(() => {
    setPrefs((p) => ({ ...p, soundEnabled: !p.soundEnabled }));
  }, []);

  const setSoundEnabled = useCallback((enabled: boolean) => {
    setPrefs((p) => ({ ...p, soundEnabled: enabled }));
  }, []);

  const setSoundVolume = useCallback((volume: number) => {
    setPrefs((p) => ({ ...p, soundVolume: Math.max(0, Math.min(1, volume)) }));
  }, []);

  const setMotionPreference = useCallback((motionPreference: MotionPreference) => {
    setPrefs((p) => ({ ...p, motionPreference }));
  }, []);

  const shouldReduceMotion =
    prefs.motionPreference === 'reduced' ||
    (prefs.motionPreference === 'system' && systemReduced);

  const value = useMemo<FeedbackContextValue>(
    () => ({
      soundEnabled: prefs.soundEnabled,
      soundVolume: prefs.soundVolume,
      motionPreference: prefs.motionPreference,
      shouldReduceMotion,
      toggleSound,
      setSoundEnabled,
      setSoundVolume,
      setMotionPreference,
      playSound,
    }),
    [
      prefs.soundEnabled,
      prefs.soundVolume,
      prefs.motionPreference,
      shouldReduceMotion,
      toggleSound,
      setSoundEnabled,
      setSoundVolume,
      setMotionPreference,
      playSound,
    ]
  );

  return <FeedbackContext.Provider value={value}>{children}</FeedbackContext.Provider>;
};

export function useFeedback() {
  return useContext(FeedbackContext);
}
