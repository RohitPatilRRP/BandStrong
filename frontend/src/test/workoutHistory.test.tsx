import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/api";
import { WorkoutsPage } from "@/pages/WorkoutsPage";

vi.mock("@/lib/api", () => ({ apiRequest: vi.fn() }));

it("shows completed workouts with the number of logged sets", async () => {
  vi.mocked(apiRequest).mockImplementation(async (path) => {
    if (path === "/sessions/history") {
      return [{
        id: "session-1",
        workout_name: "Morning Workout",
        status: "completed",
        started_at: "2026-01-15T09:00:00Z",
        duration_seconds: 1200,
        planned_exercises: [{ exercise_id: "squat", exercise_name: "Squat" }],
        set_logs: [
          { id: "set-1", exercise_id: "squat", reps_completed: 12, resistance_kg_est: 10 },
          { id: "set-2", exercise_id: "squat", reps_completed: 8, resistance_kg_est: 15 },
        ],
      }, {
        id: "session-2",
        workout_name: "Cancelled Workout",
        status: "cancelled",
        started_at: "2026-01-14T09:00:00Z",
        duration_seconds: 0,
        planned_exercises: [{ exercise_id: "squat", exercise_name: "Squat" }],
        set_logs: [{ id: "set-3", exercise_id: "squat", reps_completed: 99, resistance_kg_est: 50 }],
      }];
    }
    return [];
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}><WorkoutsPage /></QueryClientProvider>
    </MemoryRouter>
  );

  fireEvent.click(screen.getByRole("button", { name: "History" }));
  expect(await screen.findByText("Morning Workout")).toBeInTheDocument();
  expect(screen.getByText("Completed")).toBeInTheDocument();
  expect(screen.getByText(/2 sets · 20 min/)).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "Recent exercise bests" })).toBeInTheDocument();
  expect(screen.getByText("Squat")).toBeInTheDocument();
  expect(screen.getByText("12 reps")).toBeInTheDocument();
  expect(screen.getByText("15 kg estimated")).toBeInTheDocument();
});
