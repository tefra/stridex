import type { Workout } from "@/schemas";

export type WorkoutsByDate = Record<string, Workout[]>;

export const isEqual = (a: unknown, b: unknown): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

const mergeDay = (
  base: Workout[],
  local: Workout[],
  remote: Workout[]
): Workout[] => {
  const ids = (workouts: Workout[]) => workouts.map((w) => w.id);
  const find = (workouts: Workout[], id: string) =>
    workouts.find((w) => w.id === id);

  const locallyArranged = !isEqual(ids(local), ids(base));
  const ordered = locallyArranged
    ? [...ids(local), ...ids(remote)]
    : [...ids(remote), ...ids(local)];

  return [...new Set(ordered)].flatMap((id) => {
    const before = find(base, id);
    const mine = find(local, id);
    const theirs = find(remote, id);

    if (isEqual(mine, before)) return theirs ?? [];
    if (isEqual(theirs, before)) return mine ?? [];
    // Changed on both sides: local wins, and an edit beats a delete
    return mine ?? theirs ?? [];
  });
};

export const mergeWorkouts = (
  base: WorkoutsByDate,
  local: WorkoutsByDate,
  remote: WorkoutsByDate
): WorkoutsByDate => {
  const dates = new Set([...Object.keys(remote), ...Object.keys(local)]);
  const days = [...dates].map((date): [string, Workout[]] => [
    date,
    mergeDay(base[date] ?? [], local[date] ?? [], remote[date] ?? []),
  ]);

  return Object.fromEntries(days.filter(([, workouts]) => workouts.length > 0));
};
