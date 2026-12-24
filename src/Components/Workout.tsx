import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Group, Text, Tooltip } from "@mantine/core";
import { modals } from "@mantine/modals";
import { IconGripVertical } from "@tabler/icons-react";
import { useTranslation } from "react-i18next";

import Editor from "@/Components/Editor";
import LongRunWarning from "@/Components/LongRunWarning";
import { paceColors } from "@/schemas";
import { workoutMainStep, workoutShorthand } from "@/utils/formatting";

import type React from "react";

import type { Workout } from "@/schemas";

interface Props {
  date: string;
  workout: Workout;
  index: number;
}

const WorkoutItem: React.FC<Props> = ({ date, workout, index }) => {
  const { t } = useTranslation();
  const mainStep = workoutMainStep(workout);
  const shorthand = workoutShorthand(workout, t);

  const {
    attributes,
    listeners,
    setNodeRef,
    isDragging,
    transform,
    transition,
  } = useSortable({
    id: workout.id,
    data: { type: "workout", date, workout },
  });
  const handleEdit = () => {
    modals.open({
      title: t("editor.titleEdit", { date, index: index + 1 }),
      size: "xl",
      children: (
        <Editor
          date={date}
          onComplete={() => modals.closeAll()}
          workout={workout}
        />
      ),
    });
  };

  return (
    <Group
      ref={setNodeRef}
      gap={0}
      justify="flex-start"
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
        flexWrap: "nowrap",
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
        {...listeners}
        {...attributes}
      />
      <Tooltip label={shorthand}>
        <Text
          c={paceColors[mainStep.pace]}
          fw={700}
          onClick={() => handleEdit()}
          size="sm"
          style={{ cursor: "pointer" }}
          truncate="end"
        >
          {workout.description}
        </Text>
      </Tooltip>
      <LongRunWarning date={date} workout={workout} />
    </Group>
  );
};

export default WorkoutItem;
