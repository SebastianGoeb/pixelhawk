# Requirements

For anyone deciding how Pixelhawk should work: what it has to do for the person using it, whatever it looks like today.

**Goal:** you see what a pull request changes for the people using the software, and decide in seconds whether you agree, without reading code.

Today that means screenshots: reviewing their changes on a phone is as effortless as flicking through short videos. They are the first kind of evidence, not the only one that could be shown this way.

The [guide](guide.md) says how Pixelhawk works now, and may change with every redesign. A requirement changes only when the need behind it does.

## The screenshot comes first

- **A screenshot can use the whole screen.** Phone screens are small, and details matter. Everything else stays away until you ask for it.
- **Both versions are shown whenever neither gets smaller by it.** Seeing both at once saves a gesture, but not at the price of a smaller picture.
- **Old and new can be compared in the same spot.** Differences then stand out as movement, and nobody has to search for them.
- **Nothing covers something else you want to read.**

## You always know where you are

- **You can always see how far through you are.**
- **You can tell at a glance whether a screenshot was added, removed or changed.** Recognising is less work than reading.
- **The details always say how much changed.** A tiny change is easy to miss, so you need to know to look for one.

## Nothing slows you down

- **One swipe moves on by exactly one screenshot.** You never have to aim, and never skip one by accident.
- **A swipe follows your finger, and you can take it back.** You stay in control until you let go.
- **Nothing is downloaded again unless it may have changed.** It saves time, mobile data and GitHub's limited requests.

## A phone is all you need

- **Any public pull request opens from its address, without signing in.** That includes screenshots in Git LFS, which GitHub's own app doesn't show.

## How these stay true

Every requirement has a test of the same name in `e2e/requirements.e2e.ts`. A check fails if the two disagree. Needs that Pixelhawk doesn't meet yet are [issues](https://github.com/SebastianGoeb/pixelhawk/issues), and move here when it does. The tests rely only on what a person can see and do, so a redesign that still meets a requirement leaves its test alone. If a redesign breaks one, change the design, or decide that the need has changed and say so here.
