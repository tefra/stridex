import dayjs from "dayjs";

import { easyPaces } from "@/schemas";

import type { Dayjs } from "dayjs";

import type { Step, Workout } from "@/schemas";
import type { WorkoutsByDate } from "@/utils/mergeWorkouts";

export interface Stats {
  total: number;
  easy: number;
  hard: number;
  easyPercent: number;
  hardPercent: number;
}

const toKm = (value: number, unit: Step["durationUnit"]): number => {
  if (unit === "km") return value;
  if (unit === "m") return value / 1000;
  return 0;
};

const recoveryDistance = (step: Step): number => {
  if (step.repetitions === 1) return 0;
  const count = step.skipLastRecovery ? step.repetitions - 1 : step.repetitions;
  return count * toKm(step.recoveryValue, step.recoveryUnit);
};

export const calculateStats = (workouts: Workout[]): Stats => {
  let easy = 0;
  let hard = 0;

  workouts.forEach((workout) => {
    workout.steps.forEach((step) => {
      const distance =
        step.repetitions * toKm(step.durationValue, step.durationUnit);
      if (easyPaces.has(step.pace)) {
        easy += distance;
      } else {
        hard += distance;
      }
      easy += recoveryDistance(step);
    });
  });

  const total = easy + hard;
  const easyPercent = total > 0 ? Math.round((easy / total) * 100) : 0;
  const hardPercent = total > 0 ? 100 - easyPercent : 0;

  return { total, easy, hard, easyPercent, hardPercent };
};

export const averageWeeklyDistance = (
  workouts: WorkoutsByDate,
  startDay: Dayjs
): number | null => {
  const [firstDate] = Object.keys(workouts).sort();
  if (!firstDate) return null;

  const totals = [1, 2, 3, 4]
    .map((weeksAgo) => startDay.subtract(weeksAgo, "week"))
    .filter((monday) => monday.add(6, "day").format("YYYY-MM-DD") >= firstDate)
    .map((monday) => {
      const days = Array.from({ length: 7 }, (_, i) => monday.add(i, "day"));
      return calculateStats(
        days.flatMap((day) => workouts[day.format("YYYY-MM-DD")] ?? [])
      ).total;
    });
  if (totals.length === 0) return null;

  return totals.reduce((sum, total) => sum + total, 0) / totals.length;
};

// A steady +5% a week sits about 13% above its 4-week average, +10% about 26%
export const loadColor = (delta: number | null): string => {
  if (delta === null || delta <= 0) return "dimmed";
  if (delta <= 15) return "green";
  if (delta <= 30) return "yellow";
  return "red";
};

export const longestRecentRun = (
  workouts: WorkoutsByDate,
  date: string
): number => {
  const from = dayjs(date).subtract(30, "day").format("YYYY-MM-DD");
  const distances = Object.entries(workouts)
    .filter(([day]) => day >= from && day < date)
    .flatMap(([, dayWorkouts]) =>
      dayWorkouts.map((workout) => calculateStats([workout]).total)
    );

  return Math.max(0, ...distances);
};

// Overuse injuries rose above +10%: https://pmc.ncbi.nlm.nih.gov/articles/PMC12421110
export const isDistanceSpike = (distance: number, longest: number): boolean =>
  longest > 0 && Math.round(distance * 1000) > Math.round(longest * 1100);
