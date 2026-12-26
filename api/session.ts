// Runs on the server. It exists because signing in with GitHub takes a secret
// key, and everything in the page itself can be read by anyone. It saves
// nothing: what it needs to remember is in cookies that the page can't read.

const GITHUB = "https://github.com/login/oauth";
const SESSION = "__Host-session";
const SIGNING_IN = "__Host-signing-in";
/** Only tells the page that there is a session, so it may read this one. */
const MARKER = "signed-in";
const TEN_MINUTES = 600;

interface Session {
  token: string;
  expiresAt: number;
  refreshToken: string;
}

interface RawTokens {
  access_token?: string;
  expires_in: number;
  refresh_token: string;
  refresh_token_expires_in: number;
}

const cookie = (name: string, value: string, seconds: number, more = "") =>
  `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${seconds}; Secure; SameSite=Lax${more}`;
const secret = (name: string, value: string, seconds: number) =>
  cookie(name, value, seconds, "; HttpOnly");
const forget = [secret(SESSION, "", 0), cookie(MARKER, "", 0)];

function readCookie(request: Request, name: string): string | undefined {
  const all = request.headers.get("cookie")?.split("; ") ?? [];
  const found = all.find((one) => one.startsWith(`${name}=`));
  return found && decodeURIComponent(found.slice(name.length + 1));
}

function answer(
  body: string | null,
  status: number,
  cookies: string[] = [],
  more: Record<string, string> = {},
) {
  const headers = new Headers({ "cache-control": "no-store", ...more });
  for (const one of cookies) headers.append("set-cookie", one);
  return new Response(body, { status, headers });
}

const redirect = (location: string, cookies: string[]) =>
  answer(null, 302, cookies, { location });

const failed = (cookies: string[] = []) =>
  answer(
    '<meta name="viewport" content="width=device-width"><p>Signing in didn’t work. <a href="/api/session">Try again</a> or <a href="/">go back</a>.',
    400,
    cookies,
    { "content-type": "text/html; charset=utf-8" },
  );

/** Only ever leads to a page of Pixelhawk, whatever the link says. */
function ownPage(to: string | null): string {
  const base = "https://pixelhawk.invalid";
  const url = URL.canParse(to ?? "/", base) && new URL(to ?? "/", base);
  if (!url || url.origin !== base || url.pathname.startsWith("//")) return "/";
  return url.pathname;
}

/** Asks GitHub for tokens. Without an answer, GitHub has refused. */
async function askForTokens(proof: Record<string, string>) {
  const response = await fetch(`${GITHUB}/access_token`, {
    method: "POST",
    headers: { accept: "application/json" },
    body: new URLSearchParams({
      client_id: process.env.VITE_GITHUB_CLIENT_ID!,
      client_secret: process.env.GITHUB_CLIENT_SECRET!,
      ...proof,
    }),
  });
  if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
  const raw = (await response.json()) as RawTokens;
  if (!raw.access_token) return undefined;
  const session: Session = {
    token: raw.access_token,
    expiresAt: Date.now() + raw.expires_in * 1000,
    refreshToken: raw.refresh_token,
  };
  const lifetime = raw.refresh_token_expires_in;
  return {
    session,
    cookies: [
      secret(SESSION, JSON.stringify(session), lifetime),
      cookie(MARKER, "1", lifetime),
    ],
  };
}

/** Starts signing in, and finishes it when GitHub sends the person back. */
export async function GET(request: Request) {
  const clientId = process.env.VITE_GITHUB_CLIENT_ID;
  if (!clientId || !process.env.GITHUB_CLIENT_SECRET) {
    return answer("Signing in is not set up here.", 503);
  }
  const { searchParams } = new URL(request.url);
  const returned = searchParams.get("state");
  if (!returned) {
    const state = crypto.randomUUID();
    const to = ownPage(searchParams.get("to"));
    const query = new URLSearchParams({ client_id: clientId, state });
    return redirect(`${GITHUB}/authorize?${query}`, [
      secret(SIGNING_IN, `${state} ${to}`, TEN_MINUTES),
    ]);
  }

  // Proves that this browser started it, and not somebody else's link.
  const [state, to] = readCookie(request, SIGNING_IN)?.split(" ") ?? [];
  const done = secret(SIGNING_IN, "", 0);
  if (state !== returned) return failed([done]);
  const code = searchParams.get("code");
  // The person said no at GitHub.
  if (!code) return redirect(to, [done]);
  const tokens = await askForTokens({ code }).catch(() => undefined);
  if (!tokens) return failed([done]);
  return redirect(to, [done, ...tokens.cookies]);
}

/** Gives the page a token to ask GitHub with, renewed if it runs out soon. */
export async function POST(request: Request) {
  const saved = readCookie(request, SESSION);
  if (!saved) return answer(null, 401, forget);
  const session = JSON.parse(saved) as Session;
  const reply = ({ token, expiresAt }: Session, cookies: string[] = []) =>
    answer(JSON.stringify({ token, expiresAt }), 200, cookies, {
      "content-type": "application/json",
    });
  if (session.expiresAt - Date.now() > TEN_MINUTES * 1000) {
    return reply(session);
  }
  try {
    const renewed = await askForTokens({
      grant_type: "refresh_token",
      refresh_token: session.refreshToken,
    });
    if (!renewed) return answer(null, 401, forget);
    return reply(renewed.session, renewed.cookies);
  } catch {
    // GitHub is in trouble, which is no reason to sign anybody out.
    return answer(null, 502);
  }
}

/** Signs out. */
export function DELETE() {
  return answer(null, 204, forget);
}
