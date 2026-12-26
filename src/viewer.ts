import { createCard, describeKind, kindOf, type Change } from "./card.ts";
import { describeShare } from "./diff.ts";

// How many screenshots after this one to fetch in advance.
const AHEAD = 2;

const VIEWER = `
  <main id="feed" tabindex="0" aria-label="Changed screenshots"></main>
  <div id="progress" role="progressbar" aria-label="Screenshots" aria-valuemin="1"></div>
  <header id="details" hidden>
    <strong id="name"></strong>
    <span id="position"></span>
    <span id="facts"></span>
  </header>
  <footer id="controls" hidden>
    <button id="highlight" type="button" aria-pressed="false">
      Highlight changes
    </button>
  </footer>
  <p id="hint">
    <span><b>Swipe up</b> for the next screenshot</span>
    <span><b>Hold</b> to see the other version</span>
    <span><b>Double-tap</b> or pinch to zoom</span>
    <span><b>Tap</b> for details</span>
  </p>`;

/** Fills the page with screenshots to swipe through, then `afterwards`. */
export function showScreenshots(changes: Change[], afterwards: HTMLElement) {
  document.body.innerHTML = VIEWER;
  document.body.className = "viewing";

  const find = (id: string) => document.getElementById(id)!;
  const feed = find("feed");
  const details = find("details");
  const controls = find("controls");
  const highlightButton = find("highlight");
  const hint = find("hint");

  const progress = find("progress");
  progress.ariaValueMax = String(changes.length);
  const steps = changes.map((change) => {
    const step = document.createElement("i");
    step.dataset.kind = kindOf(change);
    return step;
  });
  progress.append(...steps);

  let current = 0;
  let highlighting = false;

  const cards = changes.map((change) => createCard(change, toggleDetails));

  const end = document.createElement("section");
  end.className = "card end";
  const heading = document.createElement("h1");
  heading.textContent =
    cards.length === 1
      ? "That was the only screenshot"
      : `All ${cards.length} screenshots seen`;
  const restart = document.createElement("button");
  restart.type = "button";
  restart.textContent = "Back to the first";
  restart.addEventListener("click", () => feed.scrollTo({ top: 0 }));
  end.append(heading, afterwards, restart);
  feed.append(...cards.map((card) => card.element), end);

  function update() {
    const card = cards.at(current);
    void loadNearby();
    progress.ariaValueNow = String(Math.min(current + 1, cards.length));
    steps[current]?.classList.add("seen");
    steps.forEach((step, i) => step.classList.toggle("current", i === current));
    // The last page has nothing to describe or highlight.
    document.body.classList.toggle("at-end", !card);
    if (!card) return;
    find("name").textContent = card.change.name;
    find("position").textContent = `${current + 1} of ${cards.length}`;
    const kind = kindOf(card.change);
    find("facts").dataset.kind = kind;
    find("facts").textContent = describeKind(card.change);
    // Highlighting is all that the controls offer, and it takes two versions.
    controls.hidden = details.hidden || kind !== "changed";
    void compareCurrent();
  }

  /** Fetches this screenshot first, then the ones likely to be seen next. */
  async function loadNearby() {
    const from = current;
    await cards[from]?.load();
    for (let ahead = 1; ahead <= AHEAD && from === current; ahead++) {
      await cards[from + ahead]?.load();
    }
  }

  async function compareCurrent() {
    const card = cards.at(current);
    // It takes a moment, so only when somebody looks at the result.
    if (!card || (details.hidden && !highlighting)) return;
    const share = await card.compare();
    // Things may have moved on while the images were still loading.
    if (share === undefined || card !== cards[current]) return;
    find("facts").textContent = describeShare(share);
  }

  function toggleDetails() {
    hint.hidden = true;
    details.hidden = !details.hidden;
    update();
  }

  highlightButton.addEventListener("click", () => {
    highlighting = !highlighting;
    highlightButton.setAttribute("aria-pressed", String(highlighting));
    document.body.classList.toggle("highlighting", highlighting);
    void compareCurrent();
  });

  feed.addEventListener("scroll", () => {
    const index = Math.round(feed.scrollTop / feed.clientHeight);
    if (index === current) return;
    current = index;
    hint.hidden = true;
    update();
  });

  // Tells the labels on the screenshots how much room the details take.
  const bars = new ResizeObserver(() => {
    feed.style.setProperty("--details", `${details.offsetHeight}px`);
    feed.style.setProperty("--controls", `${controls.offsetHeight}px`);
  });
  bars.observe(details);
  bars.observe(controls);

  new ResizeObserver(() => {
    for (const card of cards) card.layOut();
    // Rotating changes the height of every card, so find the current one again.
    feed.scrollTo({ top: current * feed.clientHeight, behavior: "instant" });
  }).observe(feed);

  update();
}
