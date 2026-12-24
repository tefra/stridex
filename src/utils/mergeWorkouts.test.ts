import { describe, expect, it } from "vitest";

import { mergeWorkouts } from "@/utils/mergeWorkouts";

import type { Workout } from "@/schemas";

const workout = (id: string, description = id): Workout => ({
  id,
  description,
  steps: [],
});

describe("mergeWorkouts", () => {
  it("applies a remote delete when local is unchanged", () => {
    const synced = { "2026-12-24": [workout("a"), workout("b")] };
    const remote = { "2026-12-24": [workout("b")] };

    expect(mergeWorkouts(synced, synced, remote)).toEqual(remote);
  });

  it("drops the day when its last workout is deleted remotely", () => {
    const synced = { "2026-12-24": [workout("a")] };

    expect(mergeWorkouts(synced, synced, {})).toEqual({});
  });

  it("keeps a local delete when remote is unchanged", () => {
    const synced = { "2026-12-24": [workout("a"), workout("b")] };
    const local = { "2026-12-24": [workout("b")] };

    expect(mergeWorkouts(synced, local, synced)).toEqual(local);
  });

  it("applies a remote delete next to a local addition on the same day", () => {
    const synced = { "2026-12-24": [workout("a")] };
    const local = { "2026-12-24": [workout("a"), workout("b")] };

    expect(mergeWorkouts(synced, local, {})).toEqual({
      "2026-12-24": [workout("b")],
    });
  });

  it("keeps additions from both sides", () => {
    const local = { "2026-12-24": [workout("a")] };
    const remote = {
      "2026-12-24": [workout("b")],
      "2026-12-25": [workout("c")],
    };

    expect(mergeWorkouts({}, local, remote)).toEqual({
      "2026-12-24": [workout("a"), workout("b")],
      "2026-12-25": [workout("c")],
    });
  });

  it("keeps a local edit over a remote delete", () => {
    const synced = { "2026-12-24": [workout("a")] };
    const local = { "2026-12-24": [workout("a", "edited")] };

    expect(mergeWorkouts(synced, local, {})).toEqual(local);
  });

  it("keeps a remote edit over a local delete", () => {
    const synced = { "2026-12-24": [workout("a")] };
    const remote = { "2026-12-24": [workout("a", "edited")] };

    expect(mergeWorkouts(synced, {}, remote)).toEqual(remote);
  });

  it("prefers the local edit when both sides edited the same workout", () => {
    const synced = { "2026-12-24": [workout("a")] };
    const local = { "2026-12-24": [workout("a", "local")] };
    const remote = { "2026-12-24": [workout("a", "remote")] };

    expect(mergeWorkouts(synced, local, remote)).toEqual(local);
  });

  it("combines edits to different workouts", () => {
    const synced = { "2026-12-24": [workout("a"), workout("b")] };
    const local = { "2026-12-24": [workout("a", "local"), workout("b")] };
    const remote = { "2026-12-24": [workout("a"), workout("b", "remote")] };

    expect(mergeWorkouts(synced, local, remote)).toEqual({
      "2026-12-24": [workout("a", "local"), workout("b", "remote")],
    });
  });

  it("keeps a reorder from either side", () => {
    const synced = { "2026-12-24": [workout("a"), workout("b")] };
    const reordered = { "2026-12-24": [workout("b"), workout("a")] };

    expect(mergeWorkouts(synced, reordered, synced)).toEqual(reordered);
    expect(mergeWorkouts(synced, synced, reordered)).toEqual(reordered);
  });
});
