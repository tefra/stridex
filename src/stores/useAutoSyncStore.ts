import { create } from "zustand";
import { persist } from "zustand/middleware";

import useWorkoutStore from "@/stores/useWorkoutStore";
import { isEqual, mergeWorkouts } from "@/utils/mergeWorkouts";

import type { WorkoutsByDate } from "@/utils/mergeWorkouts";

interface User {
  picture: string;
  name: string;
  email: string;
}

interface DriveSyncState {
  authToken: string | null;
  fileId: string | null;
  user: User | null;
  setUser: (user: User) => void;
  setAuthToken: (token: string | null) => void;
  setFileId: (id: string | null) => void;
  disconnect: () => void;
  createFile: (parent: string) => Promise<void>;
  loadUser: () => Promise<void>;
  sync: () => Promise<void>;
  validateToken: () => Promise<boolean>;
}

let syncing = false;
let syncRequested = false;

const handleFailure = async (
  res: Response,
  { setFileId, setAuthToken }: DriveSyncState
) => {
  if (res.status === 404) {
    setFileId(null);
    console.error("Remote file not found");
  } else if (res.status === 401 || res.status === 403) {
    setAuthToken(null);
    console.error("Invalid token");
  } else {
    console.error("Sync failed:", await res.text());
  }
};

const parseRemote = (text: string): WorkoutsByDate => {
  const { workouts } = JSON.parse(text) as { workouts?: WorkoutsByDate };
  if (!workouts) throw new Error("Not a StrideX file");
  return workouts;
};

const syncOnce = async (get: () => DriveSyncState) => {
  const { authToken, fileId } = get();
  // Before hydration, local looks empty and would merge as deleted
  if (!authToken || !fileId || !useWorkoutStore.persist.hasHydrated()) return;

  const headers = { Authorization: `Bearer ${authToken}` };
  const download = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
    { headers, cache: "no-store" }
  );
  if (!download.ok) {
    await handleFailure(download, get());
    return;
  }

  const text = await download.text();
  // A file we just created is empty until the first upload
  const remote = text ? parseRemote(text) : null;
  const { workouts: local, synced } = useWorkoutStore.getState();
  let merged = local;
  if (remote) {
    const base = synced?.fileId === fileId ? synced.workouts : local;
    merged = mergeWorkouts(base, local, remote);
    useWorkoutStore.setState({
      workouts: isEqual(merged, local) ? local : merged,
      synced: { fileId, workouts: remote },
    });
    if (isEqual(merged, remote)) return;
  }

  const upload = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`,
    {
      method: "PATCH",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ workouts: merged }, null, 2),
    }
  );
  if (!upload.ok) {
    await handleFailure(upload, get());
    return;
  }
  useWorkoutStore.setState({ synced: { fileId, workouts: merged } });
};

const useAutoSyncStore = create<DriveSyncState>()(
  persist(
    (set, get) => ({
      user: null,
      authToken: null,
      fileId: null,
      disconnect: () => set({ user: null, authToken: null, fileId: null }),
      setUser: (user: User) => set({ user }),
      setAuthToken: (token) => set({ authToken: token }),
      setFileId: (id) => set({ fileId: id }),
      createFile: async (parent) => {
        console.log(`Creating new file under ${parent}`);
        const { authToken, setFileId } = get();

        try {
          const res = await fetch("https://www.googleapis.com/drive/v3/files", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${authToken}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              name: "stridex-workouts.json",
              mimeType: "application/json",
              parents: [parent],
            }),
          });

          if (res.ok) {
            const file: { id: string } = await res.json();
            setFileId(file.id);
            console.log(`File created: ${file.id}`);
          } else if (res.status === 401 || res.status === 403) {
            get().setAuthToken(null);
            console.error("Invalid token");
          } else {
            console.error("Create file failed:", await res.text());
          }
        } catch (error) {
          console.error("Create file failed:", error);
        }
      },
      loadUser: async () => {
        const { authToken, setUser } = get();
        if (!authToken) return;
        try {
          const userRes = await fetch(
            "https://www.googleapis.com/oauth2/v3/userinfo",
            {
              headers: { Authorization: `Bearer ${authToken}` },
            }
          );
          const user: User = await userRes.json();
          setUser(user);
        } catch (error) {
          console.error("Load user failed:", error);
        }
      },
      sync: async () => {
        syncRequested = true;
        if (syncing) return;

        syncing = true;
        try {
          while (syncRequested) {
            syncRequested = false;
            // Each pass must see the result of the previous one
            // eslint-disable-next-line no-await-in-loop
            await syncOnce(get);
          }
        } catch (error) {
          console.error("Sync failed:", error);
        } finally {
          syncing = false;
        }
      },
      validateToken: async () => {
        const { authToken } = get();
        if (!authToken) return false;

        try {
          const res = await fetch(
            `https://www.googleapis.com/oauth2/v3/tokeninfo?access_token=${authToken}`
          );

          if (res.ok) {
            return true;
          }

          console.warn("Access token is invalid or expired", await res.text());
          get().setAuthToken(null);
          return false;
        } catch (err) {
          get().setAuthToken(null);
          console.log("Validate token failed", err);
          return false;
        }
      },
    }),
    {
      name: "stridex-google-drive",
    }
  )
);

export default useAutoSyncStore;
