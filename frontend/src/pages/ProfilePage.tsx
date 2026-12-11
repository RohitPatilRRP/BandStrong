import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, CheckSquare, Download, LogOut, Moon, Ruler, Save, Sun, Trash2 } from "lucide-react";
import { apiRequest } from "@/lib/api";
import { FASHNEX_KIT } from "@/lib/exerciseEquipment";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { Button, Card } from "@/components/ui/Primitives";
import type { UserProfile, UserSettings } from "@/types/api";

const EQUIPMENT_OPTIONS = [
  [FASHNEX_KIT, "Fashnex 100 lb Tube Kit"],
  ["resistance_loop_band", "Loop Bands"],
  ["long_resistance_band", "Long Bands"],
  ["tube_band_handles", "Tube Bands w/ Handles"],
  ["door_anchor", "Door Anchor"],
  ["dumbbells", "Dumbbells"],
  ["bodyweight", "Bodyweight"],
];

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const queryClient = useQueryClient();
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const { data: profile } = useQuery({
    queryKey: ["profile"],
    queryFn: () => apiRequest<UserProfile>("/profile"),
  });

  const { data: settings } = useQuery({
    queryKey: ["settings"],
    queryFn: () => apiRequest<UserSettings>("/settings"),
  });

  const [form, setForm] = useState({
    age: 25,
    sex: "male",
    height_cm: 175,
    current_weight_kg: 62,
    target_weight_kg: 70,
    primary_goal: "weight_gain",
    experience_level: "beginner",
    dietary_preference: "vegetarian",
    training_days_per_week: 4,
    available_equipment: ["long_resistance_band", "resistance_loop_band", "bodyweight"] as string[],
  });

  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [defaultRest, setDefaultRest] = useState(60);

  useEffect(() => {
    if (profile) {
      setForm({
        age: profile.age ?? 25,
        sex: profile.sex ?? "male",
        height_cm: profile.height_cm ?? 175,
        current_weight_kg: profile.current_weight_kg ?? 62,
        target_weight_kg: profile.target_weight_kg ?? 70,
        primary_goal: profile.primary_goal,
        experience_level: profile.experience_level,
        dietary_preference: profile.dietary_preference,
        training_days_per_week: profile.training_days_per_week,
        available_equipment: profile.available_equipment,
      });
    }
  }, [profile]);

  useEffect(() => {
    if (settings) {
      setVoiceEnabled(settings.voice_guidance_enabled);
      setDefaultRest(settings.default_rest_seconds);
    }
  }, [settings]);

  const saveProfile = useMutation({
    mutationFn: async () => {
      await apiRequest("/profile", { method: "PUT", body: JSON.stringify(form) });
      await apiRequest("/settings", {
        method: "PUT",
        body: JSON.stringify({ voice_guidance_enabled: voiceEnabled, default_rest_seconds: defaultRest }),
      });
    },
    onSuccess: () => {
      setSavedMsg("Profile and preferences saved.");
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
      void queryClient.invalidateQueries({ queryKey: ["settings"] });
    },
  });

  const exportData = async () => {
    const bundle = await apiRequest<Record<string, unknown>>("/users/me/export");
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bandstrong-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const deleteAccount = async () => {
    if (!window.confirm("Permanently delete your BANDSTRONG account and all data? This cannot be undone.")) return;
    await apiRequest("/users/me", { method: "DELETE" });
    logout();
  };

  const toggleEquipment = (key: string) => {
    setForm((prev) => ({
      ...prev,
      available_equipment: prev.available_equipment.includes(key)
        ? prev.available_equipment.filter((e) => e !== key)
        : [...prev.available_equipment, key],
    }));
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-zinc-100">Profile & Settings</h1>
          <p className="text-xs text-zinc-400">{user?.full_name} · {user?.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={toggleTheme} aria-label="Toggle theme">
            {theme === "dark" ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-emerald-400" />}
            {theme === "dark" ? "Light" : "Dark"}
          </Button>
          <Button variant="secondary" size="sm" onClick={logout}>
            <LogOut className="h-4 w-4" /> Sign Out
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <Button variant="secondary" size="sm" onClick={() => navigate("/body")}>
          <Ruler className="h-3.5 w-3.5" /> Body Stats
        </Button>
        <Button variant="secondary" size="sm" onClick={() => navigate("/habits")}>
          <CheckSquare className="h-3.5 w-3.5" /> Habits
        </Button>
        <Button variant="secondary" size="sm" onClick={() => navigate("/education")}>
          <BookOpen className="h-3.5 w-3.5" /> Learn
        </Button>
      </div>

      <Card className="space-y-4">
        <h2 className="font-semibold text-zinc-100">Biometrics & Goals</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="text-zinc-400 block mb-1">Age</label>
            <input type="number" value={form.age} onChange={(e) => setForm({ ...form, age: Number(e.target.value) })} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100" />
          </div>
          <div>
            <label className="text-zinc-400 block mb-1">Height (cm)</label>
            <input type="number" value={form.height_cm} onChange={(e) => setForm({ ...form, height_cm: Number(e.target.value) })} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100" />
          </div>
          <div>
            <label className="text-zinc-400 block mb-1">Current Weight (kg)</label>
            <input type="number" step="0.5" value={form.current_weight_kg} onChange={(e) => setForm({ ...form, current_weight_kg: Number(e.target.value) })} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100" />
          </div>
          <div>
            <label className="text-zinc-400 block mb-1">Target Weight (kg)</label>
            <input type="number" step="0.5" value={form.target_weight_kg} onChange={(e) => setForm({ ...form, target_weight_kg: Number(e.target.value) })} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100" />
          </div>
          <div>
            <label className="text-zinc-400 block mb-1">Experience</label>
            <select value={form.experience_level} onChange={(e) => setForm({ ...form, experience_level: e.target.value })} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100">
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="text-zinc-400 block mb-1">Diet Preference</label>
            <select value={form.dietary_preference} onChange={(e) => setForm({ ...form, dietary_preference: e.target.value })} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-2 text-zinc-100">
              <option value="vegetarian">Vegetarian</option>
              <option value="eggetarian">Eggetarian</option>
              <option value="non_vegetarian">Non-Vegetarian</option>
            </select>
          </div>
        </div>

        <div>
          <label className="text-xs text-zinc-400 block mb-2">Available Home Equipment</label>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT_OPTIONS.map(([key, label]) => {
              const active = form.available_equipment.includes(key);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => toggleEquipment(key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border ${
                    active ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-300" : "bg-zinc-900 border-zinc-800 text-zinc-400"
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-800 text-xs">
          <label className="flex items-center gap-2 text-zinc-300">
            <input type="checkbox" checked={voiceEnabled} onChange={(e) => setVoiceEnabled(e.target.checked)} className="rounded" />
            Voice-assisted workout guidance
          </label>
          <div>
            <label className="text-zinc-400 block mb-1">Default Rest (seconds)</label>
            <input type="number" min={15} max={180} value={defaultRest} onChange={(e) => setDefaultRest(Number(e.target.value))} className="w-full rounded-xl bg-zinc-900 border border-zinc-800 px-3 py-1.5 text-zinc-100" />
          </div>
        </div>

        {savedMsg && <p className="text-xs text-emerald-400">{savedMsg}</p>}
        <Button onClick={() => saveProfile.mutate()}>
          <Save className="h-4 w-4" /> Save Profile & Preferences
        </Button>
      </Card>

      <Card className="space-y-3">
        <h2 className="font-semibold text-zinc-100">Privacy & Data Control</h2>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={exportData}>
            <Download className="h-4 w-4" /> Export My Data (JSON)
          </Button>
          <Button variant="danger" size="sm" onClick={deleteAccount}>
            <Trash2 className="h-4 w-4" /> Delete Account
          </Button>
        </div>
      </Card>
    </div>
  );
};
