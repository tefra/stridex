import { useShallow } from "zustand/react/shallow";

import useWorkoutStore from "@/stores/useWorkoutStore";
import { calculateStats } from "@/utils/stats";

import type { Dayjs } from "dayjs";

import type { Stats } from "@/utils/stats";

const useStats = (days: Dayjs[]): Stats => {
  const workouts = useWorkoutStore(
    useShallow((state) =>
      days.flatMap((day) => state.getWorkouts(day.format("YYYY-MM-DD")))
    )
  );

  return calculateStats(workouts);
};

export default useStats;
