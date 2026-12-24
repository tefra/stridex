import {
  ActionIcon,
  Box,
  Flex,
  Group,
  Paper,
  Text,
  Tooltip,
  useMatches,
} from "@mantine/core";
import { modals } from "@mantine/modals";
import { IconPlus } from "@tabler/icons-react";
import dayjs from "dayjs";
import { useTranslation } from "react-i18next";

import DropZone from "@/Components/DropZone";
import Editor from "@/Components/Editor";
import Workouts from "@/Components/Workouts";

import type { Dayjs } from "dayjs";
import type React from "react";

interface Props {
  date: Dayjs;
  current: boolean;
}

const Day: React.FC<Props> = ({ date, current }) => {
  const { t, i18n } = useTranslation();
  const locale = i18n.resolvedLanguage ?? "en";

  const key = date.format("YYYY-MM-DD");
  const dayFormat = useMatches({ base: "ddd D", sm: "D" });
  const isWeekend = date.day() === 0 || date.day() === 6;
  const isToday = date.isSame(dayjs(), "day");
  const weekdayColor = isWeekend ? "red" : "default";
  const handleAddWorkout = () => {
    modals.open({
      title: t("editor.titleNew", { date: key }),
      size: "xl",
      children: (
        <Editor
          date={key}
          onComplete={() => modals.closeAll()}
          workout={{ id: "", description: "", steps: [] }}
        />
      ),
    });
  };

  return (
    <Paper
      style={{
        position: "relative",
        opacity: current ? 1 : 0.5,
        display: "flex",
        flexDirection: "column",
        borderColor: isToday ? "var(--mantine-color-blue-6)" : undefined,
      }}
    >
      <Group gap={0} justify="space-between">
        <Tooltip label={t("day.addWorkout")}>
          <ActionIcon onClick={handleAddWorkout} size="xs">
            <IconPlus />
          </ActionIcon>
        </Tooltip>
        <Text c={isToday ? "blue" : weekdayColor} fw={700} size="md">
          {date.locale(locale).format(dayFormat)}
        </Text>
      </Group>
      <Box mt="auto" pt="sm">
        <Workouts date={key} />
      </Box>
      <Flex
        direction={{ base: "row", sm: "column" }}
        gap={4}
        inset={4}
        pos="absolute"
        style={{ pointerEvents: "none", zIndex: 1 }}
      >
        <DropZone action="move" date={key} />
        <DropZone action="copy" date={key} />
      </Flex>
    </Paper>
  );
};

export default Day;
