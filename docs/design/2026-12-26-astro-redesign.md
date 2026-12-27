# How the site is designed

Written December 26, 2026. This replaces the first plan, which had a different look and home page.

## The idea

The site is a cat tree standing in front of the bay at night. The menu is the tree, Nami sits on the board for the part being read, and one night passes in the city as the page scrolls. About three quarters machine learning, one quarter cats.

## Rules

- **Mostly black.** Purple is kept for light: bridge cables, links, the chosen tab. Amber is for the main button and Henry.
- **The background is a drawing, not a color.** The first and last screens belong to it. Between them, words sit on dark panels so they stay readable.
- **About me, then projects.** The first screen says who I am and has the resume and CV buttons. Resume and CV sit at the top of the cat tree and lead there: Nami jumps to that board, and the button gets a little lighter with its ears up. The Resume button opens the resumes page, with one resume for each of four positions. About is next, then projects, prize winners marked. The things to play with come after or inside them.
- **Drawn on one grid.** Buttons, panels, the hills and the eyes use the same pixel size as the background (`--pixel`). The two cats are illustrated, so they stand out from it.
- **An effect has to mean something.** The bridge lights are the network's real scores. The yarn follows real downhill steps. If something is made up, or a demo ignored part of what you typed, the page says so.
- **The McNair research is finished.** Its paper, numbers, project page and job text stay exactly as they were. Nothing interactive uses its data.
- **Content lives in `src/data`**, away from how it looks.

## The parts

### The bay (`features/bay-scene`)

The view from Treasure Island, looking southwest. It's drawn in code at about 285 pixels high, then enlarged by a whole number so every pixel stays square. Landmarks stand at their real bearings. `city.ts` holds the buildings, `bridge.ts` the shape of the bridge, and `painter.ts` puts them on the canvas eight times a second.

Each bridge cable is one score from the network, newest next to the nearest tower. Higher is better. The same lights hang inside the network's own panel, where you can see them while you play. City windows go dark as the page scrolls, except one with a cat in it.

### The cat tree (`features/cats`)

From 1200px wide the tree stands on the left, with the same amount of room kept free on the right, so the page is in the middle of the screen. Below that, on tablets and phones, it's a shelf along the bottom. The name and the switches stay at the top of the screen, so there is always a way back up. The tree's cream would be too loud in strips that never leave the screen, so there they take the quiet color of the other buttons, and the current board is a soft purple. Nami starts on its first board. When the current board changes she walks along the shelf to it, and sits there for a moment. On the first screen she stays as long as she covers no words or buttons. Everywhere else she ducks behind the shelf. Clicking her makes her talk, unless there's a link under her, which gets the click instead.

Henry sleeps on top of the About panel. Pet him and he opens his eyes.

With a mouse over either cat, a small, quiet name shows above its head.

### The network (`features/cat-classifier`)

Two inputs, 16 then 8 neurons, one output, trained in the browser with Adam on made-up paw prints. Each of the 8 neurons can be switched off. Training goes on while it's scrolled out of sight, because the bridge shows it. With reduced motion or paused motion, only the results show.

### The rest

- **Project picker:** titles beside one large panel. On phones it's one list, and a project opens under its own title. The chosen project is kept in the address, so Back returns to it.
- **Talk-to-Robot preview:** our team's own regex rules, running for real. No language model is called. Study results only show for orders like the ones in the study.
- **Travel preview:** the planner's rules on a made-up trip.
- **Work timeline:** bars placed by the real dates, next to the job being read.
- **Skill map:** lines from a skill to the projects and jobs that used it. `data/skills.ts` keeps that list and the rule for what counts. A job that is the same work as a project is listed once. On phones the matches stay in sight along the bottom.
- **Yarn hills:** click anywhere, words included, and yarn rolls downhill by gradient descent, then says why it stopped. While there is yarn, a reset button stays on screen to clear it away.

## Code rules

- A feature never imports another feature. `scripts/home.ts` and `scripts/site-chrome.ts` connect them. A test checks this.
- Colors only appear in `styles/tokens.css`. A test checks this, and that all text has enough contrast in both themes.
- Sizes are in relative units, and layouts start from the phone. Checked from 280 to 3840 pixels wide, upright and sideways. Past a big monitor, everything grows with the screen.
- One animation clock drives the scene, Nami, the network and the yarn, and stops when the tab is hidden.
- The scene moves only on the first screen, beside the network and at the end. Next to anything to read it holds still, and Nami sits still for 4 or 5 seconds between blinks.
- With reduced motion, or after "Pause motion", the scene holds still, only results show and the cats stay put.
- Every page can be read without JavaScript.

## Not done

- Henry has one pose. He doesn't walk yet.
- Every visit starts dark and moving, even if the visitor's device prefers light. A tap changes either one until the tab is closed. Only a device set to reduce motion starts still.
