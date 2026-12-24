import { beforeEach, describe, expect, it, vi } from "vitest";

import useAutoSyncStore from "@/stores/useAutoSyncStore";
import useWorkoutStore from "@/stores/useWorkoutStore";

import type { Workout } from "@/schemas";

vi.mock("idb-keyval", () => ({
  get: vi.fn(async () => undefined),
  set: vi.fn(async () => undefined),
  del: vi.fn(async () => undefined),
}));

const workout = (id: string, description = id): Workout => ({
  id,
  description,
  steps: [],
});

const stubDrive = (content: string) => {
  const drive = {
    content,
    uploads: 0,
    downloadStatus: 200,
    uploadStatus: 200,
    beforeUpload: () => {},
  };
  const request = vi.fn(async (_url: string, init?: RequestInit) => {
    if (init?.method !== "PATCH") {
      return new Response(drive.content, { status: drive.downloadStatus });
    }
    drive.beforeUpload();
    if (drive.uploadStatus === 200) {
      drive.content = init.body as string;
      drive.uploads += 1;
    }
    return new Response("{}", { status: drive.uploadStatus });
  });
  vi.stubGlobal("fetch", request);
  return { drive, request };
};

const remoteWorkouts = (content: string): unknown =>
  (JSON.parse(content) as { workouts: unknown }).workouts;

