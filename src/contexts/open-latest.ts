/** The steps of opening an image, given to {@link openLatest}. */
export type OpenSteps<Image> = {
  /** Reads and decodes a file. */
  read: (file: File) => Promise<Image>;
  /** Frees an image read for a request that was overtaken meanwhile. */
  close: (image: Image) => void;
  /** Shows the image: the request is still the latest. */
  load: (image: Image) => void;
  /** Whether an image is being read. A load ends it too. */
  setOpening: (opening: boolean) => void;
};

/**
 * Opens an image so that only the latest request loads. Every call takes the
 * next number from `counter`; one that another call (or a bump of `counter`,
 * on discard or unmount) overtakes resolves to null, closes whatever it read
 * and reports no error. `file` can be a function that fetches it, so a sample
 * counts as requested from the click.
 */
export async function openLatest<Image>(
  counter: { current: number },
  file: File | (() => Promise<File>),
  { read, close, load, setOpening }: OpenSteps<Image>,
): Promise<Image | null> {
  const id = ++counter.current;
  const isLatest = () => id === counter.current;
  setOpening(true);
  try {
    const resolved = typeof file === "function" ? await file() : file;
    if (!isLatest()) return null;
    const image = await read(resolved);
    if (!isLatest()) {
      close(image);
      return null;
    }
    load(image);
    return image;
  } catch (error) {
    // A request that was overtaken has nothing left to report.
    if (!isLatest()) return null;
    setOpening(false);
    throw error;
  }
}
