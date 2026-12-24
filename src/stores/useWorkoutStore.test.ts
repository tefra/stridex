import { beforeEach, describe, expect, it, vi } from "vitest";

import useWorkoutStore from "@/stores/useWorkoutStore";

import type { Workout } from "@/schemas";

vi.mock("idb-keyval", () => ({
  get: vi.fn(async () => undefined),
  set: vi.fn(async () => undefined),
  del: vi.fn(async () => undefined),
}));

const workout = (id: string, description = id): Workout => ({
  id,
  description,
  steps: [],
});

describe("useWorkoutStore", () => {
  beforeEach(() => {
    useWorkoutStore.setState({ workouts: {}, synced: null });
  });

  it("saveWorkout adds a new workout with its own id", () => {
    const { saveWorkout, getWorkouts } = useWorkoutStore.getState();

    saveWorkout("2026-12-24", workout("", "first"));
    saveWorkout("2026-12-24", workout("", "second"));

    const [first, second] = getWorkouts("2026-12-24");
    expect([first.description, second.description]).toEqual([
      "first",
      "second",
    ]);
    expect(first.id).not.toBe("");
    expect(first.id).not.toBe(second.id);
  });

  it("saveWorkout updates an existing workout in place", () => {
    const { saveWorkout, getWorkouts } = useWorkoutStore.getState();
    useWorkoutStore.setState({
      workouts: { "2026-12-24": [workout("a"), workout("b")] },
    });

    saveWorkout("2026-12-24", workout("a", "edited"));

    expect(getWorkouts("2026-12-24")).toEqual([
      workout("a", "edited"),
      workout("b"),
    ]);
  });

  it("deleteWorkout removes the workout, and the day once it is empty", () => {
    const { deleteWorkout } = useWorkoutStore.getState();
    useWorkoutStore.setState({
      workouts: { "2026-12-24": [workout("a"), workout("b")] },
    });

    deleteWorkout("2026-12-24", "a");
    expect(useWorkoutStore.getState().workouts).toEqual({
      "2026-12-24": [workout("b")],
    });

    deleteWorkout("2026-12-24", "b");
    expect(useWorkoutStore.getState().workouts).toEqual({});
  });

  it("moveWorkout appends to the target day under a new id", () => {
    const { moveWorkout, getWorkouts } = useWorkoutStore.getState();
    useWorkoutStore.setState({
      workouts: {
        "2026-12-24": [workout("a"), workout("b")],
        "2026-12-25": [workout("c")],
      },
    });

    moveWorkout("2026-12-24", "2026-12-25", "a");

    const moved = getWorkouts("2026-12-25");
    expect(getWorkouts("2026-12-24")).toEqual([workout("b")]);
    expect(moved.map((w) => w.description)).toEqual(["c", "a"]);
    expect(moved[1].id).not.toBe("a");
  });

  it("moveWorkout drops the source day once it is empty", () => {
    const { moveWorkout } = useWorkoutStore.getState();
    useWorkoutStore.setState({ workouts: { "2026-12-24": [workout("a")] } });

    moveWorkout("2026-12-24", "2026-12-25", "a");

    expect(Object.keys(useWorkoutStore.getState().workouts)).toEqual([
      "2026-12-25",
    ]);
  });

  it("moveWorkout ignores a workout that is gone", () => {
    const { moveWorkout } = useWorkoutStore.getState();
    const workouts = { "2026-12-24": [workout("a")] };
    useWorkoutStore.setState({ workouts });

    moveWorkout("2026-12-24", "2026-12-25", "missing");

    expect(useWorkoutStore.getState().workouts).toEqual(workouts);
  });

  it.each([
    ["a", "c", ["b", "c", "a"]],
    ["c", "a", ["c", "a", "b"]],
    ["a", "missing", ["a", "b", "c"]],
  ])("reorderWorkouts moves %s to %s", (activeId, overId, expected) => {
    const { reorderWorkouts, getWorkouts } = useWorkoutStore.getState();
    useWorkoutStore.setState({
      workouts: { "2026-12-24": [workout("a"), workout("b"), workout("c")] },
    });

    reorderWorkouts("2026-12-24", activeId, overId);

    expect(getWorkouts("2026-12-24").map((w) => w.id)).toEqual(expected);
  });
});