describe("useAutoSyncStore sync", () => {
  beforeEach(async () => {
    vi.restoreAllMocks();
    vi.spyOn(console, "error").mockImplementation(() => {});
    await useWorkoutStore.persist.rehydrate();
    useWorkoutStore.setState({ workouts: {}, synced: null });
    useAutoSyncStore.setState({ authToken: "token", fileId: "file" });
  });

  it("does nothing without a token", async () => {
    const { request } = stubDrive("");
    useAutoSyncStore.setState({ authToken: null });

    await useAutoSyncStore.getState().sync();

    expect(request).not.toHaveBeenCalled();
  });

  it("does nothing before local data has loaded", async () => {
    const { request } = stubDrive("");
    vi.spyOn(useWorkoutStore.persist, "hasHydrated").mockReturnValue(false);

    await useAutoSyncStore.getState().sync();

    expect(request).not.toHaveBeenCalled();
  });

  it("uploads local workouts to an empty file", async () => {
    const workouts = { "2026-12-24": [workout("a")] };
    const { drive } = stubDrive("");
    useWorkoutStore.setState({ workouts });

    await useAutoSyncStore.getState().sync();

    expect(remoteWorkouts(drive.content)).toEqual(workouts);
    expect(useWorkoutStore.getState()).toMatchObject({
      workouts,
      synced: { fileId: "file", workouts },
    });
  });

  it("replaces local on the first sync with an existing file", async () => {
    const workouts = { "2026-12-24": [workout("b")] };
    const { drive } = stubDrive(JSON.stringify({ workouts }));
    useWorkoutStore.setState({ workouts: { "2026-12-24": [workout("a")] } });

    await useAutoSyncStore.getState().sync();

    expect(useWorkoutStore.getState().workouts).toEqual(workouts);
    expect(drive.uploads).toBe(0);
  });

  it("merges changes from both sides and uploads the result", async () => {
    const synced = { "2026-12-24": [workout("a"), workout("b")] };
    const { drive } = stubDrive(
      JSON.stringify({ workouts: { "2026-12-24": [workout("b")] } })
    );
    useWorkoutStore.setState({
      workouts: { ...synced, "2026-12-25": [workout("c")] },
      synced: { fileId: "file", workouts: synced },
    });

    await useAutoSyncStore.getState().sync();

    const merged = {
      "2026-12-24": [workout("b")],
      "2026-12-25": [workout("c")],
    };
    expect(useWorkoutStore.getState().workouts).toEqual(merged);
    expect(remoteWorkouts(drive.content)).toEqual(merged);
  });

  it("ignores the last synced copy of another file", async () => {
    const workouts = { "2026-12-24": [workout("b")] };
    stubDrive(JSON.stringify({ workouts }));
    useWorkoutStore.setState({
      workouts: { "2026-12-24": [workout("a")] },
      synced: { fileId: "other", workouts: {} },
    });

    await useAutoSyncStore.getState().sync();

    expect(useWorkoutStore.getState().workouts).toEqual(workouts);
  });

  it("does not upload when nothing changed", async () => {
    const workouts = { "2026-12-24": [workout("a")] };
    const { drive } = stubDrive(JSON.stringify({ workouts }));
    useWorkoutStore.setState({
      workouts,
      synced: { fileId: "file", workouts },
    });

    await useAutoSyncStore.getState().sync();

    expect(drive.uploads).toBe(0);
  });

  it("keeps local changes for the next sync when an upload fails", async () => {
    const synced = { "2026-12-24": [workout("a"), workout("b")] };
    const local = { "2026-12-24": [workout("b")] };
    const { drive } = stubDrive(JSON.stringify({ workouts: synced }));
    useWorkoutStore.setState({
      workouts: local,
      synced: { fileId: "file", workouts: synced },
    });

    drive.uploadStatus = 500;
    await useAutoSyncStore.getState().sync();
    expect(useWorkoutStore.getState().workouts).toEqual(local);

    drive.uploadStatus = 200;
    await useAutoSyncStore.getState().sync();
    expect(remoteWorkouts(drive.content)).toEqual(local);
  });

  it("recovers after a network error", async () => {
    const workouts = { "2026-12-24": [workout("a")] };
    useWorkoutStore.setState({ workouts });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => Promise.reject(new TypeError("offline")))
    );
    await useAutoSyncStore.getState().sync();
    expect(useWorkoutStore.getState().workouts).toEqual(workouts);

    const { drive } = stubDrive("");
    await useAutoSyncStore.getState().sync();
    expect(remoteWorkouts(drive.content)).toEqual(workouts);
  });

  it("syncs again when an edit lands during an upload", async () => {
    const { drive } = stubDrive("");
    const edited = { "2026-12-24": [workout("a"), workout("b")] };
    useWorkoutStore.setState({ workouts: { "2026-12-24": [workout("a")] } });
    drive.beforeUpload = () => {
      drive.beforeUpload = () => {};
      useWorkoutStore.setState({ workouts: edited });
      useAutoSyncStore.getState().sync();
    };

    await useAutoSyncStore.getState().sync();

    expect(drive.uploads).toBe(2);
    expect(remoteWorkouts(drive.content)).toEqual(edited);
    expect(useWorkoutStore.getState().workouts).toEqual(edited);
  });

  it.each([
    ["a JSON file from another app", '{"foo":1}'],
    ["a file that is not JSON", "hello"],
  ])("leaves %s alone", async (_, content) => {
    const workouts = { "2026-12-24": [workout("a")] };
    const { drive } = stubDrive(content);
    useWorkoutStore.setState({ workouts });

    await useAutoSyncStore.getState().sync();

    expect(drive.content).toBe(content);
    expect(useWorkoutStore.getState().workouts).toEqual(workouts);
  });

  it.each([401, 403])("drops the token on a %s", async (status) => {
    const { drive } = stubDrive("");
    drive.downloadStatus = status;

    await useAutoSyncStore.getState().sync();

    expect(useAutoSyncStore.getState()).toMatchObject({
      authToken: null,
      fileId: "file",
    });
  });

  it("unlinks a deleted file and keeps local workouts", async () => {
    const workouts = { "2026-12-24": [workout("a")] };
    const { drive } = stubDrive("");
    drive.downloadStatus = 404;
    useWorkoutStore.setState({ workouts });

    await useAutoSyncStore.getState().sync();

    expect(useAutoSyncStore.getState().fileId).toBeNull();
    expect(useWorkoutStore.getState().workouts).toEqual(workouts);
  });
});
