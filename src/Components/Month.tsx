import { useState } from "react";

import {
  closestCorners,
  DndContext,
  DragOverlay,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  ActionIcon,
  Box,
  Button,
  Group,
  Popover,
  SimpleGrid,
  Text,
  Tooltip,
} from "@mantine/core";
import { MonthPicker } from "@mantine/dates";
import { useDisclosure } from "@mantine/hooks";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import dayjs from "dayjs";
import isoWeek from "dayjs/plugin/isoWeek";
import weekday from "dayjs/plugin/weekday";
import { useTranslation } from "react-i18next";

import ActiveWorkout from "@/Components/ActiveWorkout";
import Week from "@/Components/Week";
import useWorkoutStore from "@/stores/useWorkoutStore";

import type { CollisionDetection, DragEndEvent } from "@dnd-kit/core";
import type { Dayjs } from "dayjs";
import type React from "react";

import type { Workout } from "@/schemas";

dayjs.extend(weekday);
dayjs.extend(isoWeek);

const detectCollision: CollisionDetection = (args) => {
  const { active, droppableContainers } = args;
  const sourceDate = active.data.current?.date;
  const otherDays = droppableContainers.filter(
    ({ data }) =>
      data.current?.type === "day" && data.current.date !== sourceDate
  );
  const sameDayWorkouts = droppableContainers.filter(
    ({ data }) =>
      data.current?.type === "workout" && data.current.date === sourceDate
  );

  const hovered = pointerWithin({ ...args, droppableContainers: otherDays });
  return hovered.length > 0
    ? hovered
    : closestCorners({ ...args, droppableContainers: sameDayWorkouts });
};

const Month: React.FC = () => {
  const { i18n, t } = useTranslation();
  const locale = i18n.resolvedLanguage ?? "en";
  const saveWorkout = useWorkoutStore((state) => state.saveWorkout);
  const moveWorkout = useWorkoutStore((state) => state.moveWorkout);
  const reorderWorkouts = useWorkoutStore((state) => state.reorderWorkouts);
  const sensors = useSensors(useSensor(MouseSensor), useSensor(TouchSensor));
  const [currentDateTime, setCurrentDateTime] = useState<Dayjs>(dayjs());
  const month = currentDateTime.month();
  const year = currentDateTime.year();
  const formattedMonthYear = currentDateTime.locale(locale).format("MMMM YYYY");
  const [monthPickerOpened, monthPicker] = useDisclosure(false);

  const isCurrentMonth = currentDateTime.isSame(dayjs(), "month");

  const goToToday = () => {
    setCurrentDateTime(dayjs());
    monthPicker.close();
  };

  const goToPreviousMonth = () => {
    setCurrentDateTime((prev) => prev.subtract(1, "month"));
    monthPicker.close();
  };

  const goToNextMonth = () => {
    setCurrentDateTime((prev) => prev.add(1, "month"));
    monthPicker.close();
  };

  const handleMonthPickerChange = (value: string | null) => {
    if (value) {
      setCurrentDateTime(dayjs(value));
      monthPicker.close();
    }
  };

  const mondays = (() => {
    const startOfMonth = dayjs().year(year).month(month).startOf("month");
    const endOfMonth = startOfMonth.endOf("month");
    let currentMonday = startOfMonth.startOf("isoWeek");

    const weekStarts = [];
    while (currentMonday.isBefore(endOfMonth)) {
      weekStarts.push(currentMonday);
      currentMonday = currentMonday.add(7, "day");
    }
    return weekStarts;
  })();

  const headers = (() => {
    const days = [1, 2, 3, 4, 5, 6, 7].map((i) =>
      dayjs().isoWeekday(i).locale(locale).format("dddd")
    );
    return [...days, t("week.summary")];
  })();

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const sourceWorkout = active.data.current?.workout as Workout | undefined;
    const sourceDate = active.data.current?.date as string | undefined;
    const sourceId = active.id as string;
    const targetId = over.id as string;
    const target = over.data.current;

    if (!sourceWorkout || !sourceDate) return;

    if (target?.type === "day") {
      if (target.action === "copy") {
        saveWorkout(target.date, { ...sourceWorkout, id: "" });
      } else {
        moveWorkout(sourceDate, target.date, sourceId);
      }
    } else {
      reorderWorkouts(sourceDate, sourceId, targetId);
    }
  };

  return (
    <DndContext
      collisionDetection={detectCollision}
      onDragEnd={onDragEnd}
      sensors={sensors}
    >
      <Box p={0}>
        <Popover
          onChange={(v) => (v ? monthPicker.open() : monthPicker.close())}
          opened={monthPickerOpened}
          shadow="md"
          width="auto"
        >
          <Popover.Target>
            <Group gap={0} mx="auto" my="xl" pos="relative" w="fit-content">
              <Tooltip label={t("nav.previousMonth")} position="bottom">
                <ActionIcon onClick={goToPreviousMonth}>
                  <IconChevronLeft />
                </ActionIcon>
              </Tooltip>
              <Button
                color="gray"
                onClick={monthPicker.toggle}
                px={5}
                size="compact-md"
                variant="subtle"
              >
                {formattedMonthYear}
              </Button>
              <Tooltip label={t("nav.nextMonth")} position="bottom">
                <ActionIcon onClick={goToNextMonth}>
                  <IconChevronRight />
                </ActionIcon>
              </Tooltip>
              {isCurrentMonth ? null : (
                <Button
                  left="100%"
                  ml="xs"
                  onClick={goToToday}
                  pos="absolute"
                  size="compact-sm"
                  variant="light"
                >
                  {t("nav.today")}
                </Button>
              )}
            </Group>
          </Popover.Target>
          <Popover.Dropdown>
            <MonthPicker
              allowDeselect={false}
              defaultDate={currentDateTime.toDate()}
              onChange={handleMonthPickerChange}
              value={currentDateTime.toDate()}
            />
          </Popover.Dropdown>
        </Popover>

        <SimpleGrid cols={8} mb="xs" spacing="xs" visibleFrom="sm">
          {headers.map((name, index) => (
            <Text
              key={name}
              c="dimmed"
              fw={index === 7 ? 700 : 600}
              pr={index === 7 ? "md" : 0}
              ta={index === 7 ? "right" : "center"}
            >
              {name}
            </Text>
          ))}
        </SimpleGrid>
        {mondays.map((monday) => (
          <Week
            key={monday.format("YYYY-MM-DD")}
            month={month}
            startDay={monday}
            year={year}
          />
        ))}
      </Box>
      <DragOverlay>
        <ActiveWorkout />
      </DragOverlay>
    </DndContext>
  );
};

export default Month;
