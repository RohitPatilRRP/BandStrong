import React, { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { apiRequest } from "@/lib/api";
import {
  clearActiveSessionLocal,
  enqueueSyncOperation,
  getActiveSessionLocal,
  saveActiveSessionLocal,
} from "@/lib/offlineDb";
import { ExerciseIllustration } from "@/components/anatomy/ExerciseIllustration";
import { Badge, Button, Card } from "@/components/ui/Primitives";
import type { Exercise, WorkoutSession } from "@/types/api";

function playBeep(volume: number) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    gain.gain.setValueAtTime(Math.max(0.05, volume * 0.2), ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  } catch {
    // ignore audio context restrictions
  }
}

export const WorkoutPlayerPage: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();

  const [exIndex, setExIndex] = useState(0);
  const [currentSet, setCurrentSet] = useState(1);
  const [repsInput, setRepsInput] = useState(10);
  const [resistanceInput, setResistanceInput] = useState("Medium Band");
  const [rpeInput, setRpeInput] = useState(8);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [restRemaining, setRestRemaining] = useState<number | null>(null);
  const [completedSetsMap, setCompletedSetsMap] = useState<Record<string, number>>({});

  // Voice & audio settings
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [voiceRate, setVoiceRate] = useState(1.0);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const spokenRef = useRef<string>("");
  const lastCueRef = useRef<string>("");
  const interruptedCueRef = useRef<string | null>(null);
  const isSpeakingRef = useRef<boolean>(false);
  const prevPausedRef = useRef<boolean>(false);

  const { data: session } = useQuery({
    queryKey: ["session", sessionId],
    queryFn: async () => {
      try {
        return await apiRequest<WorkoutSession>(`/sessions/${sessionId}`);
      } catch {
        return getActiveSessionLocal<WorkoutSession>();
      }
    },
    enabled: Boolean(sessionId),
  });

  const { data: allExercises = [] } = useQuery({
    queryKey: ["exercises-all"],
    queryFn: () => apiRequest<Exercise[]>("/exercises"),
  });

  const planned = session?.planned_exercises || [];
  const activePlanned = planned[exIndex];
  const exerciseDetail = allExercises.find((e) => e.id === activePlanned?.exercise_id);

  useEffect(() => {
    setResistanceInput(activePlanned?.band_resistance ?? "Medium Band");
  }, [sessionId, exIndex, activePlanned?.band_resistance]);

  const stopSpeech = () => {
    isSpeakingRef.current = false;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech synthesis errors
      }
    }
  };

  const speak = (text: string) => {
    lastCueRef.current = text;
    if (isPaused) {
      interruptedCueRef.current = text;
      return;
    }
    if (!voiceEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = voiceRate;
      isSpeakingRef.current = true;
      utter.onend = () => {
        isSpeakingRef.current = false;
      };
      utter.onerror = () => {
        isSpeakingRef.current = false;
      };
      window.speechSynthesis.speak(utter);
    } catch {
      isSpeakingRef.current = false;
    }
  };

  // Stop audio immediately on pause or mute; restart interrupted cue on unpause
  useEffect(() => {
    const wasPaused = prevPausedRef.current;
    prevPausedRef.current = isPaused;

    if (isPaused) {
      const activeSpeaking =
        isSpeakingRef.current ||
        (typeof window !== "undefined" && "speechSynthesis" in window && window.speechSynthesis.speaking);
      if (activeSpeaking && lastCueRef.current) {
        interruptedCueRef.current = lastCueRef.current;
      }
      stopSpeech();
      return;
    }

    if (!voiceEnabled) {
      stopSpeech();
      return;
    }

    if (wasPaused && interruptedCueRef.current) {
      const cueToResume = interruptedCueRef.current;
      interruptedCueRef.current = null;
      speak(cueToResume);
    }
  }, [isPaused, voiceEnabled]);

  useEffect(() => {
    const handleStop = () => stopSpeech();
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") {
        stopSpeech();
      }
    };
    window.addEventListener("beforeunload", handleStop);
    window.addEventListener("pagehide", handleStop);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("beforeunload", handleStop);
      window.removeEventListener("pagehide", handleStop);
      document.removeEventListener("visibilitychange", handleVisibility);
      stopSpeech();
    };
  }, []);

  // Restore local state on refresh
  useEffect(() => {
    void getActiveSessionLocal<{
      sessionId: string;
      exIndex: number;
      currentSet: number;
      elapsedSec: number;
      completedSetsMap: Record<string, number>;
    }>().then((saved) => {
      if (saved && saved.sessionId === sessionId) {
        setExIndex(saved.exIndex || 0);
        setCurrentSet(saved.currentSet || 1);
        setElapsedSec(saved.elapsedSec || 0);
        setCompletedSetsMap(saved.completedSetsMap || {});
      }
    });
  }, [sessionId]);

  // Persist session state locally
  useEffect(() => {
    if (!sessionId) return;
    void saveActiveSessionLocal({
      sessionId,
      exIndex,
      currentSet,
      elapsedSec,
      completedSetsMap,
      planned_exercises: planned,
      workout_name: session?.workout_name,
    });
  }, [sessionId, exIndex, currentSet, elapsedSec, completedSetsMap, planned, session?.workout_name]);

  // Workout elapsed & rest timers
  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
      setRestRemaining((r) => {
        if (r === null) return null;
        if (r <= 1) {
          if (soundEnabled) playBeep(0.8);
          speak("Rest complete. Prepare for your next set.");
          return null;
        }
        return r - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPaused, soundEnabled]);

  // Announce exercise transition
  useEffect(() => {
    if (!activePlanned) return;
    const key = `${exIndex}-${activePlanned.exercise_id}`;
    if (spokenRef.current !== key) {
      spokenRef.current = key;
      const cue = exerciseDetail
        ? `${activePlanned.exercise_name}. ${exerciseDetail.starting_position}. ${exerciseDetail.breathing}`
        : activePlanned.exercise_name;
      speak(cue);
    }
  }, [exIndex, activePlanned, exerciseDetail]);

  const totalSetsPlanned = planned.reduce((acc, p) => acc + (p.sets || 3), 0) || 1;
  const totalSetsDone = Object.values(completedSetsMap).reduce((a, b) => a + b, 0);
  const progressPct = Math.min(100, Math.round((totalSetsDone / totalSetsPlanned) * 100));

  const handleCompleteSet = async () => {
    if (!activePlanned || !sessionId) return;
    const payload = {
      session_id: sessionId,
      exercise_id: activePlanned.exercise_id,
      client_set_id: `${sessionId}-${exIndex}-${currentSet}`,
      set_number: currentSet,
      reps_completed: repsInput,
      resistance_label: resistanceInput,
      rpe: rpeInput,
    };

    try {
      await apiRequest(`/sessions/${sessionId}/log-set`, {
        method: "POST",
        body: JSON.stringify(payload),
      });
    } catch {
      await enqueueSyncOperation({ operation_type: "log_set", payload });
    }

    if (soundEnabled) playBeep(0.6);
    setCompletedSetsMap((prev) => ({
      ...prev,
      [activePlanned.exercise_id]: (prev[activePlanned.exercise_id] || 0) + 1,
    }));

    if (currentSet < activePlanned.sets) {
      setCurrentSet((s) => s + 1);
      setRestRemaining(activePlanned.rest_seconds || 60);
      speak(`Set ${currentSet} complete. Rest for ${activePlanned.rest_seconds || 60} seconds.`);
    } else if (exIndex < planned.length - 1) {
      const nextEx = planned[exIndex + 1];
      setExIndex((i) => i + 1);
      setCurrentSet(1);
      setRestRemaining(activePlanned.rest_seconds || 60);
      speak(`Exercise complete. Next up: ${nextEx.exercise_name}.`);
    } else {
      speak("Final set complete! Tap Finish Workout to save your session.");
    }
  };

  const finishWorkout = async () => {
    stopSpeech();
    if (!sessionId) return;
    try {
      await apiRequest(`/sessions/${sessionId}/complete`, {
        method: "POST",
        body: JSON.stringify({ duration_seconds: elapsedSec }),
      });
    } catch {
      await enqueueSyncOperation({
        operation_type: "complete_workout",
        payload: { session_id: sessionId, duration_seconds: elapsedSec },
      });
    }
    await clearActiveSessionLocal();
    navigate("/workouts");
  };

  const cancelWorkout = async () => {
    stopSpeech();
    if (sessionId) {
      try {
        await apiRequest(`/sessions/${sessionId}/cancel`, { method: "POST" });
      } catch {
        // ignore offline cancel
      }
    }
    await clearActiveSessionLocal();
    navigate("/workouts");
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  return (
    <div className="space-y-4 max-w-2xl mx-auto pb-8">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs text-emerald-400 font-semibold">{session?.workout_name || "Guided Workout"}</p>
          <div className="text-lg font-bold tabular-nums text-zinc-100">
            {formatTime(elapsedSec)} · {progressPct}% done
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Button size="sm" variant="secondary" onClick={() => setVoiceEnabled((v) => !v)} aria-label="Toggle voice">
            {voiceEnabled ? <Volume2 className="h-4 w-4 text-emerald-400" /> : <VolumeX className="h-4 w-4" />}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setIsPaused((p) => !p)}>
            {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
          </Button>
          <Button size="sm" variant="danger" onClick={cancelWorkout}>
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 rounded-full bg-zinc-800 overflow-hidden">
        <div className="h-full bg-emerald-500 transition-all" style={{ width: `${progressPct}%` }} />
      </div>

      {/* Rest Timer Banner */}
      {restRemaining !== null && (
        <Card className="border-amber-500/40 bg-amber-500/10 flex items-center justify-between">
          <div>
            <div className="text-xs text-amber-300 font-semibold">Rest Timer</div>
            <div className="text-2xl font-bold text-amber-400 tabular-nums">{formatTime(restRemaining)}</div>
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setRestRemaining((r) => (r || 0) + 15)}>
              +15s
            </Button>
            <Button size="sm" onClick={() => setRestRemaining(null)}>
              <SkipForward className="h-4 w-4" /> Skip Rest
            </Button>
          </div>
        </Card>
      )}

      {/* Active Exercise Card */}
      {activePlanned ? (
        <Card className="space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <Badge tone="emerald">
                Exercise {exIndex + 1} of {planned.length}
              </Badge>
              <h2 className="text-xl font-bold text-zinc-100 mt-1">{activePlanned.exercise_name}</h2>
              <p className="text-xs text-zinc-400">
                Set {currentSet} of {activePlanned.sets} · Target {activePlanned.target_reps} reps
              </p>
            </div>
          </div>

          <ExerciseIllustration
            illustrationKey={exerciseDetail?.illustration_key || "chest-press"}
            exerciseSlug={exerciseDetail?.slug}
            className="w-full h-44"
            interactive
          />

          {exerciseDetail && (
            <div className="rounded-xl bg-zinc-900 border border-zinc-800 p-3 text-xs text-zinc-300 space-y-1">
              <div>
                <span className="font-semibold text-emerald-400">Setup: </span>
                {exerciseDetail.starting_position}
              </div>
              <div>
                <span className="font-semibold text-cyan-400">Breathing: </span>
                {exerciseDetail.breathing}
              </div>
            </div>
          )}

          {/* Set Logging Controls */}
          <div className="grid grid-cols-3 gap-2.5 text-xs">
            <div>
              <label className="text-zinc-400 block mb-1">Reps</label>
              <input
                type="number"
                min={0}
                max={200}
                value={repsInput}
                onChange={(e) => setRepsInput(Number(e.target.value))}
                className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-zinc-100 tabular-nums"
              />
            </div>
            <div>
              <label className="text-zinc-400 block mb-1">Resistance</label>
              <input
                value={resistanceInput}
                onChange={(e) => setResistanceInput(e.target.value)}
                className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-zinc-100"
              />
            </div>
            <div>
              <label className="text-zinc-400 block mb-1">RPE (1-10)</label>
              <input
                type="number"
                min={1}
                max={10}
                step="0.5"
                value={rpeInput}
                onChange={(e) => setRpeInput(Number(e.target.value))}
                className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-sm text-zinc-100 tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <Button size="lg" className="flex-1" onClick={handleCompleteSet}>
              <Check className="h-5 w-5" /> Complete Set {currentSet}
            </Button>
            <Button size="lg" variant="secondary" onClick={() => setSoundEnabled((s) => !s)}>
              {soundEnabled ? "Cues On" : "Cues Off"}
            </Button>
          </div>

          {/* Voice Rate & Navigation */}
          <div className="flex items-center justify-between pt-2 border-t border-zinc-800 text-xs">
            <Button
              size="sm"
              variant="ghost"
              disabled={exIndex === 0}
              onClick={() => {
                setExIndex((i) => Math.max(0, i - 1));
                setCurrentSet(1);
              }}
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </Button>
            <div className="flex items-center gap-2 text-zinc-400">
              <span>Voice speed</span>
              <select
                value={voiceRate}
                onChange={(e) => setVoiceRate(Number(e.target.value))}
                className="rounded-lg bg-zinc-900 border border-zinc-800 px-2 py-1 text-zinc-200"
              >
                <option value={0.9}>0.9x</option>
                <option value={1.0}>1.0x</option>
                <option value={1.2}>1.2x</option>
              </select>
            </div>
            <Button
              size="sm"
              variant="ghost"
              disabled={exIndex >= planned.length - 1}
              onClick={() => {
                setExIndex((i) => Math.min(planned.length - 1, i + 1));
                setCurrentSet(1);
              }}
            >
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      ) : (
        <Card>Loading workout session...</Card>
      )}

      <Button size="lg" variant="secondary" className="w-full" onClick={finishWorkout}>
        Finish & Save Workout
      </Button>
    </div>
  );
};
