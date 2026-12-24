import { useDroppable } from "@dnd-kit/core";
import { Flex, Text } from "@mantine/core";
import { useTranslation } from "react-i18next";

import type React from "react";

interface Props {
  action: "move" | "copy";
  date: string;
}

const DropZone: React.FC<Props> = ({ action, date }) => {
  const { t } = useTranslation();
  const { active, over, isOver, setNodeRef } = useDroppable({
    id: `${action}-${date}`,
    data: { type: "day", action, date },
  });
  const isDayHovered =
    active?.data.current?.date !== date && over?.data.current?.date === date;

  return (
    <Flex
      ref={setNodeRef}
      align="center"
      bg={isOver ? "blue.6" : "var(--mantine-color-body)"}
      flex={1}
      opacity={isDayHovered ? 1 : 0}
      px="2xs"
      style={{
        border: "1px dashed var(--mantine-color-blue-6)",
        borderRadius: "var(--mantine-radius-md)",
      }}
    >
      <Text c={isOver ? "white" : "blue"} fw={700} size="sm">
        {t(`day.${action}Here`)}
      </Text>
    </Flex>
  );
};

export default DropZone;
