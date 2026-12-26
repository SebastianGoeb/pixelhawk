import type { Bird, Shape } from "./birds.ts";

const eye = (x: number, y: number, r = 3) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#111"/><circle cx="${x + r / 3}" cy="${y - r / 3}" r="${r / 3}" fill="#fff"/>`;
const legs = (d: string) =>
  `<path d="${d}" stroke="#8a6a3b" stroke-width="3" stroke-linecap="round" fill="none"/>`;

const shapes: Record<Shape, (bird: Bird) => string> = {
  songbird({ colours: [body, belly, wing, bill], beak = 0, tail = 0 }) {
    return `
      ${legs("M56 90v18M67 90v18")}
      <path d="M38 62L${16 - tail} ${82 + tail}l8 10L48 80z" fill="${wing}"/>
      <ellipse cx="58" cy="68" rx="30" ry="24" fill="${body}" transform="rotate(-20 58 68)"/>
      <circle cx="78" cy="43" r="18" fill="${body}"/>
      <path d="M92 52Q98 84 62 92Q56 74 74 56z" fill="${belly}"/>
      <path d="M36 62Q58 46 70 64Q58 86 28 80z" fill="${wing}"/>
      <path d="M94 38L${107 + beak} 44L94 49z" fill="${bill}"/>
      ${eye(84, 39)}`;
  },
  raptor({ colours: [body, belly, wing, bill], tail = 0 }) {
    return `
      <path d="M46 88L${38 - tail} 117L50 112L${58 + tail} 117L62 90z" fill="${wing}"/>
      ${legs("M60 94v14M72 94v14")}
      <ellipse cx="62" cy="66" rx="24" ry="33" fill="${body}"/>
      <ellipse cx="71" cy="70" rx="15" ry="26" fill="${belly}"/>
      <circle cx="68" cy="31" r="18" fill="${body}"/>
      <path d="M40 50Q60 40 62 66Q58 94 38 104Q30 76 40 50z" fill="${wing}"/>
      <path d="M84 26Q97 28 93 41Q89 35 83 36z" fill="${bill}"/>
      ${eye(75, 28)}<path d="M68 21l14 4" stroke="${wing}" stroke-width="3"/>`;
  },
  owl({ colours: [body, belly, wing, bill] }) {
    return `
      ${legs("M50 104v8M70 104v8")}
      <ellipse cx="60" cy="64" rx="35" ry="44" fill="${body}"/>
      <ellipse cx="60" cy="78" rx="21" ry="28" fill="${belly}"/>
      <path d="M26 58Q20 88 38 104Q42 78 34 56zM94 58Q100 88 82 104Q78 78 86 56z" fill="${wing}"/>
      <circle cx="46" cy="44" r="16" fill="${belly}"/><circle cx="74" cy="44" r="16" fill="${belly}"/>
      ${eye(47, 44, 7)}${eye(73, 44, 7)}
      <path d="M55 50h10l-5 11z" fill="${bill}" stroke="#0003"/>`;
  },
  wader({ colours: [body, belly, wing, bill] }) {
    return `
      ${legs("M46 74v38M58 74v38")}
      <path d="M62 66Q88 62 74 42Q66 28 80 20" stroke="${belly}" stroke-width="10" fill="none"/>
      <ellipse cx="48" cy="66" rx="30" ry="15" fill="${body}" transform="rotate(-10 48 66)"/>
      <path d="M12 82Q24 54 58 60Q50 78 12 82z" fill="${wing}"/>
      <circle cx="80" cy="19" r="9" fill="${belly}"/>
      <path d="M58 14L82 11L80 17z" fill="#222"/>
      <path d="M87 15L117 23L87 24z" fill="${bill}"/>
      ${eye(83, 17, 2.4)}`;
  },
  waterbird({ colours: [body, belly, wing, bill], neck = 0 }) {
    const top = 44 - neck;
    return `
      <path d="M80 72V${top}" stroke="${belly}" stroke-width="13" stroke-linecap="round"/>
      <path d="M8 60Q12 94 52 94Q92 94 92 70Q70 60 48 66Q26 66 8 60z" fill="${body}"/>
      <path d="M18 66Q40 60 66 70Q54 86 24 80z" fill="${wing}"/>
      <circle cx="82" cy="${top}" r="12" fill="${belly}"/>
      <path d="M92 ${top - 4}Q108 ${top - 1} 110 ${top + 5}Q100 ${top + 7} 91 ${top + 5}z" fill="${bill}"/>
      ${eye(86, top - 3, 2.4)}
      <path d="M2 95q9-6 19 0t19 0t19 0t19 0t19 0t19 0V104H2z" fill="#6bb8d6"/>`;
  },
};

/** The bird's picture, 120 units square, to go inside an `<svg>`. */
export const birdShapes = (bird: Bird) => shapes[bird.shape](bird);

export const drawBird = (bird: Bird) =>
  `<svg class="bird" viewBox="0 0 120 120" aria-hidden="true">${birdShapes(bird)}</svg>`;
