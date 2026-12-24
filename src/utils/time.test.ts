import { describe, expect, it } from "vitest";

import { formatDurationDisplay, parseDurationInput } from "@/utils/time";

describe("time", () => {
  it("parseDurationInput converts to seconds", () => {
    expect(parseDurationInput(" 01:30:15 ")).toBe(5415);
  });

  it.each([
    [0, "00:00:00"],
    [65, "0:01:05"],
    [5415, "1:30:15"],
  ])("formatDurationDisplay shows %s as %s", (seconds, expected) => {
    expect(formatDurationDisplay(seconds)).toBe(expected);
  });
});
