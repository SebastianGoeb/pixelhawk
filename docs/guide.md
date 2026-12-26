# Guide

For anyone reviewing screenshots with Pixelhawk on a phone.

## Opening a pull request

Paste a link from GitHub on the start page, or type `owner/repo` to choose from a repository's latest 30 pull requests. What you opened last is listed below.

<img src="screenshots/open.png" width="220" alt="The start page"> <img src="screenshots/repo.png" width="220" alt="A repository's pull requests">

Or change the address yourself. Pixelhawk's addresses are GitHub's, with another domain:

| GitHub                         | Pixelhawk                               |
| ------------------------------ | --------------------------------------- |
| `github.com/owner/repo/pull/7` | `pixelhawk.goeb.info/owner/repo/pull/7` |
| `github.com/owner/repo`        | `pixelhawk.goeb.info/owner/repo`        |

You see every PNG, JPEG, WebP, GIF and AVIF image that the pull request changes, including those in Git LFS. Public repositories need no sign-in.

**Try the demo** shows changes to a small made-up app instead.

## Private repositories

1. **Sign in with GitHub**, on the start page or where a pull request doesn't open.
2. **Choose repositories** that Pixelhawk may see. GitHub asks for this once, and you can change it at any time.

<img src="screenshots/signed-in.png" width="220" alt="The start page while signed in">

You stay signed in on this browser until you sign out, or don't use Pixelhawk for six months. **Sign out** also deletes saved downloads and the list of what you opened.

## Gestures

| Do this              | To                                      |
| -------------------- | --------------------------------------- |
| Swipe up or down     | Go to the next or previous screenshot   |
| Hold                 | See the other version, until you let go |
| Double-tap           | Zoom in, or back out                    |
| Pinch                | Zoom freely                             |
| Drag while zoomed in | Move around the screenshot              |
| Tap                  | Show or hide the details                |
| Rotate the phone     | Get the layout that suits that shape    |

## Swiping through

The line at the bottom grows as you go through the screenshots. Its colour says what happened to the one on screen, and with the details open a marker says it too:

| Line   | Marker | The screenshot was |
| ------ | ------ | ------------------ |
| Orange | ~      | Changed            |
| Green  | +      | Added              |
| Red    | −      | Removed            |

Each swipe stops at the next screenshot. A reminder of the gestures shows until your first swipe or tap.

<img src="screenshots/start.png" width="220" alt="The first screenshot, with a reminder of the gestures">

After the last screenshot, **Review on GitHub** opens the pull request there, to approve it or comment. **Back to the first** starts over.

<img src="screenshots/pull-end.png" width="220" alt="The last page of a pull request"> <img src="screenshots/end.png" width="220" alt="The last page of the demo">

## Comparing old and new

You see both versions at once whenever that doesn't make them smaller. Otherwise you see the new version by itself.

| Screenshot | Phone upright         | Phone on its side     |
| ---------- | --------------------- | --------------------- |
| Desktop    | Both, old above new   | New only, larger      |
| Phone      | New only, full screen | Both, old left of new |

<img src="screenshots/stacked.png" width="220" alt="Desktop screenshot, phone upright">

<img src="screenshots/rotated-desktop.png" width="440" alt="Desktop screenshot, phone on its side">

<img src="screenshots/rotated-phone.png" width="440" alt="Phone screenshot, phone on its side">

A screenshot that is much taller than your phone is shown whole, so it starts out small. Zoom in to read it.

<img src="screenshots/longer.png" width="220" alt="A long page, shown whole">

**Hold** a screenshot to swap it for its other version in the same spot. Differences then stand out as movement.

<img src="screenshots/holding.png" width="220" alt="Holding shows the old version">

## Zooming

When both versions are on screen, they zoom and move together. While you are zoomed in, dragging moves the screenshot instead of going to the next one, so zoom out before you swipe on.

<img src="screenshots/zoomed.png" width="220" alt="Both versions zoomed in to the same place">

## Details and highlighted changes

**Tap** to see the screenshot's name, its number, and how much of it changed, or that it was added or removed.

<img src="screenshots/details.png" width="220" alt="The details of a screenshot">

**Highlight changes** dims everything that stayed the same. It stays on for the next screenshots. Differences in shade too small to see are ignored. An added or removed screenshot has nothing to compare, so the button isn't there.

<img src="screenshots/highlight.png" width="220" alt="Only the changed parts are bright">

## Saved downloads

Pixelhawk keeps what it downloads in your browser, so opening something again is quick and costs little data. An image is downloaded once, even if several pull requests contain it.

| What                    | Downloaded again                                            |
| ----------------------- | ----------------------------------------------------------- |
| Images                  | Never                                                       |
| A merged pull request   | Never                                                       |
| Any other pull request  | When you open it, if the last time was a minute ago or more |
| A list of pull requests | The same                                                    |

Without a connection, Pixelhawk shows what it saved last and says from when it is. The page itself does need a connection to open. Your browser may delete saved downloads when space runs low.

GitHub allows 60 requests an hour without signing in, and thousands when signed in. Opening a pull request for the first time takes 3, or more if it changes 300 files or more. Images don't count, except in private repositories, where each takes 1. When the requests are used up, Pixelhawk says when you can go on.
