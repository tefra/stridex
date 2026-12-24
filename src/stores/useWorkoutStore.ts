import { del as idel, get as iget, set as iset } from "idb-keyval";
import { v7 as uuid7 } from "uuid";
import { create } from "zustand";
import {
  createJSONStorage,
  persist,
  subscribeWithSelector,
} from "zustand/middleware";
import { immer } from "zustand/middleware/immer";

import type { Workout } from "@/schemas";
import type { WorkoutsByDate } from "@/utils/mergeWorkouts";

interface WorkoutState {
  workouts: WorkoutsByDate;
  // Drive content local already includes, stored here so both persist together
  synced: { fileId: string; workouts: WorkoutsByDate } | null;
}

interface WorkoutActions {
  getWorkouts: (date: string) => Workout[];
  saveWorkout: (date: string, workout: Workout) => void;
  deleteWorkout: (date: string, id: string) => void;
  moveWorkout: (from: string, to: string, id: string) => void;
  reorderWorkouts: (date: string, activeId: string, overId: string) => void;
}

type WorkoutStore = WorkoutState & WorkoutActions;

const useWorkoutStore = create<WorkoutStore>()(
  persist(
    immer(
      subscribeWithSelector((set, get) => ({
        workouts: {},
        synced: null,
        getWorkouts: (date) => get().workouts[date] || [],
        saveWorkout: (date: string, data: Workout) => {
          set((draft) => {
            if (!draft.workouts[date]) {
              draft.workouts[date] = [];
            }

            const workouts = draft.workouts[date];
            const existingIndex = workouts.findIndex((w) => w.id === data.id);

            if (existingIndex !== -1) {
              workouts[existingIndex] = data;
            } else {
              workouts.push({ ...data, id: uuid7() });
            }
          });
        },
        deleteWorkout: (date: string, workoutId: string) => {
          set((draft) => {
            if (draft.workouts[date]) {
              draft.workouts[date] = draft.workouts[date].filter(
                (w) => w.id !== workoutId
              );
              if (draft.workouts[date].length === 0) {
                delete draft.workouts[date];
              }
            }
          });
        },
        moveWorkout: (from, to, id) => {
          const workout = get()
            .getWorkouts(from)
            .find((w) => w.id === id);
          if (!workout) return;
          set((draft) => {
            // A new id keeps ids unique if a sync later restores the original
            (draft.workouts[to] ??= []).push({ ...workout, id: uuid7() });
            draft.workouts[from] = draft.workouts[from].filter(
              (w) => w.id !== id
            );
            if (draft.workouts[from].length === 0) delete draft.workouts[from];
          });
        },
        reorderWorkouts: (date, activeId, overId) =>
          set((draft) => {
            const dayWorkouts = draft.workouts[date];
            if (!dayWorkouts) return;
            const oldIndex = dayWorkouts.findIndex((w) => w.id === activeId);
            const newIndex = dayWorkouts.findIndex((w) => w.id === overId);

            if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex)
              return;

            const [moved] = dayWorkouts.splice(oldIndex, 1);
            dayWorkouts.splice(newIndex, 0, moved);
          }),
      }))
    ),
    {
      name: "stridex-workouts",
      storage: createJSONStorage(() => ({
        getItem: async (name) => {
          const val = await iget<string>(name);
          return val ?? null;
        },
        setItem: async (name, value) => {
          await iset(name, value);
        },
        removeItem: async (name) => {
          await idel(name);
        },
      })),
    }
  )
);

export default useWorkoutStore;
