import { useDndContext } from "@dnd-kit/core";
import { Group, Text } from "@mantine/core";
import { IconGripVertical } from "@tabler/icons-react";

import { paceColors } from "@/schemas";
import { workoutMainStep } from "@/utils/formatting";

import type React from "react";

import type { Workout } from "@/schemas";

const ActiveWorkout: React.FC = () => {
  const { active } = useDndContext();

  if (!active?.data.current?.workout) return null;

  const workout = active.data.current.workout as Workout;
  const mainStep = workoutMainStep(workout);

  return (
    <Group
      bg="var(--mantine-color-body)"
      gap={0}
      justify="flex-start"
      maw="100%"
      pr="xs"
      w="fit-content"
      style={{
        flexWrap: "nowrap",
        borderRadius: "var(--mantine-radius-sm)",
        boxShadow: "var(--mantine-shadow-md)",
      }}
    >
      <IconGripVertical
        size="14"
        style={{
          cursor: "move",
          outline: "none",
          opacity: "0.7",
          flexShrink: 0,
        }}
      />
      <Text c={paceColors[mainStep.pace]} fw={700} size="sm" truncate="end">
        {workout.description}
      </Text>
    </Group>
  );
};

export default ActiveWorkout;
