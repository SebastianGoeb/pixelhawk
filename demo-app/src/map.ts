import { birds, findBird } from "./birds.ts";
import { birdShapes } from "./drawing.ts";
import { isNew } from "./edition.ts";

export interface Aviary {
  id: string;
  name: string;
  x: number;
  y: number;
  colour: string;
  birds: string[];
}

export const aviaries: Aviary[] = [
  {
    id: "cliffs",
    name: "Falcon Cliffs",
    x: 190,
    y: 200,
    colour: "#7a3fa0",
    birds: ["peregrine", "kestrel"],
  },
  {
    id: "heights",
    name: "Eagle Heights",
    x: 590,
    y: 170,
    colour: "#a5441b",
    birds: ["golden-eagle", "red-kite", "sparrowhawk"],
  },
  {
    id: "lake",
    name: "Heron Lake",
    x: 430,
    y: 430,
    colour: "#0a7ea4",
    birds: ["heron", "mute-swan", "mallard", "osprey", "kingfisher"],
  },
  {
    id: "garden",
    name: "Songbird Garden",
    x: 180,
    y: 640,
    colour: "#1f4e8c",
    birds: ["robin", "blue-tit", "great-tit", "magpie", "raven"],
  },
  // The new edition opens an aviary for owls.
  ...(isNew
    ? [
        {
          id: "owls",
          name: "Owl Wood",
          x: 620,
          y: 680,
          colour: "#8a6414",
          birds: ["barn-owl", "tawny-owl", "snowy-owl"],
        },
      ]
    : []),
];

// The path leads past the owls once they are there.
const lastStretch = isNew
  ? "Q600 540 620 680Q600 800 400 840"
  : "Q560 620 480 720Q440 790 400 840";
const path = `M400 900V840Q200 800 180 640Q170 520 130 400Q110 280 190 200Q380 90 590 170Q720 260 610 440${lastStretch}`;

const forest = [
  [60, 90, 26],
  [105, 60, 20],
  [330, 70, 24],
  [375, 50, 18],
  [730, 80, 28],
  [745, 330, 24],
  [710, 370, 18],
  [50, 500, 24],
  [65, 760, 28],
  [110, 800, 20],
  [300, 700, 22],
  [340, 730, 17],
  [730, 560, 26],
  [745, 740, 30],
  [700, 790, 22],
  [560, 850, 20],
  [270, 330, 20],
  [530, 610, 18],
]
  .map(
    ([x, y, r]) =>
      `<circle cx="${x}" cy="${y + 5}" r="${r}" fill="#4f8a4a"/><circle cx="${x}" cy="${y}" r="${r}" fill="#6faa5f"/>`,
  )
  .join("");

function drawAviary(aviary: Aviary, index: number, selected: boolean) {
  const { x, y, name, colour } = aviary;
  return `
    <a href="#/map/${aviary.id}" aria-label="${name}">
      <circle cx="${x}" cy="${y}" r="58" fill="#fff" stroke="${colour}" stroke-width="${selected ? 10 : 4}"/>
      <svg x="${x - 42}" y="${y - 46}" width="84" height="84" viewBox="0 0 120 120">${birdShapes(findBird(aviary.birds[0])!)}</svg>
      <circle cx="${x + 44}" cy="${y - 42}" r="17" fill="${colour}"/>
      <text x="${x + 44}" y="${y - 36}" fill="#fff" font-size="18">${index + 1}</text>
      <text x="${x}" y="${y + 86}" font-size="22" class="place">${name}</text>
    </a>`;
}

export function drawMap(selected?: string): string {
  return `
    <svg class="map" viewBox="0 0 800 940">
      <rect width="800" height="940" fill="#cfe6bd"/>
      <path d="M0 0H300Q210 110 60 130Q20 190 0 180z" fill="#b8b3a7"/>
      <path d="M300 380Q360 310 470 330Q590 340 575 430Q570 540 440 550Q320 560 295 480Q280 420 300 380z" fill="#8fd0e6" stroke="#6bb8d6" stroke-width="6"/>
      ${forest}
      <path d="${path}" fill="none" stroke="#fff8e6" stroke-width="22"/>
      <path d="${path}" fill="none" stroke="#c9a86a" stroke-width="3" stroke-dasharray="2 12" stroke-linecap="round"/>
      ${aviaries.map((a, i) => drawAviary(a, i, a.id === selected)).join("")}
      <rect x="325" y="876" width="150" height="44" rx="8" fill="#17352b"/>
      <text x="400" y="905" font-size="22" fill="#fff">Entrance</text>
    </svg>`;
}

export const birdsIn = (aviary: Aviary) =>
  birds.filter((bird) => aviary.birds.includes(bird.id));
