import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it } from "vitest";
import { StepTracker } from "@/components/activity/StepTracker";
import { parseStepCsv } from "@/lib/steps";

beforeEach(() => localStorage.clear());

it("saves a daily total and goal, then replaces the total when corrected", () => {
  const view = render(<StepTracker userId="athlete" today="2026-12-11" />);
  fireEvent.change(screen.getByLabelText("Daily goal"), { target: { value: "8000" } });
  fireEvent.click(screen.getByRole("button", { name: "Save goal" }));
  fireEvent.change(screen.getByLabelText("Step count"), { target: { value: "4000" } });
  fireEvent.click(screen.getByRole("button", { name: "Save steps" }));
  expect(screen.getByRole("progressbar")).toHaveValue(4000);
  expect(screen.getByRole("progressbar")).toHaveAttribute("max", "8000");
  view.unmount();

  render(<StepTracker userId="athlete" today="2026-12-11" />);
  expect(screen.getByLabelText("Step count")).toHaveValue(4000);
  fireEvent.change(screen.getByLabelText("Step count"), { target: { value: "5000" } });
  fireEvent.click(screen.getByRole("button", { name: "Save steps" }));
  expect(within(screen.getByRole("list", { name: "Last 7 days" })).getByText("5,000")).toBeInTheDocument();
  expect(screen.getByRole("progressbar")).toHaveValue(5000);
});

it("keeps step logs separate by account", () => {
  const view = render(<StepTracker userId="first" today="2026-12-11" />);
  fireEvent.change(screen.getByLabelText("Step count"), { target: { value: "3000" } });
  fireEvent.click(screen.getByRole("button", { name: "Save steps" }));
  view.rerender(<StepTracker userId="second" today="2026-12-11" />);
  expect(screen.getByLabelText("Step count")).toHaveValue(null);
});

it("imports daily CSV totals, validating dates and counts before saving", () => {
  expect(parseStepCsv("date,steps\r\n2026-12-10,3500\r\n2026-12-10,4200", "2026-12-11"))
    .toEqual({ "2026-12-10": 4200 });
  expect(() => parseStepCsv("date,steps\n2026-02-30,100", "2026-12-11")).toThrow("Row 2");
  expect(() => parseStepCsv("date,steps\n2026-12-10,-1", "2026-12-11")).toThrow("Row 2");
  expect(() => parseStepCsv("date,steps\n2026-12-12,100", "2026-12-11")).toThrow("Row 2");
});
