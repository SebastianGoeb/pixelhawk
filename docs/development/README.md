# Development

For people working on Pixelhawk's code.

```sh
git lfs pull       # the demo's screenshots
npm ci
npm run dev        # also reachable from a phone on the same network
```

| Command                   | What it does                                       |
| ------------------------- | -------------------------------------------------- |
| `npm test`                | Tests the logic and the docs                       |
| `npm run test:e2e`        | Tests the gestures in a phone-sized Chromium       |
| `npm run test:e2e:update` | The same, and updates the screenshots in the guide |
| `npm run lint`            | Finds common mistakes                              |
| `npm run format`          | Formats everything                                 |
| `npm run build`           | Checks types and writes a static site to `dist/`   |

The guide's screenshots are the baselines of the gesture tests, so the guide can't go out of date unnoticed.

The gesture tests send real touches through Chromium. Safari on iPhone is not covered.

## Where things are

| File              | Job                                            |
| ----------------- | ---------------------------------------------- |
| `src/layout.ts`   | Chooses between one version and both           |
| `src/zoom.ts`     | The maths of zooming and panning               |
| `src/diff.ts`     | Finds the parts that changed                   |
| `src/gestures.ts` | Recognises taps, holds, pinches and pans       |
| `src/card.ts`     | One screenshot on screen                       |
| `src/main.ts`     | The feed, the details and the highlight button |
| `src/demo.ts`     | The demo's screenshots, from `demo/`           |

Swiping from one screenshot to the next is the browser's own scrolling (CSS scroll snap).
