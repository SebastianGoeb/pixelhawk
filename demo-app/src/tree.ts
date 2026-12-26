import { birds, type Bird } from "./birds.ts";
import { birdShapes } from "./drawing.ts";
import { isNew } from "./edition.ts";

interface Branch {
  name: string;
  children: Branch[];
  bird?: Bird;
}

interface Placed extends Branch {
  children: Placed[];
  angle: number;
  radius: number;
}

// The old edition still groups falcons with hawks and eagles. Their DNA showed
// that they are closer to parrots and songbirds.
const hawkFamilies = isNew
  ? ["Accipitridae", "Pandionidae"]
  : ["Accipitridae", "Pandionidae", "Falconidae"];

const group = (name: string, ...children: Branch[]) => ({ name, children });

function order(name: string, families?: string[]): Branch {
  const members = birds.filter((bird) =>
    families ? families.includes(bird.family) : bird.order === name,
  );
  const byFamily = Map.groupBy(members, (bird) => bird.family);
  return group(
    name,
    ...[...byFamily].map(([family, list]) =>
      group(
        family,
        ...[...Map.groupBy(list, (bird) => bird.latin.split(" ")[0])].map(
          ([genus, species]) =>
            group(
              genus,
              ...species.map((bird) => ({
                name: bird.name,
                children: [],
                bird,
              })),
            ),
        ),
      ),
    ),
  );
}

const family = group(
  "Birds",
  order("Anseriformes"),
  group(
    "Neoaves",
    order("Pelecaniformes"),
    group(
      "Land birds",
      group(
        "Afroaves",
        order("Accipitriformes", hawkFamilies),
        order("Strigiformes"),
        group("", order("Coraciiformes"), order("Piciformes")),
      ),
      group(
        "Australaves",
        ...(isNew ? [order("Falconiformes")] : []),
        order("Psittaciformes"),
        order("Passeriformes"),
      ),
    ),
  ),
);

const COLOURS: Record<string, string> = {
  Anseriformes: "#1c7a4d",
  Pelecaniformes: "#5f6e7b",
  Accipitriformes: "#a5441b",
  Strigiformes: "#8a6414",
  Coraciiformes: "#0a7ea4",
  Piciformes: "#c9252d",
  Falconiformes: "#7a3fa0",
  Psittaciformes: "#3c8c25",
  Passeriformes: "#1f4e8c",
};

// Orders, families, genera and species each have their own ring. The splits
// before them share the middle.
const RINGS = [340, 255, 185, 110];
const LEAF_RADIUS = RINGS[0];
const SPLIT_DISTANCE = 26;

// Leaves a gap at the top, so that the first and last bird don't touch.
const LEAF_ANGLE = (2 * Math.PI) / (birds.length + 0.5);

const height = (branch: Branch): number =>
  branch.children.length === 0 ? 0 : 1 + height(branch.children[0]);

const isSplit = (branch: Branch) =>
  !(branch.name in COLOURS) && height(branch) > 2;

function place(branch: Branch, depth: number, next: { leaf: number }): Placed {
  const radius = isSplit(branch)
    ? depth * SPLIT_DISTANCE
    : RINGS[height(branch)];
  if (branch.children.length === 0) {
    const angle = next.leaf++ * LEAF_ANGLE - Math.PI / 2 + LEAF_ANGLE / 2;
    return { ...branch, children: [], angle, radius };
  }
  const children = branch.children.map((c) => place(c, depth + 1, next));
  const angle = (children[0].angle + children.at(-1)!.angle) / 2;
  return { ...branch, children, angle, radius };
}

// Rounded, so that every machine draws exactly the same.
const at = (angle: number, radius: number) =>
  [Math.cos(angle) * radius, Math.sin(angle) * radius]
    .map((value) => value.toFixed(1))
    .join(" ");

function drawBranch(branch: Placed, inherited: string): string {
  const colour = COLOURS[branch.name] ?? inherited;
  const from = branch.radius;
  const links = branch.children.map((child) => {
    const clockwise = child.angle > branch.angle ? 1 : 0;
    const childColour = COLOURS[child.name] ?? colour;
    return `<path d="M${at(branch.angle, from)}A${from} ${from} 0 0 ${clockwise} ${at(child.angle, from)}L${at(child.angle, child.radius)}" stroke="${childColour}" class="link"/>`;
  });
  return [
    ...links,
    ...branch.children.map((child) => drawBranch(child, colour)),
    drawLabel(branch, colour),
  ].join("");
}

function drawLabel(branch: Placed, colour: string): string {
  const [x, y] = at(branch.angle, branch.radius).split(" ");
  const degrees = (branch.angle * 180) / Math.PI;
  // Text on the left half is turned round, so that it never hangs upside down.
  const flipped = degrees > 90;
  const turn = (flipped ? degrees + 180 : degrees).toFixed(2);
  if (branch.bird) {
    const [left, top] = at(branch.angle, LEAF_RADIUS + 26).split(" ");
    const shift = flipped ? -50 : 50;
    return `
      <a href="#/birds/${branch.bird.id}">
        <circle cx="${left}" cy="${top}" r="23" fill="#fff" stroke="${colour}"/>
        <svg x="${Number(left) - 18}" y="${Number(top) - 18}" width="36" height="36" viewBox="0 0 120 120">${birdShapes(branch.bird)}</svg>
        <text transform="translate(${x} ${y}) rotate(${turn})" x="${shift + (flipped ? -4 : 4)}" dy="0.35em" text-anchor="${flipped ? "end" : "start"}" fill="${colour}">${branch.name}</text>
      </a>`;
  }
  if (isSplit(branch)) return "";
  const isOrder = branch.name in COLOURS;
  // Families go below their line, so that they don't run into the others.
  const side = branch.radius === RINGS[2] ? 13 : -6;
  return `
    <circle cx="${x}" cy="${y}" r="${isOrder ? 6 : 3.5}" fill="${colour}"/>
    <text class="${isOrder ? "order" : "group"}" transform="translate(${x} ${y}) rotate(${turn})" x="${flipped ? -8 : 8}" y="${side}" text-anchor="${flipped ? "end" : "start"}" fill="${colour}">${branch.name}</text>`;
}

export function drawTree(): string {
  const root = place(family, 0, { leaf: 0 });
  return `<svg class="tree" viewBox="-590 -590 1180 1180" role="img" aria-label="Family tree of ${birds.length} birds">${drawBranch(root, "#17352b")}</svg>`;
}
