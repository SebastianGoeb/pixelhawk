/**
 * The guide exists in two editions, which differ on purpose: their screenshots
 * are the "old" and "new" versions that Pixelhawk compares. Search for `isNew`
 * to find every difference.
 */
export const isNew =
  new URLSearchParams(location.search).get("edition") !== "old";
