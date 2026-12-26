/** Shortens paths to what tells them apart: no shared folders, no ending. */
export function shortNames(paths: string[]): string[] {
  const split = paths.map((path) => path.replace(/\.\w+$/, "").split("/"));
  const [first = []] = split;
  let shared = 0;
  while (
    shared < first.length - 1 &&
    split.every(
      (parts) => parts.length > shared + 1 && parts[shared] === first[shared],
    )
  ) {
    shared++;
  }
  return split.map((parts) => parts.slice(shared).join("/"));
}
