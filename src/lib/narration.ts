import { useCallback, useEffect, useRef, useState } from 'react';
import type { NarrationCue } from './sceneTypes';

interface AudioManifestEntry {
  clipId: string;
  durationSec: number;
  cues: { startSec: number; endSec: number }[];
}

let manifestPromise: Promise<Record<string, AudioManifestEntry>> | null = null;
let manifestCache: Record<string, AudioManifestEntry> | null = null;

function loadAudioManifest(): Promise<Record<string, AudioManifestEntry>> {
  if (manifestCache) return Promise.resolve(manifestCache);
  if (!manifestPromise && typeof window !== 'undefined') {
    manifestPromise = fetch('/audio/manifest.json')
      .then((res) => (res.ok ? res.json() : {}))
      .then((data) => {
        manifestCache = data as Record<string, AudioManifestEntry>;
        return manifestCache;
      })
      .catch(() => ({}));
  }
  return manifestPromise ?? Promise.resolve({});
}

function getClipIdFromSrc(src?: string): string | null {
  if (!src) return null;
  const match = src.match(/\/audio\/([^/.]+)\.mp3$/);
  return match ? match[1] : null;
}

export interface NarrationState {
  listeningEnabled: boolean; // Chapter-level listening preference preserved across steps
  isPlaying: boolean;
  isPaused: boolean;
  soundOn: boolean;
  rate: number;
  currentCueIndex: number;
  activeCue: NarrationCue | null;
  hasPreproducedAudio: boolean;
}

interface UseNarrationOptions {
  audioSrc?: string;
  nextAudioSrc?: string;
  cues: NarrationCue[];
  onClipEnded?: () => void;
}

/**
 * Pre-produced audio narration controller with:
 * - One continuous MP3 take per scene + pre-buffering of the next scene
 * - Timestamp-synchronized actor/arrow cue highlighting
 * - Preserved chapter-level listening preference across steps
 * - Seamless sound-off timed transcript fallback using the exact same cue timings
 */
