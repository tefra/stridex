import { Group, Paper, SimpleGrid, Stack, Text, Tooltip } from "@mantine/core";
import { useTranslation } from "react-i18next";

import Day from "@/Components/Day";
import useStats from "@/hooks/useStats";
import useWorkoutStore from "@/stores/useWorkoutStore";
import { calculatePercentDelta } from "@/utils/formatting";
import { averageWeeklyDistance, loadColor } from "@/utils/stats";

import type { Dayjs } from "dayjs";
import type React from "react";

interface Props {
  startDay: Dayjs;
  month: number;
  year: number;
}

const Week: React.FC<Props> = ({ startDay, year, month }) => {
  const { t } = useTranslation();
  const days = Array.from({ length: 7 }, (_, i) => startDay.add(i, "day"));
  const stats = useStats(days);
  const average = useWorkoutStore((state) =>
    averageWeeklyDistance(state.workouts, startDay)
  );
  const isEmpty = stats.total === 0;
  const exactDelta =
    average === null ? null : calculatePercentDelta(stats.total, average);
  const delta = exactDelta === null ? null : Math.round(exactDelta);
  const formatDelta = () => {
    if (isEmpty) return "–";
    if (delta === null) return t("week.na");
    return `${delta > 0 ? "+" : ""}${delta}%`;
  };
  const ratioColor = stats.easyPercent < 80 ? "yellow" : "green";

  const summaries = [
    {
      label: t("week.total"),
      value: `${stats.total.toFixed(1)}km`,
      color: "indigo",
    },
    {
      label: t("week.easy"),
      value: `${stats.easy.toFixed(1)}km`,
      color: "teal",
    },
    {
      label: t("week.hard"),
      value: `${stats.hard.toFixed(1)}km`,
      color: "orange",
    },
    {
      label: t("week.ratio"),
      value: isEmpty ? "–" : `${stats.easyPercent}/${stats.hardPercent}`,
      color: isEmpty ? "dimmed" : ratioColor,
    },
  ];

  return (
    <SimpleGrid cols={{ base: 1, sm: 8 }} mb="lg" spacing="xs">
      {days.map((day) => (
        <Day
          key={day.format("YYYY-MM-DD")}
          current={day.year() === year && day.month() === month}
          date={day}
        />
      ))}
      <Paper
        style={{
          display: "flex",
          flexDirection: "column",
        }}
      >
        <Stack gap={0}>
          <Text c="dimmed" fw={700} hiddenFrom="sm" mb="xs" size="sm">
            {t("week.summary")}
          </Text>
          {summaries.map((item) => (
            <Group key={item.label} gap={4} justify="space-between">
              <Text fw={600} size="sm" ta="right">
                {item.label}:
              </Text>
              <Text c={item.color} fw={700} size="sm" ta="left">
                {item.value}
              </Text>
            </Group>
          ))}
          <Tooltip label={t("week.vsAverageHint")}>
            <Group gap={4} justify="space-between">
              <Text fw={600} size="sm" ta="right">
                {t("week.vsAverage")}:
              </Text>
              <Text c={loadColor(delta)} fw={700} size="sm" ta="left">
                {formatDelta()}
              </Text>
            </Group>
          </Tooltip>
        </Stack>
      </Paper>
    </SimpleGrid>
  );
};

export default Week;
