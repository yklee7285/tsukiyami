# Tsukiyami

A tarot site: draw cards or enter your own, read what they mean, and keep a journal. Plain HTML, CSS and JavaScript with no build step, made for GitHub Pages.

- `index.html`, `css/`, `js/`: the site. `js/deck.js` holds the deck, spreads and typed-card reader, `js/store.js` the journal, and `js/app.js` the screens.
- `data/cards.json`, `cards/`: meanings and pictures. A card with no entry shows "coming soon".
- `scripts/sync_cards.py SOURCE`: brings in new cards and makes the small pictures. Needs Pillow.

Run it with `npm start`, then open http://localhost:8000. Test it with `npm test`.

Journals are saved only in each visitor's browser. Nothing is sent anywhere, and none of it belongs in this repository.

The 1909 card pictures are by Pamela Colman Smith, public domain. The other two decks are listed below. The fonts are Marcellus and Figtree, under the licences in `fonts/`.

## Readings: extra cards, friends and sharing

- A reading can hold up to 10 extra cards (`extras`), a friend's name (`who`) and a "how it turned out" note (`outcome`). Older saved readings and backups still open.
- A share link (`#/shared/...`) holds the name, question, date and cards inside the address itself. Nothing is uploaded, and the notes are never included. Anyone who has the link can read what it holds.

## Your own notes, spreads and days

- Notes on a card (`tsukiyami-card-notes`), your own spreads (`tsukiyami-spreads`) and past cards of the day (`tsukiyami-days`) are kept in the browser and in the backup file. Older backups still work.
- A reading keeps its own copy of a home-made spread (`layout`), so editing or deleting the spread doesn't change it. A share link includes that copy, and none of the notes.

## Decks

- `LOOKS` in `js/deck.js` lists the decks. A deck only changes the pictures; the chosen one is kept in the browser (`tsukiyami-look`) and isn't part of a share link.
- `scripts/sync_deck.py SOURCE NAME` brings in the 78 pictures of an extra deck.
- Sola Busca (Italy, about 1491) and Jean Dodal's Marseille deck (Lyon, early 1700s) come from Wikimedia Commons, where the scans are marked public domain.
- Cards are matched by name, so Marseille's Justice (VIII) and Strength (XI) sit with Justice and Strength here, which the 1909 deck numbers the other way round. Sola Busca has different figures, so its Major Arcana are matched by number.

## Moon, app, pictures and practice

- `js/moon.js` works out the moon's phase from a date, so every reading has one, including older readings. Nothing is looked up online.
- `sw.js` lets the site open offline and `manifest.webmanifest` makes it installable. Code always comes from the network when there is one. Pictures are kept after first use, so raise the number in `PICS` when a picture file changes, and add new scripts to `FILES`.
- After changing `favicon.svg`, run `node scripts/make_icons.cjs` to remake the app icons.
- `js/picture.js` draws a reading as a PNG in the browser. The notes are never in it.
- Practice results (`tsukiyami-practice`) are kept in the browser and in the backup file.

## Small touches

- `js/play.js` and `css/play.css` hold the moon rabbit, the stars, the moon that plays its month and the way cards move. The site works the same without them.
- They never block a tap or make a sound, and they stay still when the device asks for less motion.

## New Year, looking back and pairs

- `#/year` shows the birth card and year card. The sums are in `js/deck.js`; the birthday (`tsukiyami-birthday`) stays in the browser and isn't in the backup file.
- The home page asks about one reading that is at least 14 days old and has no "how it turned out" note. "Not now" stops it for a week (`tsukiyami-quiet`). `#/months` sums up each month.
- `js/pairs.js` holds the meanings for cards that appear together, in our own words, each with its source.
- Spreads marked `more` in `js/deck.js` sit behind "More spreads" on the home page.
