import "@fontsource-variable/inter";
import "./style.css";
import { createCard, type Change } from "./card.ts";
import { demoChanges } from "./demo.ts";
import { describeShare } from "./diff.ts";

const find = (id: string) => document.getElementById(id)!;
const feed = find("feed");
const details = find("details");
const controls = find("controls");
const highlightButton = find("highlight");
const hint = find("hint");

let current = 0;
let highlighting = false;

const cards = demoChanges.map((change) => createCard(change, toggleDetails));

const end = document.createElement("section");
end.className = "card end";
end.innerHTML = `
  <h1>All ${cards.length} screenshots seen</h1>
  <p>Approving and commenting on the pull request will go here.</p>
  <button type="button">Back to the first</button>`;
end.querySelector("button")!.addEventListener("click", () => {
  feed.scrollTo({ top: 0 });
});
feed.append(...cards.map((card) => card.element), end);

function kindOfChange(change: Change): string {
  if (!change.old) return "Added";
  if (!change.new) return "Removed";
  return "Changed";
}

function update() {
  const card = cards.at(current);
  // The last page has nothing to describe or highlight.
  document.body.classList.toggle("at-end", !card);
  if (!card) return;
  find("name").textContent = card.change.name;
  find("position").textContent = `${current + 1} of ${cards.length}`;
  find("facts").textContent = kindOfChange(card.change);
  highlightButton.hidden = !card.change.old || !card.change.new;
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
