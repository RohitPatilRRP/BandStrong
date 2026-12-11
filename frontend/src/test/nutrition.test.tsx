import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { apiRequest } from "@/lib/api";
import { NutritionPage } from "@/pages/NutritionPage";

vi.mock("@/lib/api", () => ({ apiRequest: vi.fn() }));

it("opens a previous food log and refreshes its suggestions after adding a meal", async () => {
  const day = "2020-01-15";
  const suggestionsPath = `/nutrition/recommendations?log_date=${day}&dietary_preference=vegetarian`;
  let logged = false;
  vi.mocked(apiRequest).mockImplementation(async (path, options) => {
    if (path.startsWith("/foods?")) return [{ id: "poha", name: "Poha", data_confidence: "verified_ifct" }];
    if (options?.method === "POST") {
      logged = true;
      return {};
    }
    if (path.startsWith("/nutrition/recommendations")) {
      return { remaining_calories: logged ? 1800 : 2000, suggestions: [] };
    }
    return { logs: [], total_calories: 0 };
  });

  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={queryClient}><NutritionPage /></QueryClientProvider>);

  fireEvent.change(screen.getByLabelText("Food log date"), { target: { value: day } });
  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(`/nutrition/logs?log_date=${day}`));
  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith(suggestionsPath));
  fireEvent.click(await screen.findByRole("button", { name: "Log Poha" }));

  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith("/nutrition/logs", {
    method: "POST",
    body: JSON.stringify({ log_date: day, meal_slot: "breakfast", food_id: "poha", servings: 1 }),
  }));
  expect(await screen.findByText(/Remaining: 1800 kcal/)).toBeInTheDocument();
});
