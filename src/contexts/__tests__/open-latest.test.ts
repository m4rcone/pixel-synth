import { describe, expect, it, vi } from "vitest";
import { openLatest, type OpenSteps } from "../open-latest";

/** A promise the test settles by hand. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

type Image = { name: string };

/** Steps whose reads the test settles, recording what happened. */
function steps() {
  const reads = new Map<string, ReturnType<typeof deferred<Image>>>();
  const events: string[] = [];
  const opening: boolean[] = [];
  const steps: OpenSteps<Image> = {
    read: (file) => {
      const read = deferred<Image>();
      reads.set(file.name, read);
      return read.promise;
    },
    close: (image) => events.push(`close ${image.name}`),
    load: (image) => events.push(`load ${image.name}`),
    setOpening: (value) => opening.push(value),
  };
  const finish = async (name: string) => {
    reads.get(name)?.resolve({ name });
    await Promise.resolve();
  };
  return { steps, reads, events, opening, finish };
}

const file = (name: string) => new File([], name);
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("openLatest", () => {
  it("loads the image it read", async () => {
    const { steps: s, events, opening, finish } = steps();
    const open = openLatest({ current: 0 }, file("a"), s);
    await flush();
    await finish("a");
    expect(await open).toEqual({ name: "a" });
    expect(events).toEqual(["load a"]);
    expect(opening).toEqual([true]);
  });

  it("drops an open that a later one overtakes, closing what it read", async () => {
    const counter = { current: 0 };
    const { steps: s, events, finish } = steps();
    const first = openLatest(counter, file("a"), s);
    const second = openLatest(counter, file("b"), s);
    await flush();
    await finish("b");
    await finish("a");
    expect(await second).toEqual({ name: "b" });
    expect(await first).toBeNull();
    expect(events).toEqual(["load b", "close a"]);
  });

  it("drops a sample still downloading when a file overtakes it", async () => {
    const counter = { current: 0 };
    const { steps: s, reads, events, finish } = steps();
    const download = deferred<File>();
    const sample = openLatest(counter, () => download.promise, s);
    const own = openLatest(counter, file("own"), s);
    await flush();
    await finish("own");
    download.resolve(file("sample"));
    expect(await sample).toBeNull();
    expect(await own).toEqual({ name: "own" });
    // The sample is never even read.
    expect(reads.has("sample")).toBe(false);
    expect(events).toEqual(["load own"]);
  });

  it("swallows the error of an overtaken open", async () => {
    const counter = { current: 0 };
    const { steps: s, reads, events, opening, finish } = steps();
    const first = openLatest(counter, file("a"), s);
    const second = openLatest(counter, file("b"), s);
    await flush();
    reads.get("a")?.reject(new Error("unreadable"));
    expect(await first).toBeNull();
    await finish("b");
    expect(await second).toEqual({ name: "b" });
    expect(events).toEqual(["load b"]);
    // Only the latest open may end the opening state.
    expect(opening).toEqual([true, true]);
  });

  it("reports the error of the latest open and ends opening", async () => {
    const { steps: s, reads, opening } = steps();
    const open = openLatest({ current: 0 }, file("a"), s);
    await flush();
    reads.get("a")?.reject(new Error("unreadable"));
    await expect(open).rejects.toThrow("unreadable");
    expect(opening).toEqual([true, false]);
  });

  it("drops an open when the counter moves on (discard, unmount)", async () => {
    const counter = { current: 0 };
    const { steps: s, events, finish } = steps();
    const read = vi.spyOn(s, "read");
    const open = openLatest(counter, file("a"), s);
    await flush();
    counter.current += 1;
    await finish("a");
    expect(await open).toBeNull();
    expect(events).toEqual(["close a"]);

    // Bumped while a sample downloads: nothing is read at all.
    const download = deferred<File>();
    const sample = openLatest(counter, () => download.promise, s);
    counter.current += 1;
    download.resolve(file("sample"));
    expect(await sample).toBeNull();
    expect(read).toHaveBeenCalledTimes(1);
  });
});
