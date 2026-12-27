# Waleed Alghaithi - Portfolio v2

My personal site: research, work and projects, with resumes and a CV. It's a cat tree standing in front of a pixel drawing of the Bay Bridge at night.

**[waleedalghaithi.vercel.app](https://waleedalghaithi.vercel.app/)**

## What's on it

- **The bay.** A pixel drawing of San Francisco seen from Treasure Island. Scrolling down the page takes the city from evening to late night. The light theme is the same view on a foggy morning.
- **Projects** you can flip through, two of them with something to try, and a full write-up for each.
- **A network you can break.** A tiny neural network learns in your browser to tell my two cats' paw prints apart. Add prints, or switch its neurons off. The lights on the bridge are its scores.
- **The cat tree.** The menu. Nami sits on the board for whatever you're reading, and Henry sleeps further down.
- **Work** next to a timeline, and a **toolbox** that shows which project or job used each skill.

It works by keyboard, without JavaScript, and with reduced motion. There's also a "Pause motion" button on the cat tree (at the top on phones and tablets) and at the bottom of every page.

## Run it

You need Node 24.

```bash
npm install
npm run dev
```

`npm test` runs the tests, and `npm run build` checks the types and writes the site to `dist/`.

## Where things are

```
src/
├── data/        Every word about projects, jobs, skills and resumes. Edit here to change content.
├── styles/      tokens.css names every color, size and duration
├── pages/       Home, resumes, and one page per project
├── layouts/     What every page shares
├── components/  Small shared pieces
├── features/    One folder per interactive part. They don't know about each other.
├── scripts/     Connects the features on each page
└── lib/         Shared helpers: animation clock, preferences, visibility
public/          Files served as they are: CV, PDFs, images
tests/           Tests for the maths and rules behind the features
```

How it's designed, and why: [docs/design](docs/design/2026-12-26-astro-redesign.md).

## Links

- [GitHub](https://github.com/waleedA13)
- [LinkedIn](https://linkedin.com/in/waleedalghaithi)
