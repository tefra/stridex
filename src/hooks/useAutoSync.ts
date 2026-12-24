import { useEffect } from "react";

import { useShallow } from "zustand/react/shallow";
import { shallow } from "zustand/shallow";

import useAutoSyncStore from "@/stores/useAutoSyncStore";
import useWorkoutStore from "@/stores/useWorkoutStore";

const useAutoSync = (): void => {
  const { authToken, fileId, sync } = useAutoSyncStore(
    useShallow((state) => ({
      authToken: state.authToken,
      fileId: state.fileId,
      sync: state.sync,
    }))
  );

  useEffect(() => {
    if (!authToken || !fileId) return undefined;

    sync();
    return useWorkoutStore.persist.onFinishHydration(() => {
      sync();
    });
  }, [authToken, fileId, sync]);

  useEffect(() => {
    if (!authToken || !fileId) return undefined;

    return useWorkoutStore.subscribe(
      (state) => state.workouts,
      () => {
        sync();
      },
      { equalityFn: shallow }
    );
  }, [authToken, fileId, sync]);
};

export default useAutoSync;
