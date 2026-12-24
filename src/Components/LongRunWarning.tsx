import { Tooltip } from "@mantine/core";
import { IconAlertTriangle } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

import useWorkoutStore from "@/stores/useWorkoutStore";
import {
  calculateStats,
  isDistanceSpike,
  longestRecentRun,
} from "@/utils/stats";

import type React from "react";

import type { Workout } from "@/schemas";

interface Props {
  date: string;
  workout: Workout;
}

const LongRunWarning: React.FC<Props> = ({ date, workout }) => {
  const { t } = useTranslation();
  const longest = useWorkoutStore((state) =>
    longestRecentRun(state.workouts, date)
  );
  const distance = calculateStats([workout]).total;

  if (!isDistanceSpike(distance, longest)) return null;

  return (
    <Tooltip
      multiline
      events={{ hover: true, focus: true, touch: true }}
      maw={260}
      label={t("workout.longRunWarning", {
        distance: distance.toFixed(1),
        percent: Math.round((distance / longest - 1) * 100),
        longest: longest.toFixed(1),
      })}
    >
      <IconAlertTriangle
        color="var(--mantine-color-orange-6)"
        size={14}
        style={{ flexShrink: 0, marginLeft: 4 }}
      />
    </Tooltip>
  );
};

export default LongRunWarning;
