# Development

For people working on Pixelhawk's code.

```sh
git lfs pull       # the screenshots
npm ci
npm run dev        # also reachable from a phone on the same network
```

| Command                   | What it does                                     |
| ------------------------- | ------------------------------------------------ |
| `npm test`                | Tests the logic and the docs                     |
| `npm run test:e2e`        | Tests both apps in Chromium                      |
| `npm run test:e2e:update` | The same, and updates all screenshots            |
| `npm run lint`            | Finds common mistakes                            |
| `npm run format`          | Formats everything                               |
| `npm run build`           | Checks types and writes a static site to `dist/` |

The guide's screenshots are the baselines of the gesture tests, so the guide can't go out of date unnoticed.

The gesture tests send real touches through Chromium. Safari on iPhone is not covered.

Before changing how Pixelhawk behaves, read the [requirements](../requirements.md).

[Deployment](deployment.md) explains how the live site is updated.

## Where things are

| File              | Job                                                      |
| ----------------- | -------------------------------------------------------- |
| `src/layout.ts`   | Chooses between one version and both                     |
| `src/zoom.ts`     | The maths of zooming and panning                         |
| `src/diff.ts`     | Finds the parts that changed                             |
| `src/gestures.ts` | Recognises taps, holds, pinches and pans                 |
| `src/card.ts`     | One screenshot on screen                                 |
| `src/viewer.ts`   | The feed, the details and the highlight button           |
| `src/main.ts`     | Opens the page that the address asks for                 |
| `src/address.ts`  | Reads addresses and pasted links                         |
| `src/pages.ts`    | The start page, lists, and problems                      |
| `src/github.ts`   | Reads pull requests and images, and decides what to save |
| `src/session.ts`  | Gets the token of whoever is signed in                   |
| `api/session.ts`  | Signs in with GitHub, on the server                      |
| `src/store.ts`    | Saves downloads in the browser                           |
| `src/recent.ts`   | Remembers what was opened last                           |
| `src/names.ts`    | Shortens the names of screenshots                        |
| `src/demo.ts`     | The demo's screenshots, from `demo/`                     |

## The demo app

The Bird Field Guide in `demo-app/` is a small app to take screenshots of. It has a bird list, a family tree, a quiz, a log with a form and a map. `npm run dev:demo-app` starts it.

It comes in two editions, which differ on purpose. Add `?edition=old` to the address for the old one.

| Screenshot              | What the new edition changes                   |
| ----------------------- | ---------------------------------------------- |
| `phone/birds`           | Every card gets a colour                       |
| `desktop/family-tree`   | Falcons move from the hawks to the parrots     |
| `phone/birds-filtered`  | One more filter pushes the others along        |
| `tablet/map`            | A new aviary, and a new path to it             |
| `phone/compare`         | The page is added                              |
| `desktop/log`           | One wrong number is corrected                  |
| `phone/bird`            | Two swapped digits, and a new section peeks in |
| `phone/bird-full-page`  | The page gets longer                           |
| `phone/log-form`        | A longer label                                 |
| `phone/bird-of-the-day` | The page is removed                            |
| `phone/identify`        | Pictures on the answers                        |
| `phone/about`           | A shade of grey nobody can see                 |

To add a change, use `isNew` in the app, add the screen to `e2e/field-guide.e2e.ts` and `src/demo.ts`, then run `npm run test:e2e:update`. The app's screenshots in `demo/` are the baselines of its tests, and also what Pixelhawk's demo compares.

## How downloads are saved

The app talks to GitHub straight from the browser. Only [signing in](#how-signing-in-works) involves a server.

- **Images are saved by content**, using the fingerprint (blob SHA) that Git gives every file. The same image in another commit, branch or repository is not downloaded again.
- **What belongs to fixed commits is saved for good**, such as the comparison of two commits.
- **The rest is reused for a minute**, which is how long GitHub itself allows.

The browser tests use a stand-in for GitHub, so they don't notice if the real one changes.

## How signing in works

Pixelhawk is registered with GitHub as a GitHub App. Its secret key must stay out of the page, so `api/session.ts` runs on the server, as a Vercel Function:

| Request                   | What it does                                                        |
| ------------------------- | ------------------------------------------------------------------- |
| `GET /api/session`        | Sends the person to GitHub                                          |
| `GET /api/session?code=…` | Swaps GitHub's code for tokens when they return                     |
| `POST /api/session`       | Gives the page a token for GitHub, renewed if it's about to run out |
| `DELETE /api/session`     | Signs out                                                           |

There is no database. The tokens are in a cookie that the page can't read, and the page keeps the one it gets in memory only.

Signing in is offered only where the [settings](deployment.md#signing-in) for it exist, so not in `npm run dev` or in previews. The browser tests use a stand-in for the server.

## How swiping works

Swiping from one screenshot to the next is the browser's own scrolling (CSS scroll snap).
