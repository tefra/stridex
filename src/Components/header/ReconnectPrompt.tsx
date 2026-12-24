import { Avatar, Button, Dialog, Group, Stack, Text } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { useTranslation } from "react-i18next";

import type React from "react";

interface Props {
  name: string | undefined;
  picture: string | undefined;
  onReconnect: () => void;
}

const ReconnectPrompt: React.FC<Props> = ({ name, picture, onReconnect }) => {
  const { t } = useTranslation();
  const [opened, { close }] = useDisclosure(true);

  return (
    <Dialog
      withBorder
      withCloseButton
      onClose={close}
      opened={opened}
      position={{ top: 64, right: 20 }}
      shadow="md"
      size="lg"
    >
      <Stack gap="sm">
        <Group gap="sm" pr="xl" wrap="nowrap">
          <Avatar
            imageProps={{ referrerPolicy: "no-referrer" }}
            size="md"
            src={picture}
          />
          <Stack gap={0}>
            <Text fw={600} size="sm">
              {t("drive.paused")}
            </Text>
            {name ? (
              <Text c="dimmed" size="sm">
                {t("drive.continueAs", { name })}
              </Text>
            ) : null}
          </Stack>
        </Group>
        <Button fullWidth onClick={onReconnect} size="xs">
          {t("drive.reconnect")}
        </Button>
      </Stack>
    </Dialog>
  );
};

export default ReconnectPrompt;
