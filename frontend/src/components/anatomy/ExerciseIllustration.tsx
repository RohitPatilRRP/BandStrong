import React, { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import { getAnimationSpec, interpolatePose, type Point } from "./exerciseAnimations";

interface ExerciseIllustrationProps {
  illustrationKey: string;
  exerciseSlug?: string;
  className?: string;
  interactive?: boolean;
}

function midPt(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

export const ExerciseIllustration: React.FC<ExerciseIllustrationProps> = ({
  illustrationKey,
  exerciseSlug,
  className = "w-full h-44",
  interactive = false,
}) => {
  const { theme } = useTheme();
  const isLight = theme === "light";
  const spec = getAnimationSpec(illustrationKey, exerciseSlug);
  const [progress, setProgress] = useState(0.5);
  const [isPlaying, setIsPlaying] = useState(true);
  const [slowMo, setSlowMo] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);

  useEffect(() => {
    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!isPlaying || reducedMotion) {
      return;
    }

    const cycleMs = slowMo ? 4400 : 2400;
    const step = (ts: number) => {
      if (startTimeRef.current === null) startTimeRef.current = ts;
      const elapsed = (ts - startTimeRef.current) % cycleMs;
      const raw = elapsed / cycleMs; // 0..1
      // Smooth hold at peak (0.4..0.55)
      let wave: number;
      if (raw < 0.4) {
        wave = 0.5 - 0.5 * Math.cos((Math.PI * raw) / 0.4);
      } else if (raw < 0.55) {
        wave = 1;
      } else {
        wave = 0.5 + 0.5 * Math.cos((Math.PI * (raw - 0.55)) / 0.45);
      }
      setProgress(wave);
      rafRef.current = window.requestAnimationFrame(step);
    };

    rafRef.current = window.requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
      startTimeRef.current = null;
    };
  }, [isPlaying, slowMo, illustrationKey, exerciseSlug]);

  const pose = interpolatePose(spec.startPose, spec.endPose, progress);
  const shoulderCenter = midPt(pose.shoulderL, pose.shoulderR);
  const glowOpacity = 0.25 + progress * 0.55;
  const bandStrokeWidth = 3.2 - progress * 0.8;

  const renderTargetGlow = () => {
    const z = spec.targetZone;
    const armMidL = midPt(pose.shoulderL, pose.elbowL);
    const forearmMidL = midPt(pose.elbowL, pose.handL);
    const thighMidL = midPt(pose.hip, pose.kneeL);
    const calfMidL = midPt(pose.kneeL, pose.footL);
    const torsoMid = midPt(shoulderCenter, pose.hip);

    let pt: Point = torsoMid;
    let r = 14;
    if (z === "chest") {
      pt = { x: shoulderCenter.x + (spec.view === "side" ? 6 : 0), y: shoulderCenter.y + 8 };
      r = 14;
    } else if (z === "back") {
      pt = { x: shoulderCenter.x - (spec.view === "side" ? 5 : 0), y: shoulderCenter.y + 12 };
      r = 15;
    } else if (z === "shoulders") {
      pt = pose.shoulderL;
      r = 12;
    } else if (z === "biceps" || z === "triceps") {
      pt = armMidL;
      r = 11;
    } else if (z === "forearms") {
      pt = forearmMidL;
      r = 10;
    } else if (z === "core") {
      pt = { x: torsoMid.x, y: torsoMid.y + 6 };
      r = 15;
    } else if (z === "glutes") {
      pt = { x: pose.hip.x - (spec.view === "side" ? 4 : 0), y: pose.hip.y + 2 };
      r = 15;
    } else if (z === "quads" || z === "hamstrings") {
      pt = thighMidL;
      r = 14;
    } else if (z === "calves") {
      pt = calfMidL;
      r = 12;
    }

    return (
      <>
        <circle cx={pt.x} cy={pt.y} r={r} fill="#10B981" fillOpacity={glowOpacity * 0.45} />
        <circle cx={pt.x} cy={pt.y} r={r * 0.5} fill="#34D399" fillOpacity={glowOpacity * 0.7} />
      </>
    );
  };

  const renderBandOrEquipment = () => {
    if (spec.equipment === "dumbbell") {
      return (
        <g>
          {[pose.handL, ...(spec.view === "front" ? [pose.handR] : [])].map((h, i) => (
            <g key={i}>
              <rect x={h.x - 8} y={h.y - 3} width="16" height="6" rx="2" fill="#F59E0B" />
              <rect x={h.x - 10} y={h.y - 5} width="4" height="10" rx="1.5" fill="#D97706" />
              <rect x={h.x + 6} y={h.y - 5} width="4" height="10" rx="1.5" fill="#D97706" />
            </g>
          ))}
        </g>
      );
    }

    if (spec.bandMode === "to_hands" && spec.anchor) {
      return (
        <g>
          <line
            x1={spec.anchor.x}
            y1={spec.anchor.y}
            x2={pose.handL.x}
            y2={pose.handL.y}
            stroke="#10B981"
            strokeWidth={bandStrokeWidth}
            strokeLinecap="round"
          />
          {spec.view === "front" && (
            <line
              x1={spec.anchor.x}
              y1={spec.anchor.y}
              x2={pose.handR.x}
              y2={pose.handR.y}
              stroke="#10B981"
              strokeWidth={bandStrokeWidth}
              strokeLinecap="round"
            />
          )}
          <circle cx={spec.anchor.x} cy={spec.anchor.y} r="5" fill="#F59E0B" stroke="#09090B" strokeWidth="1.5" />
          {spec.anchor.label && (
            <text x={spec.anchor.x} y={Math.max(12, spec.anchor.y - 9)} fill="#F59E0B" fontSize="8" textAnchor="middle">
              {spec.anchor.label}
            </text>
          )}
        </g>
      );
    }

    if (spec.bandMode === "under_feet_to_hands") {
      return (
        <g>
          <line
            x1={pose.footL.x}
            y1={pose.footL.y}
            x2={pose.handL.x}
            y2={pose.handL.y}
            stroke="#10B981"
            strokeWidth={bandStrokeWidth}
            strokeLinecap="round"
          />
          {spec.view === "front" && (
            <line
              x1={pose.footR.x}
              y1={pose.footR.y}
              x2={pose.handR.x}
              y2={pose.handR.y}
              stroke="#10B981"
              strokeWidth={bandStrokeWidth}
              strokeLinecap="round"
            />
          )}
          <circle cx={pose.footL.x} cy={pose.footL.y} r="3.5" fill="#F59E0B" />
        </g>
      );
    }

    if (spec.bandMode === "under_feet_to_shoulders") {
      return (
        <g>
          <line
            x1={pose.footL.x - 4}
            y1={pose.footL.y}
            x2={pose.shoulderL.x - 3}
            y2={pose.shoulderL.y}
            stroke="#10B981"
            strokeWidth={bandStrokeWidth}
            strokeLinecap="round"
          />
          <line
            x1={pose.footL.x + 4}
            y1={pose.footL.y}
            x2={pose.shoulderL.x + 3}
            y2={pose.shoulderL.y}
            stroke="#10B981"
            strokeWidth={bandStrokeWidth}
            strokeLinecap="round"
          />
        </g>
      );
    }

    if (spec.bandMode === "loop_knees") {
      return (
        <ellipse
          cx={pose.kneeL.x}
          cy={pose.kneeL.y}
          rx="8"
          ry="4"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="3"
        />
      );
    }

    if (spec.bandMode === "loop_ankles") {
      if (spec.anchor) {
        return (
          <g>
            <line
              x1={spec.anchor.x}
              y1={spec.anchor.y}
              x2={pose.footL.x}
              y2={pose.footL.y}
              stroke="#10B981"
              strokeWidth={bandStrokeWidth}
              strokeLinecap="round"
            />
            <circle cx={spec.anchor.x} cy={spec.anchor.y} r="5" fill="#F59E0B" stroke="#09090B" strokeWidth="1.5" />
          </g>
        );
      }
      return (
        <line
          x1={pose.footL.x}
          y1={pose.footL.y - 8}
          x2={pose.footR.x}
          y2={pose.footR.y - 8}
          stroke="#F59E0B"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      );
    }

    if (spec.bandMode === "across_back") {
      return (
        <path
          d={`M ${pose.handL.x} ${pose.handL.y} Q ${pose.shoulderL.x - 10} ${pose.shoulderL.y - 12} ${pose.shoulderL.x} ${pose.shoulderL.y}`}
          fill="none"
          stroke="#F59E0B"
          strokeWidth="3"
          strokeLinecap="round"
        />
      );
    }

    if (spec.bandMode === "between_hands") {
      return (
        <line
          x1={pose.handL.x}
          y1={pose.handL.y}
          x2={pose.handR.x}
          y2={pose.handR.y}
          stroke="#10B981"
          strokeWidth={bandStrokeWidth}
          strokeLinecap="round"
        />
      );
    }

    return null;
  };

  const renderLimb = (a: Point, b: Point, width: number, color: string, opacity = 1) => (
    <line
      x1={a.x}
      y1={a.y}
      x2={b.x}
      y2={b.y}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeOpacity={opacity}
    />
  );

  const phaseText = progress > 0.65 ? spec.phaseLabels[1] : spec.phaseLabels[0];

  return (
    <div className="rounded-xl bg-zinc-950 border border-zinc-800 p-2.5 flex flex-col gap-2">
      <div className="relative flex items-center justify-center">
        <svg
          viewBox="0 0 240 175"
          className={className}
          role="img"
          aria-label={`Exercise illustration: ${illustrationKey}`}
        >
          <rect width="240" height="175" rx="10" fill={isLight ? "#f6f5f4" : "#09090B"} />
          {/* Floor / Prop */}
          <line x1="16" y1="160" x2="224" y2="160" stroke={isLight ? "#e6e6e6" : "#27272A"} strokeWidth="2" />
          {spec.prop === "chair" && (
            <path d="M68 118 L104 118 L104 160 M72 118 L72 160" stroke={isLight ? "#a39e98" : "#3F3F46"} strokeWidth="3" fill="none" />
          )}
          {spec.prop === "bench" && (
            <rect x="44" y="122" width="44" height="38" rx="3" fill={isLight ? "#ffffff" : "#18181B"} stroke={isLight ? "#a39e98" : "#3F3F46"} strokeWidth="2" />
          )}
          {spec.prop === "step" && (
            <rect x="108" y="152" width="32" height="8" rx="2" fill={isLight ? "#e6e6e6" : "#27272A"} stroke={isLight ? "#a39e98" : "#3F3F46"} strokeWidth="1" />
          )}

          {/* Target Muscle Glow */}
          {renderTargetGlow()}

          {/* Back / Far Limbs (in side view) */}
          {spec.view === "side" && (
            <g opacity={0.55}>
              {renderLimb(pose.hip, pose.kneeR, 9, isLight ? "#a39e98" : "#71717A")}
              {renderLimb(pose.kneeR, pose.footR, 7.5, isLight ? "#a39e98" : "#71717A")}
              {renderLimb(pose.shoulderR, pose.elbowR, 7.5, isLight ? "#a39e98" : "#71717A")}
              {renderLimb(pose.elbowR, pose.handR, 6.5, isLight ? "#a39e98" : "#71717A")}
            </g>
          )}

          {/* Resistance Band / Dumbbells */}
          {renderBandOrEquipment()}

          {/* Torso */}
          {spec.view === "front" ? (
            <polygon
              points={`${pose.shoulderL.x},${pose.shoulderL.y} ${pose.shoulderR.x},${pose.shoulderR.y} ${pose.hip.x + 11},${pose.hip.y} ${pose.hip.x - 11},${pose.hip.y}`}
              fill={isLight ? "#31302e" : "#D4D4D8"}
              stroke={isLight ? "#31302e" : "#E4E4E7"}
              strokeWidth="3"
              strokeLinejoin="round"
            />
          ) : (
            renderLimb(shoulderCenter, pose.hip, 13, isLight ? "#31302e" : "#E4E4E7")
          )}

          {/* Legs */}
          {renderLimb(pose.hip, pose.kneeL, 10, isLight ? "#615d59" : "#A1A1AA")}
          {renderLimb(pose.kneeL, pose.footL, 8, isLight ? "#615d59" : "#A1A1AA")}
          {spec.view === "front" && (
            <>
              {renderLimb(pose.hip, pose.kneeR, 10, isLight ? "#615d59" : "#A1A1AA")}
              {renderLimb(pose.kneeR, pose.footR, 8, isLight ? "#615d59" : "#A1A1AA")}
            </>
          )}

          {/* Arms */}
          {renderLimb(pose.shoulderL, pose.elbowL, 8, "#F4F4F5")}
          {renderLimb(pose.elbowL, pose.handL, 7, "#10B981")}
          {spec.view === "front" && (
            <>
              {renderLimb(pose.shoulderR, pose.elbowR, 8, "#F4F4F5")}
              {renderLimb(pose.elbowR, pose.handR, 7, "#10B981")}
            </>
          )}

          {/* Head & Joints */}
          <circle cx={pose.head.x} cy={pose.head.y} r="10.5" fill="#18181B" stroke="#10B981" strokeWidth="2.2" />
          <circle cx={pose.handL.x} cy={pose.handL.y} r="3.5" fill="#34D399" />
          {spec.view === "front" && <circle cx={pose.handR.x} cy={pose.handR.y} r="3.5" fill="#34D399" />}
        </svg>

        {/* Live Phase Badge */}
        <span className="absolute top-2 left-2 rounded-md bg-zinc-900/90 border border-zinc-800 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
          {phaseText}
        </span>
      </div>

      {interactive && (
        <div className="flex items-center justify-between px-1 text-[11px] text-zinc-400">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1 text-zinc-200 hover:border-zinc-700"
            >
              {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
              {isPlaying ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={() => setSlowMo((s) => !s)}
              className={`rounded-lg border px-2.5 py-1 ${
                slowMo
                  ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                  : "bg-zinc-900 border-zinc-800 text-zinc-300"
              }`}
            >
              {slowMo ? "0.5× Slow-Mo" : "1× Normal"}
            </button>
          </div>
          <span className="text-zinc-500 capitalize">{spec.targetZone} focus</span>
        </div>
      )}
    </div>
  );
};
