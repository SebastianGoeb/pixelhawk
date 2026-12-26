import { birds, findBird, range, type Bird } from "./birds.ts";
import { drawBird } from "./drawing.ts";
import { isNew } from "./edition.ts";
import { aviaries, birdsIn, drawMap } from "./map.ts";
import { drawTree } from "./tree.ts";

interface Sighting {
  bird: string;
  place: string;
  date: string;
  count: number;
  notes: string;
}

/** Everything the reader has entered. It is forgotten on reload. */
export const state = {
  search: "",
  filter: "All",
  answers: [] as string[],
  sightings: [
    ["kingfisher", "Mill stream", "2026-05-17", 1, "Blue flash under bridge"],
    ["red-kite", "Ridge road", "2026-05-16", 3, "Circling over the hay"],
    ["robin", "Back garden", "2026-05-16", 2, "Two fighting, one winning"],
    ["heron", "Mill stream", "2026-05-12", 1, "Did not move for an hour"],
    ["robin", "Town square", "2026-05-09", 1, "Singing at midnight"],
  ].map(
    ([bird, place, date, count, notes]) =>
      ({ bird, place, date, count, notes }) as Sighting,
  ),
};

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const card = (bird: Bird) => `
  <a class="card ${isNew ? bird.order : ""}" href="#/birds/${bird.id}">
    ${drawBird(bird)}<strong>${bird.name}</strong><i>${bird.latin}</i>
  </a>`;

const FILTERS: Record<string, (bird: Bird) => boolean> = {
  All: () => true,
  "Birds of prey": (bird) => bird.shape === "raptor",
  Owls: (bird) => bird.shape === "owl",
  ...(isNew && { "Night birds": (bird: Bird) => bird.nocturnal === true }),
  Water: (bird) => bird.habitat === "Water",
  Towns: (bird) => bird.habitat === "Towns",
};

/** The bird list on its own, so that typing doesn't redraw the search box. */
export function birdGrid(): string {
  const wanted = state.search.trim().toLowerCase();
  const found = birds.filter(
    (bird) =>
      FILTERS[state.filter](bird) &&
      `${bird.name} ${bird.latin}`.toLowerCase().includes(wanted),
  );
  if (found.length === 0) return `<p>No birds match. Try fewer letters.</p>`;
  return `<div class="grid">${found.map(card).join("")}</div>`;
}

function birdList(): string {
  return `
    <header><h1>Birds</h1>
      <p>${birds.length} species. ${isNew ? `<a href="#/compare">Compare two</a>` : `<a href="#/today">Bird of the day</a>`} or read <a href="#/about">about this guide</a>.</p>
    </header>
    <input type="search" id="search" aria-label="Search birds" placeholder="Search by name" value="${escapeHtml(state.search)}">
    <div class="chips" role="group" aria-label="Filter">
      ${Object.keys(FILTERS)
        .map(
          (name) =>
            `<button data-filter="${name}" aria-pressed="${name === state.filter}">${name}</button>`,
        )
        .join("")}
    </div>
    <div id="results">${birdGrid()}</div>`;
}

const facts = (bird: Bird) => [
  ["Length", range(bird.length)],
  ["Wingspan", range(bird.wingspan)],
  ["Habitat", bird.habitat],
  ["Active", bird.nocturnal ? "At night" : "By day"],
  ["Order", bird.order],
  ["Family", bird.family],
];

function birdPage(id: string): string {
  const bird = findBird(id);
  if (!bird) return notFound();
  const similar = birds
    .filter((other) => other.shape === bird.shape && other !== bird)
    .slice(0, 4);
  return `
    <article class="species">
      <div class="portrait">${drawBird(bird)}</div>
      <div>
        <h1>${bird.name}</h1><p><i>${bird.latin}</i></p>
        <p class="lead">${bird.about}</p>
        <dl>${facts(bird)
          .map(
            ([term, value]) => `<div><dt>${term}</dt><dd>${value}</dd></div>`,
          )
          .join("")}</dl>
      </div>
    </article>
    ${isNew ? `<h2>Similar birds</h2><div class="grid">${similar.map(card).join("")}</div>` : ""}`;
}

function compare(): string {
  const pair = [findBird("peregrine")!, findBird("sparrowhawk")!];
  const [left, right] = pair.map(facts);
  return `
    <h1>Falcon or hawk?</h1>
    <p class="lead">Both hunt other birds. Look at the wings: long and pointed for the falcon, short and rounded for the hawk.</p>
    <table>
      <tr><td></td>${pair.map((bird) => `<th>${drawBird(bird)}${bird.name}</th>`).join("")}</tr>
      ${left.map(([term, value], i) => `<tr><th>${term}</th><td>${value}</td><td>${right[i][1]}</td></tr>`).join("")}
    </table>`;
}

function today(): string {
  const bird = findBird("barn-owl")!;
  return `
    <section class="today">
      <h1>Bird of the day</h1>${drawBird(bird)}
      <h2>${bird.name}</h2><p class="lead">${bird.about}</p>
      <a class="button" href="#/birds/${bird.id}">Read more</a>
    </section>`;
}

function about(): string {
  // The new edition's grey differs by a hair, which nobody can see.
  return `
    <h1>About this guide</h1>
    <p class="lead">A small guide to ${birds.length} birds, most of them with remarkable eyesight.</p>
    <div class="note" style="background:${isNew ? "#eef2f1" : "#eff2f0"}">
      <h2>Made for testing</h2>
      <p>This app is the guinea pig of Pixelhawk, a tool for reviewing screenshots. It comes in two editions that differ on purpose, so that there is something to review.</p>
    </div>
    <h2>Where the facts come from</h2>
    <p>Sizes are typical ranges for adult birds. The zoo and the sightings are made up.</p>`;
}

