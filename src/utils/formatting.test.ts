import { createInstance } from "i18next";
import { beforeAll, describe, expect, it } from "vitest";

import {
  calculatePercentDelta,
  stepShorthand,
  workoutMainStep,
  workoutShorthand,
} from "@/utils/formatting";

// eslint-disable-next-line import-x/extensions -- JSON needs its extension
import en from "../../public/locales/en.json";

import type { Step } from "@/schemas";

const i18n = createInstance();

const step = (overrides: Partial<Step> = {}): Step => ({
  pace: "easy",
  durationValue: 5,
  durationUnit: "km",
  repetitions: 1,
  recoveryValue: 0,
  recoveryUnit: "sec",
  ...overrides,
});

describe("formatting", () => {
  beforeAll(async () => {
    await i18n.init({ lng: "en", resources: { en: { translation: en } } });
  });

  it("stepShorthand abbreviates a single run", () => {
    expect(stepShorthand(step(), i18n.t, true)).toBe("EZ 5km");
  });

  it("stepShorthand shows time in minutes", () => {
    const timed = step({ durationValue: 2700, durationUnit: "sec" });

    expect(stepShorthand(timed, i18n.t)).toBe("Easy 45 min");
  });

  it("stepShorthand includes the recovery unless told to skip it", () => {
    const intervals = step({
      pace: "threshold",
      durationValue: 1,
      repetitions: 6,
      recoveryValue: 400,
      recoveryUnit: "m",
    });

    expect(stepShorthand(intervals, i18n.t)).toBe("6×1km @ Threshold [400m]");
    expect(stepShorthand(intervals, i18n.t, true, true)).toBe("6×1km @ TH");
  });

  it("workoutShorthand joins the steps", () => {
    const steps = [step({ pace: "warmup", durationValue: 2 }), step()];

    expect(workoutShorthand({ id: "a", description: "a", steps }, i18n.t)).toBe(
      "Warm-Up 2km + Easy 5km"
    );
  });

  it("workoutMainStep picks the hardest step", () => {
    const hardest = step({ pace: "threshold" });
    const steps = [step({ pace: "warmup" }), hardest, step({ pace: "tempo" })];

    expect(workoutMainStep({ id: "a", description: "a", steps })).toBe(hardest);
  });

  it.each([
    [55, 50, 10],
    [25, 50, -50],
    [10, 0, null],
    [0, 0, 0],
  ])("calculatePercentDelta from %s against %s is %s", (now, before, delta) => {
    expect(calculatePercentDelta(now, before)).toBe(delta);
  });
});
