import React, { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router-dom";
import {
  Activity,
  BookOpen,
  CheckSquare,
  Dumbbell,
  Home,
  Ruler,
  User,
  Utensils,
  Wifi,
  WifiOff,
  RefreshCw,
  Sun,
  Moon,
  LogOut,
} from "lucide-react";
import { clsx } from "clsx";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { getPendingSyncOperations, removeSyncOperations } from "@/lib/offlineDb";
import { apiRequest } from "@/lib/api";

const PRIMARY_NAV = [
  { to: "/", label: "Home", icon: Home },
  { to: "/workouts", label: "Workouts", icon: Dumbbell },
  { to: "/exercises", label: "Exercises", icon: Activity },
  { to: "/nutrition", label: "Nutrition", icon: Utensils },
  { to: "/profile", label: "Profile", icon: User },
];

const SECONDARY_NAV = [
  { to: "/body", label: "Body Stats", icon: Ruler },
  { to: "/habits", label: "Habits & Reminders", icon: CheckSquare },
  { to: "/education", label: "Knowledge Centre", icon: BookOpen },
];

export const AppShell: React.FC = () => {
  const { logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isOnline, setIsOnline] = useState<boolean>(() => navigator.onLine);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [syncing, setSyncing] = useState<boolean>(false);

  const syncNow = async () => {
    if (!navigator.onLine) return;
    const ops = await getPendingSyncOperations();
    setPendingCount(ops.length);
    if (ops.length === 0) return;

    setSyncing(true);
    try {
      const result = await apiRequest<{ processed_ids: string[] }>("/sync/batch", {
        method: "POST",
        body: JSON.stringify({ operations: ops }),
      });
      if (result.processed_ids?.length) {
        await removeSyncOperations(result.processed_ids);
      }
      const remaining = await getPendingSyncOperations();
      setPendingCount(remaining.length);
    } catch {
      // Keep in queue for next retry
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      void syncNow();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    void getPendingSyncOperations().then((ops) => setPendingCount(ops.length));

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return (
    <div className="min-h-screen bg-brand-bg text-zinc-100 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-brand-border bg-brand-surface px-4 py-6">
        <div className="flex items-center gap-2.5 px-2 mb-8">
          <div className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">
            B
          </div>
          <div>
            <div className="font-bold tracking-tight text-zinc-100 leading-none">BANDSTRONG</div>
            <div className="text-[11px] text-zinc-500 mt-1">Strength & Weight Gain</div>
          </div>
        </div>

        <nav className="flex-1 space-y-1">
          {[...PRIMARY_NAV, ...SECONDARY_NAV].map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  clsx(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20"
                      : "text-zinc-400 hover:bg-zinc-800/60 hover:text-zinc-100"
                  )
                }
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-brand-border space-y-2.5 px-2">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between rounded-xl border border-brand-border bg-brand-card px-3 py-2 text-xs font-medium text-zinc-300 hover:border-zinc-700"
          >
            <span className="flex items-center gap-2">
              {theme === "dark" ? <Moon className="h-3.5 w-3.5 text-emerald-400" /> : <Sun className="h-3.5 w-3.5 text-amber-400" />}
              {theme === "dark" ? "Dark Mode" : "Light Mode"}
            </span>
            <span className="text-[10px] text-zinc-500">Switch</span>
          </button>
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-between rounded-xl border border-brand-border bg-brand-card px-3 py-2 text-xs font-medium text-rose-400 hover:border-rose-500/40"
          >
            <span className="flex items-center gap-2">
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </span>
          </button>
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span className="flex items-center gap-1.5">
              {isOnline ? (
                <>
                  <Wifi className="h-3.5 w-3.5 text-emerald-400" /> Online
                </>
              ) : (
                <>
                  <WifiOff className="h-3.5 w-3.5 text-amber-400" /> Offline mode
                </>
              )}
            </span>
            {pendingCount > 0 && (
              <button
                onClick={syncNow}
                className="flex items-center gap-1 text-amber-400 hover:text-amber-300"
                title="Sync pending offline changes"
              >
                <RefreshCw className={clsx("h-3 w-3", syncing && "animate-spin")} />
                {pendingCount} queued
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Mobile Top Bar */}
        <header className="lg:hidden flex items-center justify-between px-4 py-2.5 border-b border-brand-border bg-brand-surface/95 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold text-xs">
              B
            </div>
            <span className="font-bold text-sm tracking-tight text-zinc-100">BANDSTRONG</span>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-brand-border bg-brand-card text-zinc-300"
            >
              {theme === "dark" ? <Moon className="h-4 w-4 text-emerald-400" /> : <Sun className="h-4 w-4 text-amber-400" />}
            </button>
            <button
              type="button"
              onClick={logout}
              aria-label="Logout"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-brand-border bg-brand-card text-xs font-medium text-rose-400"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </header>

        {/* Mobile Top Status Bar */}
        {(!isOnline || pendingCount > 0) && (
          <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 text-xs text-amber-300 flex items-center justify-between">
            <span className="flex items-center gap-2">
              {!isOnline ? <WifiOff className="h-3.5 w-3.5" /> : <RefreshCw className="h-3.5 w-3.5" />}
              {!isOnline
                ? "Offline mode — workouts, habits & meals are saved locally."
                : `${pendingCount} offline change(s) ready to sync.`}
            </span>
            {isOnline && pendingCount > 0 && (
              <button onClick={syncNow} className="font-semibold underline">
                Sync now
              </button>
            )}
          </div>
        )}

        <main className="flex-1 px-3 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-8 max-w-6xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Primary Navigation"
        style={{ paddingBottom: "max(0.375rem, env(safe-area-inset-bottom))" }}
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-brand-border bg-brand-surface/95 backdrop-blur-md px-1 pt-1.5 flex justify-around"
      >
        {PRIMARY_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                clsx(
                  "flex flex-col items-center justify-center min-w-[56px] min-h-[48px] rounded-xl px-2 py-1 text-[11px] font-medium transition-colors",
                  isActive ? "text-emerald-400" : "text-zinc-400 hover:text-zinc-200"
                )
              }
            >
              <Icon className="h-5 w-5 mb-0.5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
};
