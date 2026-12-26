export interface Recent {
  path: string;
  title: string;
}

const KEY = "recent";
const LIMIT = 8;

/** What was opened last, newest first. */
export function listRecent(): Recent[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "[]") as Recent[];
  } catch {
    return [];
  }
}

export function addRecent(opened: Recent) {
  const others = listRecent().filter(({ path }) => path !== opened.path);
  try {
    const recent = [opened, ...others].slice(0, LIMIT);
    localStorage.setItem(KEY, JSON.stringify(recent));
  } catch {
    // Saving isn't allowed here, so the list stays as it is.
  }
}

export const clearRecent = () => localStorage.removeItem(KEY);
