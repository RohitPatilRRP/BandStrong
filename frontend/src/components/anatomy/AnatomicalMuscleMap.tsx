import React, { useEffect, useState } from "react";
import { clsx } from "clsx";
import { useTheme } from "@/context/ThemeContext";

const FRONT_MUSCLES = new Set(["chest", "biceps", "core", "quadriceps"]);
const BACK_MUSCLES = new Set(["back", "triceps", "glutes", "hamstrings", "calves"]);

interface AnatomicalMuscleMapProps {
  selectedSlug: string | null;
  onSelectMuscle: (slug: string) => void;
  highlightedSecondary?: string[];
}

export const AnatomicalMuscleMap: React.FC<AnatomicalMuscleMapProps> = ({
  selectedSlug,
  onSelectMuscle,
  highlightedSecondary = [],
}) => {
  const { theme } = useTheme();
  const [view, setView] = useState<"front" | "back">("front");
  const isLight = theme === "light";

  useEffect(() => {
    if (!selectedSlug) return;
    if (FRONT_MUSCLES.has(selectedSlug)) {
      setView("front");
    } else if (BACK_MUSCLES.has(selectedSlug)) {
      setView("back");
    }
  }, [selectedSlug]);

  const getFill = (slug: string) => {
    if (selectedSlug === slug) return isLight ? "#0075de" : "#10B981";
    if (highlightedSecondary.includes(slug)) return isLight ? "#dd5b00" : "#F59E0B";
    return isLight ? "#e6e6e6" : "#27272A";
  };

  const getStroke = (slug: string) => {
    if (selectedSlug === slug) return isLight ? "#005bab" : "#34D399";
    if (highlightedSecondary.includes(slug)) return isLight ? "#793400" : "#FBBF24";
    return isLight ? "#a39e98" : "#3F3F46";
  };

  const muscleProps = (slug: string, label: string) => ({
    fill: getFill(slug),
    stroke: getStroke(slug),
    strokeWidth: 1.5,
    className: "cursor-pointer transition-all duration-150 hover:opacity-85",
    onClick: () => onSelectMuscle(slug),
    role: "button" as const,
    tabIndex: 0,
    "aria-label": `Select ${label}`,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onSelectMuscle(slug);
      }
    },
  });

  return (
    <div className="flex flex-col items-center">
      <div className="inline-flex rounded-xl bg-zinc-900 border border-zinc-800 p-1 mb-3">
        <button
          type="button"
          onClick={() => setView("front")}
          className={clsx(
            "px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors",
            view === "front" ? "bg-emerald-500 text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
          )}
        >
          Front Anatomy
        </button>
        <button
          type="button"
          onClick={() => setView("back")}
          className={clsx(
            "px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors",
            view === "back" ? "bg-emerald-500 text-zinc-950" : "text-zinc-400 hover:text-zinc-200"
          )}
        >
          Back Anatomy
        </button>
      </div>

      {view === "front" ? (
        <svg viewBox="0 0 220 380" className="w-full max-w-[220px] h-auto select-none" aria-label="Front anatomical muscle map">
          {/* Head & Neck */}
          <circle cx="110" cy="30" r="18" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
          <rect x="102" y="48" width="16" height="12" rx="4" fill="#18181B" stroke="#3F3F46" strokeWidth="1.2" />

          {/* Shoulders (Anterior/Lateral Deltoids) */}
          <path d="M72 64 C60 66 56 80 60 92 L74 88 L78 66 Z" {...muscleProps("shoulders", "Shoulders")} />
          <path d="M148 64 C160 66 164 80 160 92 L146 88 L142 66 Z" {...muscleProps("shoulders", "Shoulders")} />

          {/* Chest (Pectoralis Major) */}
          <path d="M78 66 L108 68 L108 98 C94 102 80 96 76 86 Z" {...muscleProps("chest", "Chest")} />
          <path d="M142 66 L112 68 L112 98 C126 102 140 96 144 86 Z" {...muscleProps("chest", "Chest")} />

          {/* Biceps */}
          <path d="M58 94 L72 92 L70 132 L56 130 Z" {...muscleProps("biceps", "Biceps")} />
          <path d="M162 94 L148 92 L150 132 L164 130 Z" {...muscleProps("biceps", "Biceps")} />

          {/* Forearms */}
          <path d="M54 135 L68 136 L62 178 L48 175 Z" {...muscleProps("forearms", "Forearms")} />
          <path d="M166 135 L152 136 L158 178 L172 175 Z" {...muscleProps("forearms", "Forearms")} />

          {/* Core / Abs */}
          <rect x="88" y="102" width="44" height="68" rx="8" {...muscleProps("core", "Core / Abs")} />
          <line x1="110" y1="104" x2="110" y2="168" stroke="#09090B" strokeWidth="1.5" pointerEvents="none" />
          <line x1="90" y1="122" x2="130" y2="122" stroke="#09090B" strokeWidth="1.2" pointerEvents="none" />
          <line x1="90" y1="142" x2="130" y2="142" stroke="#09090B" strokeWidth="1.2" pointerEvents="none" />

          {/* Pelvis */}
          <path d="M84 172 L136 172 L142 194 L110 202 L78 194 Z" fill="#18181B" stroke="#3F3F46" strokeWidth="1.2" />

          {/* Quadriceps */}
          <path d="M78 198 L106 204 L102 276 L76 272 Z" {...muscleProps("quadriceps", "Quadriceps")} />
          <path d="M142 198 L114 204 L118 276 L144 272 Z" {...muscleProps("quadriceps", "Quadriceps")} />

          {/* Knees */}
          <circle cx="90" cy="284" r="8" fill="#18181B" stroke="#3F3F46" strokeWidth="1.2" />
          <circle cx="130" cy="284" r="8" fill="#18181B" stroke="#3F3F46" strokeWidth="1.2" />

          {/* Lower Legs / Calves (anterior/medial view) */}
          <path d="M80 295 L100 295 L96 352 L82 352 Z" {...muscleProps("calves", "Calves")} />
          <path d="M120 295 L140 295 L138 352 L124 352 Z" {...muscleProps("calves", "Calves")} />
        </svg>
      ) : (
        <svg viewBox="0 0 220 380" className="w-full max-w-[220px] h-auto select-none" aria-label="Back anatomical muscle map">
          {/* Head & Neck */}
          <circle cx="110" cy="30" r="18" fill="#18181B" stroke="#3F3F46" strokeWidth="1.5" />
          <rect x="102" y="48" width="16" height="12" rx="4" fill="#18181B" stroke="#3F3F46" strokeWidth="1.2" />

          {/* Shoulders (Rear Delts) */}
          <path d="M72 64 C60 66 56 80 60 92 L74 88 L78 66 Z" {...muscleProps("shoulders", "Shoulders")} />
          <path d="M148 64 C160 66 164 80 160 92 L146 88 L142 66 Z" {...muscleProps("shoulders", "Shoulders")} />

          {/* Back (Traps, Rhomboids, Lats) */}
          <path d="M78 66 L110 56 L142 66 L136 146 L110 156 L84 146 Z" {...muscleProps("back", "Back")} />

          {/* Triceps */}
          <path d="M58 94 L72 92 L70 132 L56 130 Z" {...muscleProps("triceps", "Triceps")} />
          <path d="M162 94 L148 92 L150 132 L164 130 Z" {...muscleProps("triceps", "Triceps")} />

          {/* Forearms */}
          <path d="M54 135 L68 136 L62 178 L48 175 Z" {...muscleProps("forearms", "Forearms")} />
          <path d="M166 135 L152 136 L158 178 L172 175 Z" {...muscleProps("forearms", "Forearms")} />

          {/* Glutes */}
          <path d="M80 158 L109 162 L109 204 C92 206 78 196 78 180 Z" {...muscleProps("glutes", "Glutes")} />
          <path d="M140 158 L111 162 L111 204 C128 206 142 196 142 180 Z" {...muscleProps("glutes", "Glutes")} />

          {/* Hamstrings */}
          <path d="M78 206 L106 208 L102 276 L78 272 Z" {...muscleProps("hamstrings", "Hamstrings")} />
          <path d="M142 206 L114 208 L118 276 L142 272 Z" {...muscleProps("hamstrings", "Hamstrings")} />

          {/* Calves (Gastrocnemius & Soleus) */}
          <path d="M78 292 C74 310 76 330 84 352 L98 352 C102 330 102 310 100 292 Z" {...muscleProps("calves", "Calves")} />
          <path d="M120 292 C118 310 118 330 122 352 L136 352 C144 330 146 310 142 292 Z" {...muscleProps("calves", "Calves")} />
        </svg>
      )}
    </div>
  );
};
