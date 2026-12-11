export type StepLog = {
  goal: number | null;
  entries: Record<string, number>;
};

export function isStepCount(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 0;
}

export function parseStepCsv(csv: string, today: string): StepLog["entries"] {
  const [header, ...rows] = csv.trim().split(/\r?\n/);
  if (header.toLowerCase() !== "date,steps") {
    throw new Error("Use a CSV with the header date,steps.");
  }

  const entries: StepLog["entries"] = {};
  rows.forEach((row, index) => {
    if (!row.trim()) return;
    const [date, steps, extra] = row.split(",").map((field) => field.trim());
    const parsedDate = new Date(date + "T00:00:00Z");
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !Number.isFinite(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== date ||
      date > today ||
      !/^\d+$/.test(steps ?? "") ||
      !isStepCount(Number(steps)) ||
      extra !== undefined
    ) {
      throw new Error(`Row ${index + 2} needs a valid date and a whole, non-negative step count.`);
    }
    entries[date] = Number(steps);
  });
  return entries;
}
