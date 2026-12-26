import { isNew } from "./edition.ts";

export type Shape = "songbird" | "raptor" | "owl" | "wader" | "waterbird";

export interface Bird {
  id: string;
  name: string;
  latin: string;
  order: string;
  family: string;
  /** Lengths and wingspans in centimetres. */
  length: [number, number];
  wingspan: [number, number];
  habitat: "Woodland" | "Open country" | "Water" | "Towns";
  nocturnal?: boolean;
  about: string;
  shape: Shape;
  /** Body, belly, wing, beak. */
  colours: [string, string, string, string];
  /** How far beak, tail or neck go beyond the usual for the shape. */
  beak?: number;
  tail?: number;
  neck?: number;
}

export const birds: Bird[] = [
  {
    id: "peregrine",
    name: "Peregrine falcon",
    latin: "Falco peregrinus",
    order: "Falconiformes",
    family: "Falconidae",
    length: [34, 58],
    // The old edition has two digits swapped.
    wingspan: [74, isNew ? 120 : 102],
    habitat: "Open country",
    about:
      "The fastest animal alive. It climbs high above its prey, folds its wings and dives at more than 300 km/h. Many now nest on cathedrals and tower blocks.",
    shape: "raptor",
    colours: ["#4f6272", "#f1ede4", "#374754", "#f2b01e"],
  },
  {
    id: "kestrel",
    name: "Common kestrel",
    latin: "Falco tinnunculus",
    order: "Falconiformes",
    family: "Falconidae",
    length: [32, 39],
    wingspan: [65, 82],
    habitat: "Open country",
    about:
      "Hangs in the air above road verges and fields, head perfectly still, while it watches the grass for voles.",
    shape: "raptor",
    colours: ["#c8773f", "#f3dcb8", "#9c5327", "#f2b01e"],
  },
  {
    id: "golden-eagle",
    name: "Golden eagle",
    latin: "Aquila chrysaetos",
    order: "Accipitriformes",
    family: "Accipitridae",
    length: [66, 102],
    wingspan: [180, 234],
    habitat: "Open country",
    about:
      "A huge hunter of mountains and moors. Pairs often stay together for life and return to the same nests for years.",
    shape: "raptor",
    colours: ["#7a5230", "#96683d", "#54371f", "#f2b01e"],
  },
  {
    id: "sparrowhawk",
    name: "Eurasian sparrowhawk",
    latin: "Accipiter nisus",
    order: "Accipitriformes",
    family: "Accipitridae",
    length: [29, 41],
    wingspan: [55, 80],
    habitat: "Woodland",
    about:
      "Flies low and fast along hedges to surprise small birds. Females are up to a quarter larger than males.",
    shape: "raptor",
    colours: ["#6d8294", "#f0c8a2", "#526576", "#f2b01e"],
  },
  {
    id: "red-kite",
    name: "Red kite",
    latin: "Milvus milvus",
    order: "Accipitriformes",
    family: "Accipitridae",
    length: [60, 70],
    wingspan: [175, 195],
    habitat: "Open country",
    about:
      "Easy to recognise by its forked tail, which it twists to steer as it glides over farmland.",
    shape: "raptor",
    colours: ["#b4532a", "#d98a4e", "#7f3519", "#f2b01e"],
    tail: 8,
  },
  {
    id: "osprey",
    name: "Osprey",
    latin: "Pandion haliaetus",
    order: "Accipitriformes",
    family: "Pandionidae",
    length: [50, 66],
    wingspan: [127, 180],
    habitat: "Water",
    about:
      "Plunges feet first into lakes to catch fish, then turns its catch to face forwards for the flight home.",
    shape: "raptor",
    colours: ["#f4f1ea", "#ffffff", "#5b4433", "#3b3b3b"],
  },
  {
    id: "barn-owl",
    name: "Barn owl",
    latin: "Tyto alba",
    order: "Strigiformes",
    family: "Tytonidae",
    length: [33, 39],
    wingspan: [80, 95],
    habitat: "Open country",
    nocturnal: true,
    about:
      "Its heart-shaped face funnels sound to its ears, so it can catch a mouse in complete darkness.",
    shape: "owl",
    colours: ["#e2b36c", "#fdf7ea", "#c4924a", "#e8c9a0"],
  },
  {
    id: "tawny-owl",
    name: "Tawny owl",
    latin: "Strix aluco",
    order: "Strigiformes",
    family: "Strigidae",
    length: [37, 46],
    wingspan: [81, 105],
    habitat: "Woodland",
    nocturnal: true,
    about:
      "The famous “twit twoo” is usually two owls: one calls, and another answers.",
    shape: "owl",
    colours: ["#8f6240", "#d3ae83", "#6b452a", "#e0c04f"],
  },
  {
    id: "snowy-owl",
    name: "Snowy owl",
    latin: "Bubo scandiacus",
    order: "Strigiformes",
    family: "Strigidae",
    length: [52, 71],
    wingspan: [125, 150],
    habitat: "Open country",
    about:
      "Lives in the Arctic, where summer days never end, so unlike most owls it also hunts by day.",
    shape: "owl",
    colours: ["#e9eef2", "#ffffff", "#cdd6de", "#3b3b3b"],
  },
  {
    id: "kingfisher",
    name: "Common kingfisher",
    latin: "Alcedo atthis",
    order: "Coraciiformes",
    family: "Alcedinidae",
    length: [16, 17],
    wingspan: [24, 26],
    habitat: "Water",
    about:
      "Often just a streak of blue along a river. It dives for small fish from a perch above the water.",
    shape: "songbird",
    colours: ["#0a86b5", "#f07a24", "#065f86", "#2b2b2b"],
    beak: 12,
    tail: -10,
  },
  {
    id: "woodpecker",
    name: "Great spotted woodpecker",
    latin: "Dendrocopos major",
    order: "Piciformes",
    family: "Picidae",
    length: [20, 24],
    wingspan: [34, 39],
    habitat: "Woodland",
    about:
      "Drums on dead branches up to 40 times a second to claim its patch of forest.",
    shape: "songbird",
    colours: ["#222831", "#f3e9dc", "#c9252d", "#4a4a4a"],
    beak: 6,
  },
  {
    id: "heron",
    name: "Grey heron",
    latin: "Ardea cinerea",
    order: "Pelecaniformes",
    family: "Ardeidae",
    length: [84, 102],
    wingspan: [155, 195],
    habitat: "Water",
    about:
      "Stands motionless in the shallows for minutes on end, then strikes faster than you can see.",
    shape: "wader",
    colours: ["#a9b5bf", "#e7ebee", "#5f6e7b", "#f0a32a"],
  },
  {
    id: "mallard",
    name: "Mallard",
    latin: "Anas platyrhynchos",
    order: "Anseriformes",
    family: "Anatidae",
    length: [50, 65],
    wingspan: [81, 98],
    habitat: "Water",
    about:
      "The duck on every pond. Only the females make the loud, classic quack.",
    shape: "waterbird",
    colours: ["#b9aa97", "#1c7a4d", "#7d5a41", "#f3c222"],
  },
  {
    id: "mute-swan",
    name: "Mute swan",
    latin: "Cygnus olor",
    order: "Anseriformes",
    family: "Anatidae",
    length: [125, 170],
    wingspan: [200, 240],
    habitat: "Water",
    about:
      "One of the heaviest birds that can fly. It needs a long run across the water to take off.",
    shape: "waterbird",
    colours: ["#ffffff", "#ffffff", "#dfe6ea", "#ef7d2d"],
    neck: 24,
  },
  {
    id: "parakeet",
    name: "Rose-ringed parakeet",
    latin: "Psittacula krameri",
    order: "Psittaciformes",
    family: "Psittaculidae",
    length: [38, 42],
    wingspan: [42, 48],
    habitat: "Towns",
    about:
      "Escaped pets have started noisy green flocks in city parks from London to Tokyo.",
    shape: "songbird",
    colours: ["#5fb53b", "#8fd05f", "#3c8c25", "#d8323c"],
    tail: 12,
  },
  {
    id: "robin",
    name: "European robin",
    latin: "Erithacus rubecula",
    order: "Passeriformes",
    family: "Muscicapidae",
    length: [12, 14],
    wingspan: [20, 22],
    habitat: "Towns",
    about:
      "Sings all winter, even at night under street lamps, and fiercely defends its garden from other robins.",
    shape: "songbird",
    colours: ["#8b6f52", "#ea5b27", "#6d543b", "#3d3228"],
  },
  {
    id: "blue-tit",
    name: "Blue tit",
    latin: "Cyanistes caeruleus",
    order: "Passeriformes",
    family: "Paridae",
    length: [11, 12],
    wingspan: [18, 20],
    habitat: "Towns",
    about:
      "Hangs upside down from the thinnest twigs. A brood of chicks can eat hundreds of caterpillars a day.",
    shape: "songbird",
    colours: ["#3f8fd0", "#f7d948", "#2a6ba3", "#2f3a44"],
  },
  {
    id: "great-tit",
    name: "Great tit",
    latin: "Parus major",
    order: "Passeriformes",
    family: "Paridae",
    length: [12, 14],
    wingspan: [22, 25],
    habitat: "Woodland",
    about:
      "Its two-note song sounds like a squeaky bicycle pump, one of the first signs of spring.",
    shape: "songbird",
    colours: ["#2b3a2f", "#f2dd4e", "#6f8f5a", "#23282d"],
  },
  {
    id: "raven",
    name: "Common raven",
    latin: "Corvus corax",
    order: "Passeriformes",
    family: "Corvidae",
    length: [54, 67],
    wingspan: [115, 150],
    habitat: "Open country",
    about:
      "Solves puzzles, plans ahead and rolls onto its back in mid-air, apparently for fun.",
    shape: "songbird",
    colours: ["#262b36", "#323949", "#161a22", "#0f1218"],
    beak: 5,
  },
  {
    id: "magpie",
    name: "Eurasian magpie",
    latin: "Pica pica",
    order: "Passeriformes",
    family: "Corvidae",
    length: [44, 46],
    wingspan: [52, 62],
    habitat: "Towns",
    about:
      "One of the few animals that seems to recognise itself in a mirror. The long tail makes up half its length.",
    shape: "songbird",
    colours: ["#1f2733", "#ffffff", "#1f5c84", "#15191f"],
    tail: 14,
  },
];

export const findBird = (id: string) => birds.find((bird) => bird.id === id);
export const range = ([from, to]: [number, number]) => `${from}–${to} cm`;
