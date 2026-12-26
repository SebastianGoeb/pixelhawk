import { createCard, type Change } from "./card.ts";
import { describeShare } from "./diff.ts";

// How many screenshots after this one to fetch in advance.
const AHEAD = 2;

const VIEWER = `
  <main id="feed" tabindex="0" aria-label="Changed screenshots"></main>
  <header id="details" hidden>
    <strong id="name"></strong>
    <span id="facts"></span>
  </header>
  <footer id="controls" hidden>
    <span id="position"></span>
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

  function kindOfChange(change: Change): string {
    if (!change.old) return "Added";
    if (!change.new) return "Removed";
    return "Changed";
  }

  function update() {
    const card = cards.at(current);
    void loadNearby();
    // The last page has nothing to describe or highlight.
    document.body.classList.toggle("at-end", !card);
    if (!card) return;
    find("name").textContent = card.change.name;
    find("position").textContent = `${current + 1} of ${cards.length}`;
    find("facts").textContent = kindOfChange(card.change);
    highlightButton.hidden = !card.change.old || !card.change.new;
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
    if (!card || !highlighting) return;
    const share = await card.compare();
    // Things may have moved on while the images were still loading.
    if (share === undefined || card !== cards[current] || !highlighting) return;
    find("facts").textContent = describeShare(share);
  }

  function toggleDetails() {
    hint.hidden = true;
    details.hidden = !details.hidden;
    controls.hidden = details.hidden;
  }

  highlightButton.addEventListener("click", () => {
    highlighting = !highlighting;
    highlightButton.setAttribute("aria-pressed", String(highlighting));
    document.body.classList.toggle("highlighting", highlighting);
    update();
    void compareCurrent();
  });

  feed.addEventListener("scroll", () => {
    const index = Math.round(feed.scrollTop / feed.clientHeight);
    if (index === current) return;
    current = index;
    hint.hidden = true;
    update();
    void compareCurrent();
  });

  new ResizeObserver(() => {
    for (const card of cards) card.layOut();
    // Rotating changes the height of every card, so find the current one again.
    feed.scrollTo({ top: current * feed.clientHeight, behavior: "instant" });
  }).observe(feed);

  update();
}
