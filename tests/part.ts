/** Deals a long row of tests out to several files, which run side by side. Says of each in turn whether it belongs to this part, 1 to `of`. */
export const mine = (part: number, of: number) => {
  let n = 0;
  return () => n++ % of === part - 1;
};
