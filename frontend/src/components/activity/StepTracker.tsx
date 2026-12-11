import { useId, useState, type FormEvent } from "react";
import { Button, Card } from "@/components/ui/Primitives";
import { localDateKey } from "@/lib/localDate";
import { isStepCount, parseStepCsv, type StepLog } from "@/lib/steps";

const numberFormat = new Intl.NumberFormat();
const dateFormat = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric" });

export function StepTracker({ userId, today }: { userId: string; today: string }) {
  return <StepTrackerLog key={userId} storageKey={`bandstrong-steps:${userId}`} today={today} />;
}

function StepTrackerLog({ storageKey, today }: { storageKey: string; today: string }) {
  const headingId = useId();
  const [log, setLog] = useState<StepLog>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) return JSON.parse(saved) as StepLog;
    } catch {
      // The tracker still renders when browser storage is unavailable.
    }
    return { goal: null, entries: {} };
  });
  const [selectedDay, setSelectedDay] = useState("");
  const day = selectedDay || today;
  const [stepsInput, setStepsInput] = useState<string | null>(null);
  const [goalInput, setGoalInput] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [importing, setImporting] = useState(false);

  const stepsValue = stepsInput ?? (log.entries[day]?.toString() ?? "");
  const goalValue = goalInput ?? (log.goal?.toString() ?? "");
  const goal = log.goal;
  const todaySteps = log.entries[today];
  const recentDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${today}T12:00:00`);
    date.setDate(date.getDate() - index);
    return { key: localDateKey(date), label: dateFormat.format(date) };
  });
  const csv = ["date,steps", ...Object.keys(log.entries).sort().map((date) => `${date},${log.entries[date]}`)].join("\n");
  const inputClassName = "w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-2 text-sm text-zinc-100";

  function save(next: StepLog, message: string) {
    setError("");
    setNotice("");
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setLog(next);
      setNotice(message);
    } catch {
      setError("Couldn’t save steps in this browser.");
    }
  }

  function saveSteps(event: FormEvent) {
    event.preventDefault();
    const steps = Number(stepsValue);
    if (!stepsValue || !isStepCount(steps) || day > today) return;
    save({ ...log, entries: { ...log.entries, [day]: steps } }, "Steps saved.");
  }

  function saveGoal(event: FormEvent) {
    event.preventDefault();
    const value = Number(goalValue);
    if (value <= 0 || !isStepCount(value)) return;
    save({ ...log, goal: value }, "Daily goal saved.");
  }

  async function importCsv(file: File) {
    setImporting(true);
    setNotice("");
    setError("");
    try {
      if (file.size > 1024 * 1024) throw new Error("Choose a CSV smaller than 1 MB.");
      const entries = parseStepCsv(await file.text(), today);
      const count = Object.keys(entries).length;
      if (!count) throw new Error("The CSV contains no daily step totals.");
      save({ ...log, entries: { ...log.entries, ...entries } }, `Imported ${count} ${count === 1 ? "day" : "days"}.`);
      setStepsInput(null);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Couldn’t read the CSV.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <section aria-labelledby={headingId}>
      <Card className="space-y-4">
        <div>
          <h2 id={headingId} className="font-semibold text-zinc-100">Step tracker</h2>
          <p className="text-sm text-zinc-400">Enter daily totals from your phone or watch. Your step log is saved in this browser.</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-4">
            <div>
              <p className="text-sm text-zinc-400">Today’s steps</p>
              <p className="text-2xl font-bold tabular-nums text-emerald-400">
                {todaySteps === undefined ? "—" : numberFormat.format(todaySteps)}
                {goal !== null && <span className="text-sm font-normal text-zinc-400"> / {numberFormat.format(goal)}</span>}
              </p>
              {goal !== null && (
                <progress className="mt-1 w-full accent-emerald-500" aria-label="Today’s step goal progress" value={Math.min(todaySteps ?? 0, goal)} max={goal} />
              )}
            </div>
            <form className="flex flex-wrap items-end gap-2" onSubmit={saveSteps}>
              <label className="text-xs text-zinc-300">
                Date
                <input className={inputClassName} type="date" max={today} value={day} onChange={(event) => {
                  setSelectedDay(event.target.value);
                  setStepsInput(null);
                }} />
              </label>
              <label className="w-28 text-xs text-zinc-300">
                Step count
                <input className={inputClassName} type="number" min="0" step="1" required value={stepsValue} onChange={(event) => setStepsInput(event.target.value)} />
              </label>
              <Button size="sm" type="submit" disabled={importing}>Save steps</Button>
            </form>
            <form className="flex items-end gap-2" onSubmit={saveGoal}>
              <label className="w-28 text-xs text-zinc-300">
                Daily goal
                <input className={inputClassName} type="number" min="1" step="1" required value={goalValue} onChange={(event) => setGoalInput(event.target.value)} />
              </label>
              <Button size="sm" type="submit" variant="secondary" disabled={importing}>Save goal</Button>
            </form>
          </div>
          <div>
            <h3 className="text-sm font-medium text-zinc-200">Last 7 days</h3>
            <ul aria-label="Last 7 days" className="mt-1 divide-y divide-zinc-800 text-sm">
              {recentDays.map(({ key, label }) => (
                <li key={key} className="flex justify-between gap-2 py-1">
                  <time dateTime={key} className="text-zinc-400">{label}</time>
                  <span className="tabular-nums text-zinc-200">{log.entries[key] === undefined ? "—" : numberFormat.format(log.entries[key])}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-3 border-t border-zinc-800 pt-3">
          <label className="grid gap-1 text-xs text-zinc-300">
            Import step CSV
            <input type="file" accept=".csv,text/csv" disabled={importing} className="max-w-full text-xs" onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void importCsv(file);
              event.target.value = "";
            }} />
          </label>
          <a download="bandstrong-steps.csv" href={`data:text/csv;charset=utf-8,${encodeURIComponent(csv)}`} className="text-sm text-emerald-400 underline">Download CSV</a>
        </div>
        <p className="text-xs text-zinc-400">CSV columns are date and steps. Use YYYY-MM-DD dates. Imported totals replace saved totals for matching dates.</p>
        {notice && <p role="status" className="text-sm text-emerald-400">{notice}</p>}
        {error && <p role="alert" className="text-sm text-rose-400">{error}</p>}
      </Card>
    </section>
  );
}
