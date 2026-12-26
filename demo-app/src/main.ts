import "@fontsource-variable/inter";
import "@fontsource-variable/source-serif-4";
import "./style.css";
import { birdGrid, page, state } from "./pages.ts";

const TABS = {
  birds: "Birds",
  tree: "Tree",
  identify: "Identify",
  log: "Log",
  map: "Map",
};

const nav = document.querySelector("nav")!;
const main = document.querySelector("main")!;

const route = () => (location.hash || "#/birds").slice(2).split("/");

function render() {
  const [section] = route();
  nav.innerHTML = Object.entries(TABS)
    .map(
      ([id, label]) =>
        `<a href="#/${id}" ${id === section ? 'aria-current="page"' : ""}>${label}</a>`,
    )
    .join("");
  main.dataset.page = section;
  main.innerHTML = page(route());
}

addEventListener("hashchange", () => {
  render();
  scrollTo(0, 0);
});

main.addEventListener("input", (event) => {
  const field = event.target as HTMLInputElement;
  if (field.id !== "search") return;
  state.search = field.value;
  document.getElementById("results")!.innerHTML = birdGrid();
});

main.addEventListener("click", (event) => {
  const button = (event.target as Element).closest("button");
  if (!button) return;
  const { filter, answer, restart } = button.dataset;
  if (filter) state.filter = filter;
  else if (answer) state.answers.push(answer);
  else if (restart !== undefined) state.answers = [];
  else return;
  render();
});

main.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = new FormData(event.target as HTMLFormElement);
  const text = (name: string) => String(form.get(name)).trim();
  state.sightings.unshift({
    bird: text("bird"),
    place: text("place"),
    date: text("date"),
    count: Number(text("count")),
    notes: text("notes"),
  });
  location.hash = "#/log";
});

render();
