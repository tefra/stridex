import dayjs from "dayjs";
import { describe, expect, it } from "vitest";

import {
  averageWeeklyDistance,
  calculateStats,
  isDistanceSpike,
  loadColor,
  longestRecentRun,
} from "@/utils/stats";

import type { Step, Workout } from "@/schemas";

const workout = (step: Partial<Step>): Workout => ({
  id: "a",
  description: "a",
  steps: [
    {
      pace: "easy",
      durationValue: 10,
      durationUnit: "km",
      repetitions: 1,
      recoveryValue: 0,
      recoveryUnit: "sec",
      ...step,
    },
  ],
});

describe("calculateStats", () => {
  it("splits distance into easy and hard", () => {
    const workouts = [
      workout({ durationValue: 8 }),
      workout({ pace: "tempo", durationValue: 2 }),
    ];

    expect(calculateStats(workouts)).toEqual({
      total: 10,
      easy: 8,
      hard: 2,
      easyPercent: 80,
      hardPercent: 20,
    });
  });

  it("counts recovery distance as easy", () => {
    const intervals = workout({
      pace: "threshold",
      durationValue: 1000,
      durationUnit: "m",
      repetitions: 6,
      recoveryValue: 400,
      recoveryUnit: "m",
    });

    const stats = calculateStats([intervals]);

    expect(stats.hard).toBeCloseTo(6);
    expect(stats.easy).toBeCloseTo(2.4);
    expect(stats.total).toBeCloseTo(8.4);
  });

  it("leaves out the last recovery when it is skipped", () => {
    const intervals = workout({
      pace: "threshold",
      durationValue: 1,
      repetitions: 6,
      recoveryValue: 400,
      recoveryUnit: "m",
      skipLastRecovery: true,
    });

    expect(calculateStats([intervals]).easy).toBeCloseTo(2);
  });

  it("ignores timed recoveries", () => {
    const intervals = workout({
      durationValue: 1,
      repetitions: 6,
      recoveryValue: 90,
    });

    expect(calculateStats([intervals]).total).toBe(6);
  });
});

describe("averageWeeklyDistance", () => {
  it("averages the previous 4 weeks and nothing else", () => {
    const workouts = {
      "2026-11-22": [workout({ durationValue: 100 })],
      "2026-11-23": [workout({ durationValue: 10 })],
      "2026-12-01": [workout({ durationValue: 20 })],
      "2026-12-08": [workout({ durationValue: 30 })],
      "2026-12-20": [workout({ durationValue: 40 })],
      "2026-12-21": [workout({ durationValue: 100 })],
    };

    expect(averageWeeklyDistance(workouts, dayjs("2026-12-21"))).toBe(25);
  });

  it("counts empty weeks after the first workout as zero", () => {
    const workouts = { "2026-11-23": [workout({ durationValue: 40 })] };

    expect(averageWeeklyDistance(workouts, dayjs("2026-12-21"))).toBe(10);
  });

  it("leaves out weeks before the first workout", () => {
    const workouts = {
      "2026-12-08": [workout({ durationValue: 20 })],
      "2026-12-15": [workout({ durationValue: 30 })],
    };

    expect(averageWeeklyDistance(workouts, dayjs("2026-12-21"))).toBe(25);
  });

  it("has no average without earlier weeks", () => {
    const workouts = { "2026-12-21": [workout({})] };

    expect(averageWeeklyDistance(workouts, dayjs("2026-12-21"))).toBeNull();
    expect(averageWeeklyDistance({}, dayjs("2026-12-21"))).toBeNull();
  });
});

describe("longestRecentRun", () => {
  it("finds the longest run in the previous 30 days", () => {
    const workouts = {
      "2026-11-23": [workout({ durationValue: 30 })],
      "2026-11-24": [workout({ durationValue: 18 })],
      "2026-12-10": [
        workout({ durationValue: 8 }),
        workout({ durationValue: 12 }),
      ],
      "2026-12-24": [workout({ durationValue: 25 })],
      "2026-12-25": [workout({ durationValue: 40 })],
    };

    expect(longestRecentRun(workouts, "2026-12-24")).toBe(18);
  });

  it("is zero without recent runs", () => {
    expect(longestRecentRun({}, "2026-12-24")).toBe(0);
  });
});

describe("isDistanceSpike", () => {
  it.each([
    [11, 10, false],
    [7.7, 7, false],
    [11.1, 10, true],
    [9, 10, false],
    [10, 0, false],
  ])("%s km after %s km is %s", (distance, longest, expected) => {
    expect(isDistanceSpike(distance, longest)).toBe(expected);
  });
});

describe("loadColor", () => {
  it.each([
    [null, "dimmed"],
    [-40, "dimmed"],
    [0, "dimmed"],
    [15, "green"],
    [15.1, "yellow"],
    [30, "yellow"],
    [30.1, "red"],
  ])("maps %s to %s", (delta, color) => {
    expect(loadColor(delta)).toBe(color);
  });
});
