// How much of the museum has arrived, so that a slow download never looks as if the game has stopped.
let wanted = 0;
let here = 0;
let most = 0;
let tell: (percent: number) => void = () => {};

/** Counts a download. `size` is roughly how big it is next to the others. */
export function counted<T>(download: Promise<T>, size = 1): Promise<T> {
  wanted += size;
  return download.then((file) => {
    here += size;
    // More can be asked for on the way, but the number never goes back.
    most = Math.max(most, Math.round((here / wanted) * 100));
    tell(most);
    return file;
  });
}

export function onLoading(listener: (percent: number) => void) {
  wanted = here = most = 0;
  tell = listener;
}
