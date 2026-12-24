import {
  DrivePicker,
  DrivePickerDocsView,
} from "@googleworkspace/drive-picker-react";
import { useShallow } from "zustand/react/shallow";

import { GOOGLE_APP_ID, GOOGLE_CLIENT_ID } from "@/config";
import useAutoSyncStore from "@/stores/useAutoSyncStore";

import type React from "react";

interface Props {
  onClose: () => void;
}

const GoogleDrivePicker: React.FC<Props> = ({ onClose }) => {
  const { authToken, setAuthToken, setFileId, createFile } = useAutoSyncStore(
    useShallow((state) => ({
      authToken: state.authToken,
      setAuthToken: state.setAuthToken,
      setFileId: state.setFileId,
      createFile: state.createFile,
    }))
  );

  const handlePicked = async (e: CustomEvent) => {
    const { docs } = e.detail;
    if (!docs || docs.length === 0) return;

    const selected = docs[0];

    if (selected.mimeType === "application/vnd.google-apps.folder") {
      await createFile(selected.id);
    } else {
      setFileId(selected.id);
    }

    onClose();
  };

  if (!authToken) {
    return null;
  }

  return (
    <DrivePicker
      app-id={GOOGLE_APP_ID}
      client-id={GOOGLE_CLIENT_ID}
      oauth-token={authToken}
      onCanceled={onClose}
      onPicked={handlePicked}
      onOauthError={() => {
        setAuthToken(null);
        onClose();
      }}
    >
      <DrivePickerDocsView
        enable-drives="false"
        include-folders="true"
        mime-types="application/vnd.google-apps.folder,application/json"
        owned-by-me="true"
        select-folder-enabled="true"
      />
    </DrivePicker>
  );
};

export default GoogleDrivePicker;
