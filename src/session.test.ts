import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { DELETE, GET, POST } from "../api/session.ts";

// The server part of signing in, with a stand-in for GitHub.

const HOUR = 3_600_000;
const ADDRESS = "https://pixelhawk.test/api/session";
let browser: Map<string, string>;
let asked: Record<string, string>[];
let github: () => Response;

beforeEach(() => {
  vi.useFakeTimers({ now: 0 });
  vi.stubEnv("VITE_GITHUB_CLIENT_ID", "id");
  vi.stubEnv("GITHUB_CLIENT_SECRET", "key");
  browser = new Map();
  asked = [];
  let count = 0;
  github = () =>
    Response.json({
      access_token: `token ${++count}`,
      expires_in: 8 * 3600,
      refresh_token: `refresh ${count}`,
      refresh_token_expires_in: 1000,
    });
  vi.stubGlobal("fetch", (_: string, { body }: { body: URLSearchParams }) => {
    asked.push(Object.fromEntries(body));
    return Promise.resolve(github());
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

/** Sends a request with the browser's cookies, and keeps the new ones. */
async function send(
  handler: (request: Request) => Response | Promise<Response>,
  query = "",
) {
  const headers = new Headers();
  const cookies = [...browser].map(([name, value]) => `${name}=${value}`);
  if (cookies.length > 0) headers.set("cookie", cookies.join("; "));
  const response = await handler(new Request(ADDRESS + query, { headers }));
  for (const line of response.headers.getSetCookie()) {
    const [, name, value, seconds] = /^(.+?)=(.*?);.*Max-Age=(\d+)/.exec(line)!;
    if (seconds === "0") browser.delete(name);
    else browser.set(name, value);
  }
  return response;
}

const leadsTo = (response: Response) => response.headers.get("location");

async function signIn(to = "/ada/birds") {
  const start = await send(GET, `?${new URLSearchParams({ to })}`);
  const state = new URL(leadsTo(start)!).searchParams.get("state");
  return send(GET, `?code=abc&state=${state}`);
}

test("signing in leads to GitHub and back to the same page", async () => {
  const start = await send(GET, "?to=/ada/birds/pull/7");
  const url = new URL(leadsTo(start)!);
  expect(url.origin + url.pathname).toBe(
    "https://github.com/login/oauth/authorize",
  );
  expect(url.searchParams.get("client_id")).toBe("id");
  const state = url.searchParams.get("state");
  const back = await send(GET, `?code=abc&state=${state}`);
  expect(leadsTo(back)).toBe("/ada/birds/pull/7");
  expect(asked).toEqual([
    { client_id: "id", client_secret: "key", code: "abc" },
  ]);
  expect([...browser.keys()]).toEqual(["__Host-session", "signed-in"]);
});

test("the page can't read the cookies that hold secrets", async () => {
  const back = await signIn();
  for (const line of back.headers.getSetCookie()) {
    expect(line).toContain("Secure; SameSite=Lax");
    expect(line.includes("HttpOnly")).toBe(line.startsWith("__Host-"));
  }
});

test.each([
  "https://evil.test/",
  "//evil.test",
  "/\\evil.test",
  "/.//evil.test",
  "https://",
])("signing in never leads to another site: %s", async (to) => {
  expect(leadsTo(await signIn(to))).toBe("/");
});

test("without a page to return to, signing in leads to the start", async () => {
  const start = await send(GET);
  const state = new URL(leadsTo(start)!).searchParams.get("state");
  expect(leadsTo(await send(GET, `?code=abc&state=${state}`))).toBe("/");
});

test("a sign-in that this browser didn't start is refused", async () => {
  expect((await send(GET, "?code=abc&state=forged")).status).toBe(400);
  await send(GET);
  expect((await send(GET, "?code=abc&state=forged")).status).toBe(400);
  expect(asked).toEqual([]);
  expect(browser.size).toBe(0);
});

test("saying no at GitHub leads back without signing in", async () => {
  const start = await send(GET, "?to=/ada/birds");
  const state = new URL(leadsTo(start)!).searchParams.get("state");
  const back = await send(GET, `?error=access_denied&state=${state}`);
  expect(leadsTo(back)).toBe("/ada/birds");
  expect(browser.size).toBe(0);
});

test("if GitHub refuses or fails, signing in says so", async () => {
  github = () => Response.json({ error: "bad_verification_code" });
  expect((await signIn()).status).toBe(400);
  github = () => new Response("", { status: 500 });
  expect((await signIn()).status).toBe(400);
  expect(browser.size).toBe(0);
});

test("the page gets a token, renewed shortly before it runs out", async () => {
  await signIn();
  const first = { token: "token 1", expiresAt: 8 * HOUR };
  expect(await (await send(POST)).json()).toEqual(first);
  vi.setSystemTime(7 * HOUR);
  expect(await (await send(POST)).json()).toEqual(first);
  expect(asked).toHaveLength(1);

  vi.setSystemTime(7.9 * HOUR);
  const second = { token: "token 2", expiresAt: 15.9 * HOUR };
  expect(await (await send(POST)).json()).toEqual(second);
  expect(asked[1]).toMatchObject({
    grant_type: "refresh_token",
    refresh_token: "refresh 1",
  });
  expect(await (await send(POST)).json()).toEqual(second);
  expect(asked).toHaveLength(2);
});

test("a session that GitHub has ended is forgotten", async () => {
  await signIn();
  vi.setSystemTime(9 * HOUR);
  github = () => Response.json({ error: "bad_refresh_token" });
  expect((await send(POST)).status).toBe(401);
  expect(browser.size).toBe(0);
});

test("trouble at GitHub signs nobody out", async () => {
  await signIn();
  vi.setSystemTime(9 * HOUR);
  github = () => new Response("", { status: 500 });
  expect((await send(POST)).status).toBe(502);
  expect(browser.size).toBe(2);
});

test("signing out forgets the session", async () => {
  await signIn();
  await send(DELETE);
  expect(browser.size).toBe(0);
  expect((await send(POST)).status).toBe(401);
});

test("a copy that isn't registered with GitHub says so", async () => {
  vi.stubEnv("GITHUB_CLIENT_SECRET", "");
  expect((await send(GET)).status).toBe(503);
  vi.stubEnv("VITE_GITHUB_CLIENT_ID", "");
  expect((await send(GET)).status).toBe(503);
});