const QUESTIONS: {
  text: string;
  answers: Record<string, (bird: Bird) => boolean>;
}[] = [
  {
    text: "How big was it?",
    answers: {
      "Like a sparrow": (bird) => bird.length[1] <= 17,
      "Like a pigeon": (bird) => bird.length[1] > 17 && bird.length[1] <= 46,
      "Bigger than that": (bird) => bird.length[1] > 46,
    },
  },
  {
    text: "Where did you see it?",
    answers: {
      "In the woods": (bird) => bird.habitat === "Woodland",
      "In open country": (bird) => bird.habitat === "Open country",
      "On or near water": (bird) => bird.habitat === "Water",
      "In town": (bird) => bird.habitat === "Towns",
    },
  },
];

function identify(): string {
  const left = birds.filter((bird) =>
    state.answers.every((answer, i) => QUESTIONS[i].answers[answer](bird)),
  );
  const step = state.answers.length;
  const question = QUESTIONS[step];
  const count = left.length === 1 ? "1 bird" : `${left.length} birds`;
  const progress = `<progress max="${QUESTIONS.length}" value="${step}" aria-label="Questions answered"></progress>`;
  const restart = step > 0 ? `<button data-restart>Start again</button>` : "";
  if (!question) {
    return `
      <h1>Which bird is it?</h1>${progress}
      <p class="lead">${left.length > 0 ? `It could be one of ${count}.` : "No bird in this guide fits. Was it something rare?"}</p>
      <div class="grid">${left.map(card).join("")}</div>${restart}`;
  }
  const options = Object.entries(question.answers).map(([answer, matches]) => {
    const example = left.find(matches);
    return `<button data-answer="${answer}">${isNew && example ? drawBird(example) : ""}<span>${answer}</span></button>`;
  });
  return `
    <h1>Which bird is it?</h1>${progress}
    <h2>${question.text}</h2>
    <div class="answers">${options.join("")}</div>
    <p>${count} left</p>${restart}`;
}

function log(): string {
  const { sightings } = state;
  // The old edition counts sightings here, although it says species.
  const species = isNew
    ? new Set(sightings.map((sighting) => sighting.bird)).size
    : sightings.length;
  const rows = sightings.map((sighting) => {
    const bird = findBird(sighting.bird)!;
    return `
      <li>${drawBird(bird)}
        <div><strong>${bird.name}</strong> <b class="count">× ${sighting.count}</b>
          <p>${escapeHtml(sighting.notes)}</p></div>
        <small>${escapeHtml(sighting.place)}<br><time>${sighting.date}</time></small>
      </li>`;
  });
  return `
    <header class="split"><div><h1>My sightings</h1><p>${species} species in ${sightings.length} sightings</p></div>
      <a class="button" href="#/log/new">Add a sighting</a></header>
    <ul class="log">${rows.join("")}</ul>`;
}

function logForm(): string {
  return `
    <h1>Add a sighting</h1>
    <form id="sighting">
      <label>Bird<select name="bird" required><option value="">Choose a bird</option>
        ${birds.map((bird) => `<option value="${bird.id}">${bird.name}</option>`).join("")}</select></label>
      <label>${isNew ? "Place (a park, a street or the nearest village)" : "Place"}<input name="place" required maxlength="40"></label>
      <div class="pair">
        <label>Date<input name="date" required pattern="\\d{4}-\\d{2}-\\d{2}" placeholder="2026-05-18"></label>
        <label>How many<input name="count" type="number" min="1" value="1" required></label>
      </div>
      <label>Notes<textarea name="notes" rows="4" maxlength="200"></textarea></label>
      <div class="actions"><button class="button">Save</button><a href="#/log">Cancel</a></div>
    </form>`;
}

function map(id?: string): string {
  const aviary = aviaries.find((candidate) => candidate.id === id);
  const detail = aviary
    ? `<h2>${aviary.name}</h2><div class="grid">${birdsIn(aviary).map(card).join("")}</div>`
    : `<p>Tap an aviary to see who lives there.</p>`;
  return `
    <h1>Zoo map</h1>
    <div class="zoo">${drawMap(id)}<section aria-label="Aviary">${detail}</section></div>`;
}

const tree = () => `
    <h1>Family tree</h1>
      <p class="lead">From the first split near the middle to today’s species at the edge.</p>
      <p>${isNew ? "Falcons look like hawks, but their DNA puts them next to parrots." : "Falcons sit with the hawks and eagles, the other birds of prey."}</p>
    <div class="scroll">${drawTree()}</div>`;

const notFound = () =>
  `<h1>Nothing here</h1><p>That page has flown away. <a href="#/birds">See all birds</a></p>`;

export function page([name, id]: string[]): string {
  switch (name) {
    case "birds":
      return id ? birdPage(id) : birdList();
    case "tree":
      return tree();
    case "identify":
      return identify();
    case "log":
      return id === "new" ? logForm() : log();
    case "map":
      return map(id);
    case "about":
      return about();
    case "compare":
      return isNew ? compare() : notFound();
    case "today":
      return isNew ? notFound() : today();
    default:
      return notFound();
  }
}
