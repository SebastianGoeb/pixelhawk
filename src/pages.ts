import { pullPath, readPasted, repoPath, type Repo } from "./address.ts";
import type { Change } from "./card.ts";
import {
  createGitHub,
  GitHubError,
  NoAccessError,
  type Answer,
  type ImageFile,
} from "./github.ts";
import { shortNames } from "./names.ts";
import { addRecent, clearRecent, listRecent } from "./recent.ts";
import {
  accessLink,
  canSignIn,
  endSession,
  getToken,
  isSignedIn,
  signInLink,
} from "./session.ts";
import { browserStore, clearBrowserStore } from "./store.ts";
import { showScreenshots } from "./viewer.ts";

const github = createGitHub({
  store: browserStore,
  fetch: (...request) => fetch(...request),
  now: Date.now,
  getToken,
});

type Child = Node | string;

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  properties: Partial<HTMLElementTagNameMap[K]> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const created = Object.assign(document.createElement(tag), properties);
  created.append(...children);
  return created;
}

const link = (href: string, ...children: Child[]) =>
  element("a", { href }, ...children);

function showPage(title: string, ...children: Child[]) {
  document.title = title;
  document.body.className = "";
  document.body.replaceChildren(element("main", {}, ...children));
}

const home = () => link("/", "Pixelhawk");

export function showProblem(problem: unknown) {
  const known = problem instanceof GitHubError || typeof problem === "string";
  if (!known) console.error(problem);
  const text = problem instanceof Error ? problem.message : String(problem);
  showPage(
    "Pixelhawk",
    element("p", {}, home()),
    element("h1", {}, "That didn’t work"),
    element("p", {}, known ? text : "Something went wrong in Pixelhawk."),
    problem instanceof NoAccessError && canSignIn ? accessLinks() : "",
  );
}

/** What to do about not seeing something. */
const accessLinks = () =>
  element(
    "p",
    { className: "links" },
    isSignedIn()
      ? link(accessLink, "Choose repositories")
      : link(signInLink(), "Sign in with GitHub"),
  );

/** Signs out, and forgets what only the signed-in person may see. */
async function signOut() {
  try {
    await endSession();
    clearRecent();
    await clearBrowserStore();
    location.assign("/");
  } catch (error) {
    showProblem(error);
  }
}

function account(): Child {
  if (!canSignIn) return "";
  if (!isSignedIn()) {
    return element(
      "p",
      {},
      link(signInLink(), "Sign in with GitHub"),
      " to open private repositories",
    );
  }
  const button = element("button", { type: "button" }, "Sign out");
  button.addEventListener("click", () => void signOut());
  return element(
    "p",
    { className: "links" },
    link(accessLink, "Choose repositories"),
    button,
  );
}

export function showStart() {
  const field = element("input", {
    id: "link",
    type: "text",
    inputMode: "url",
    autocapitalize: "off",
    autocomplete: "off",
    spellcheck: false,
    placeholder: "github.com/owner/repo/pull/12",
  });
  const problem = element("p", { className: "problem", role: "alert" });
  const form = element(
    "form",
    {},
    element("label", { htmlFor: "link" }, "Pull request or repository"),
    field,
    element("button", {}, "Open"),
    problem,
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const path = readPasted(field.value);
    if (path) location.assign(path);
    else problem.textContent = "Paste a link from GitHub, or type owner/repo.";
  });

  const recent = listRecent().map(({ path, title }) =>
    element("li", {}, link(path, element("b", {}, title), path.slice(1))),
  );
  showPage(
    "Pixelhawk",
    element("h1", {}, "Pixelhawk"),
    element("p", {}, "Swipe through the screenshots a pull request changes."),
    form,
    ...(recent.length > 0
      ? [element("h2", {}, "Recent"), element("ul", {}, ...recent)]
      : []),
    element("p", {}, link("/demo", "Try the demo")),
    account(),
  );
}

export async function showDemo() {
  const { demoChanges } = await import("./demo.ts");
  document.title = "Demo · Pixelhawk";
  showScreenshots(
    demoChanges,
    element("p", {}, link("/", "Open a pull request of your own")),
  );
}

/** Says when something is shown from an earlier visit. */
function savedNote({ savedAt }: Answer<unknown>): string {
  if (savedAt === undefined) return "";
  const when = new Date(savedAt).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return `GitHub didn’t answer, so this is from ${when}.`;
}

export async function showRepo(repo: Repo) {
  const title = `${repo.owner}/${repo.name}`;
  showPage(title, element("h1", {}, title), element("p", {}, "Loading…"));
  const pulls = await github.listPulls(repo);
  addRecent({ path: repoPath(repo), title: repo.name });
  const rows = pulls.data.map((pull) =>
    element(
      "li",
      {},
      link(
        pullPath(repo, pull.number),
        element("b", {}, pull.title),
        `#${pull.number}, ${pull.state}`,
      ),
    ),
  );
  showPage(
    title,
    element("p", {}, home()),
    element("h1", {}, title),
    element("p", {}, savedNote(pulls)),
    rows.length > 0
      ? element("ul", {}, ...rows)
      : element("p", {}, "No pull requests yet."),
  );
}

export async function showPull(repo: Repo, number: number) {
  const path = pullPath(repo, number);
  showPage(
    "Pixelhawk",
    element("h1", {}, `Pull request ${number}`),
    element("p", {}, "Loading…"),
  );
  const pull = await github.getPull(repo, number);
  const { title } = pull.data;
  addRecent({ path, title });
  const images = await github.listChanges(repo, pull.data);

  const links = element(
    "p",
    {},
    link(`https://github.com${path}/files`, "Review on GitHub"),
    link(repoPath(repo), "More pull requests"),
  );
  links.className = "links";
  if (images.length === 0) {
    showPage(
      title,
      element("p", {}, home()),
      element("h1", {}, title),
      element("p", {}, "This pull request changes no images."),
      links,
    );
    return;
  }

  const source = (file?: ImageFile) =>
    file &&
    (async () => URL.createObjectURL(await github.getImage(repo, file)));
  const names = shortNames(images.map((image) => image.path));
  const changes = images.map((image, i): Change => ({
    name: names[i],
    old: source(image.old),
    new: source(image.new),
  }));
  document.title = title;
  showScreenshots(
    changes,
    element("div", {}, element("p", {}, title), savedNote(pull), links),
  );
}
