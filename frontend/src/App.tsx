import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { AppShell } from "@/components/layout/AppShell";
import { AuthPage } from "@/pages/AuthPage";
import { HomePage } from "@/pages/HomePage";
import { ExercisesPage } from "@/pages/ExercisesPage";
import { WorkoutsPage } from "@/pages/WorkoutsPage";
import { WorkoutBuilderPage } from "@/pages/WorkoutBuilderPage";
import { WorkoutPlayerPage } from "@/pages/WorkoutPlayerPage";
import { NutritionPage } from "@/pages/NutritionPage";
import { BodyStatsPage } from "@/pages/BodyStatsPage";
import { HabitsRemindersPage } from "@/pages/HabitsRemindersPage";
import { EducationPage } from "@/pages/EducationPage";
import { ProfilePage } from "@/pages/ProfilePage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      retry: 1,
    },
  },
});

const AppRoutes: React.FC = () => {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="*" element={<AuthPage />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/workouts" element={<WorkoutsPage />} />
        <Route path="/workouts/new" element={<WorkoutBuilderPage />} />
        <Route path="/workouts/:id/edit" element={<WorkoutBuilderPage />} />
        <Route path="/exercises" element={<ExercisesPage />} />
        <Route path="/nutrition" element={<NutritionPage />} />
        <Route path="/body" element={<BodyStatsPage />} />
        <Route path="/habits" element={<HabitsRemindersPage />} />
        <Route path="/education" element={<EducationPage />} />
        <Route path="/profile" element={<ProfilePage />} />
      </Route>
      <Route path="/session/:sessionId" element={<WorkoutPlayerPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export const App: React.FC = () => (
  <ThemeProvider>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
