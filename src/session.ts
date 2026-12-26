import { GitHubError } from "./github.ts";

const ADDRESS = "/api/session";
// Ask for the next token a little before this one runs out.
const MARGIN_MS = 60_000;

interface Token {
  token: string;
  expiresAt: number;
}

/** Whether this copy of Pixelhawk is registered with GitHub. */
export const canSignIn = Boolean(import.meta.env.VITE_GITHUB_CLIENT_ID);

export const isSignedIn = () =>
  canSignIn && document.cookie.split("; ").includes("signed-in=1");

/** Leads to GitHub, and then back to the page that is open now. */
export const signInLink = () =>
  `${ADDRESS}?${new URLSearchParams({ to: location.pathname })}`;

/** Where to choose which repositories Pixelhawk may see. */
export const accessLink = `https://github.com/apps/${import.meta.env.VITE_GITHUB_APP}/installations/new`;

let current: Token | undefined;
let renewing: Promise<Token | undefined> | undefined;

async function requestToken(): Promise<Token | undefined> {
  const response = await fetch(ADDRESS, { method: "POST" }).catch(() => null);
  if (response?.status === 401) return undefined;
  if (!response?.ok) {
    throw new GitHubError(
      "Pixelhawk can’t reach GitHub to renew your sign-in. Try again later.",
    );
  }
  return (await response.json()) as Token;
}

/** What to ask GitHub with. Kept in memory only, never saved by the page. */
export async function getToken(): Promise<string | undefined> {
  if (!isSignedIn()) return undefined;
  if (!current || current.expiresAt - Date.now() < MARGIN_MS) {
    // Requests made at the same time share the renewal.
    renewing ??= requestToken().finally(() => (renewing = undefined));
    current = await renewing;
  }
  return current?.token;
}

export async function endSession() {
  const response = await fetch(ADDRESS, { method: "DELETE" });
  if (!response.ok)
    throw new GitHubError("Signing out didn’t work. Try again.");
}
