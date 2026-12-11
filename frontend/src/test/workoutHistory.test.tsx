import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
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

it("starts the Fashnex workout with the selected week's phase targets", async () => {
  const day = (start: number, sets: number, resistance: string) => ({
    day_number: 1,
    title: "Full Body A",
    phase_title: start === 1 ? "Build technique" : "Add volume",
    start_week: start,
    end_week: start + 3,
    exercises: [{
      exercise_id: "ex-band-chest-press",
      slug: "band-chest-press",
      sets,
      target_reps: "10-12",
      rest_seconds: 60,
      band_resistance: resistance,
    }],
  });
  const assignment = {
    id: "assignment-1",
    status: "active",
    current_week: 1,
    programme: {
      name: "Fashnex 12-Week Full Body",
      duration_weeks: 12,
      schedule: [day(1, 2, "Fashnex Yellow"), day(5, 3, "Fashnex · last controlled tube")],
    },
  };
  vi.mocked(apiRequest).mockImplementation(async (path) => {
    if (path === "/programs/active") return assignment;
    if (path === "/programs/assignments/assignment-1/week") return { ...assignment, current_week: 5 };
    if (path === "/sessions/start") return { id: "session-1" };
    return [];
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <MemoryRouter>
      <QueryClientProvider client={queryClient}><WorkoutsPage /></QueryClientProvider>
    </MemoryRouter>
  );

  fireEvent.change(await screen.findByLabelText("Training week"), { target: { value: "5" } });
  expect(await screen.findByText("Month 2 · Add volume")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Start Full Body A" }));
  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith("/sessions/start", expect.objectContaining({
    body: expect.stringContaining('"sets":3'),
  })));
  expect(apiRequest).toHaveBeenCalledWith("/sessions/start", expect.objectContaining({
    body: expect.stringContaining('"band_resistance":"Fashnex · last controlled tube"'),
  }));
});