export function useNarration({
  audioSrc,
  nextAudioSrc,
  cues,
  onClipEnded,
}: UseNarrationOptions) {
  const [listeningEnabled, setListeningEnabled] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [rate, setRate] = useState(1);
  const [currentCueIndex, setCurrentCueIndex] = useState(0);
  const [manifestData, setManifestData] = useState<
    Record<string, AudioManifestEntry>
  >(() => manifestCache ?? {});

  useEffect(() => {
    let active = true;
    loadAudioManifest().then((data) => {
      if (active) setManifestData(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const resolvedCues = (() => {
    const clipId = getClipIdFromSrc(audioSrc);
    const entry = clipId ? manifestData[clipId] : undefined;
    if (!entry) return cues;
    return cues.map((cue, idx) => {
      const bounds = entry.cues[idx];
      if (!bounds) return cue;
      return {
        ...cue,
        startSec: cue.startSec ?? bounds.startSec,
        endSec: cue.endSec ?? bounds.endSec,
        durationMs: Math.round((bounds.endSec - bounds.startSec) * 1000),
      };
    });
  })();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const preloadRef = useRef<HTMLAudioElement | null>(null);
  const silentTimerRef = useRef<number | null>(null);
  const runIdRef = useRef(0);

  const cuesRef = useRef(resolvedCues);
  const soundOnRef = useRef(soundOn);
  const rateRef = useRef(rate);
  const onClipEndedRef = useRef(onClipEnded);
  const audioSrcRef = useRef(audioSrc);

  cuesRef.current = resolvedCues;
  soundOnRef.current = soundOn;
  rateRef.current = rate;
  onClipEndedRef.current = onClipEnded;
  audioSrcRef.current = audioSrc;

  // Pre-buffer next scene's audio while current scene plays
  useEffect(() => {
    if (typeof window === 'undefined' || !nextAudioSrc) return;
    if (!preloadRef.current) {
      preloadRef.current = new Audio();
    }
    preloadRef.current.preload = 'auto';
    if (preloadRef.current.src !== new URL(nextAudioSrc, window.location.href).href) {
      preloadRef.current.src = nextAudioSrc;
      preloadRef.current.load();
    }
  }, [nextAudioSrc]);

  const stopTransport = useCallback(() => {
    runIdRef.current += 1;
    if (silentTimerRef.current !== null) {
      window.clearTimeout(silentTimerRef.current);
      silentTimerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.onended = null;
      audioRef.current.ontimeupdate = null;
      audioRef.current.onerror = null;
    }
  }, []);

  const runSilentCuesFrom = useCallback((startIndex: number, runId: number) => {
    if (runId !== runIdRef.current) return;
    const list = cuesRef.current;
    if (!list.length || startIndex >= list.length) {
      setIsPlaying(false);
      setIsPaused(false);
      onClipEndedRef.current?.();
      return;
    }
    setCurrentCueIndex(startIndex);
    setIsPlaying(true);
    setIsPaused(false);

    const cue = list[startIndex];
    const baseMs =
      cue.startSec !== undefined && cue.endSec !== undefined
        ? Math.max(900, (cue.endSec - cue.startSec) * 1000)
        : cue.durationMs;
    const scaledMs = Math.max(800, Math.round(baseMs / rateRef.current));

    silentTimerRef.current = window.setTimeout(() => {
      runSilentCuesFrom(startIndex + 1, runId);
    }, scaledMs);
  }, []);

  const playFromCue = useCallback(
    (cueIndex = 0, enableChapterListening = true) => {
      const list = cuesRef.current;
      if (!list.length && !audioSrcRef.current) return;

      if (enableChapterListening) {
        setListeningEnabled(true);
      }

      stopTransport();
      const runId = ++runIdRef.current;
      setCurrentCueIndex(cueIndex);
      setIsPlaying(true);
      setIsPaused(false);

      const src = audioSrcRef.current;
      if (typeof window !== 'undefined' && src && soundOnRef.current) {
        if (!audioRef.current) {
          audioRef.current = new Audio();
        }
        const el = audioRef.current;
        const targetUrl = new URL(src, window.location.href).href;
        if (el.src !== targetUrl) {
          el.src = src;
        }
        el.playbackRate = rateRef.current;

        const targetCue = list[cueIndex];
        const startAt = targetCue?.startSec ?? 0;

        el.ontimeupdate = () => {
          if (runId !== runIdRef.current) return;
          const t = el.currentTime;
          const activeList = cuesRef.current;
          for (let i = activeList.length - 1; i >= 0; i--) {
            const c = activeList[i];
            if (c.startSec !== undefined && t >= c.startSec - 0.08) {
              setCurrentCueIndex(i);
              break;
            }
          }
        };

        el.onended = () => {
          if (runId !== runIdRef.current) return;
          setIsPlaying(false);
          setIsPaused(false);
          onClipEndedRef.current?.();
        };

        el.onerror = () => {
          if (runId !== runIdRef.current) return;
          // Graceful fallback to timed visual transcript if audio fails
          runSilentCuesFrom(cueIndex, runId);
        };

        const beginPlayback = () => {
          if (runId !== runIdRef.current) return;
          try {
            el.currentTime = startAt;
          } catch {
            // Ignore seek before metadata if instant play works
          }
          el.play().catch(() => {
            // Browser autoplay policy blocked; fall back cleanly to visual cue sync
            if (runId === runIdRef.current) {
              runSilentCuesFrom(cueIndex, runId);
            }
          });
        };

        if (el.readyState >= 1) {
          beginPlayback();
        } else {
          el.onloadedmetadata = () => {
            el.onloadedmetadata = null;
            beginPlayback();
          };
          el.load();
        }
        return;
      }

      // Text-only / sound-off timed transcript
      runSilentCuesFrom(cueIndex, runId);
    },
    [runSilentCuesFrom, stopTransport]
  );

  const pause = useCallback(() => {
    if (!isPlaying && !isPaused) return;
    if (silentTimerRef.current !== null) {
      window.clearTimeout(silentTimerRef.current);
      silentTimerRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    setIsPlaying(false);
    setIsPaused(true);
  }, [isPaused, isPlaying]);

  const resume = useCallback(() => {
    if (!isPaused) {
      playFromCue(currentCueIndex, true);
      return;
    }
    const el = audioRef.current;
    if (el && audioSrcRef.current && soundOnRef.current && !el.ended) {
      el.playbackRate = rateRef.current;
      setIsPlaying(true);
      setIsPaused(false);
      el.play().catch(() => {
        const runId = ++runIdRef.current;
        runSilentCuesFrom(currentCueIndex, runId);
      });
      return;
    }
    playFromCue(currentCueIndex, true);
  }, [currentCueIndex, isPaused, playFromCue, runSilentCuesFrom]);

  const turnOffListening = useCallback(() => {
    stopTransport();
    setListeningEnabled(false);
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentCueIndex(0);
  }, [stopTransport]);

  const replayClip = useCallback(() => {
    playFromCue(0, true);
  }, [playFromCue]);

  const changeRate = useCallback((nextRate: number) => {
    setRate(nextRate);
    rateRef.current = nextRate;
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  }, []);

  const toggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      soundOnRef.current = next;
      if (isPlaying) {
        window.setTimeout(() => playFromCue(currentCueIndex, true), 0);
      }
      return next;
    });
  }, [currentCueIndex, isPlaying, playFromCue]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTransport();
    };
  }, [stopTransport]);

  const activeCue =
    isPlaying || isPaused ? (resolvedCues[currentCueIndex] ?? null) : null;

  return {
    state: {
      listeningEnabled,
      isPlaying,
      isPaused,
      soundOn,
      rate,
      currentCueIndex,
      activeCue,
      hasPreproducedAudio: Boolean(audioSrc),
    } as NarrationState,
    playFromCue,
    pause,
    resume,
    stopTransport,
    turnOffListening,
    replayClip,
    changeRate,
    toggleSound,
  };
}
