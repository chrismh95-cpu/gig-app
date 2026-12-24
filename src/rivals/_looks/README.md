# Looks

A look is the whole app in another skin: like light and dark, but with personality. Picked in Options or on the startup's last screen (since v0.60;
also on the Dev page in previews), kept on this phone only. **Everything stays in the same place and works the same way.** A look changes color, type, shape, texture,
icons, small motion and how the app talks. Nothing else.

## What a look is made of

- `<code>.css`: every rule starts with `html[data-look=<code>]`. Imported from `looks.css` (which loads after every other style, so
  a look wins without `!important` in most places).
- `<code>.js`: one `look("<code>", { label, note, top, sw, dark, voice, icons, boot })` call. What each field means is written above
  `LOOKS` in `src/app/variants.js`.
- Fonts: from `fonts/` only (open-license files, see `fonts/README.md`), named in an `@font-face` in the look's own stylesheet. The
  build puts them inside the one file. Three files a look at most. Nothing is ever loaded from another address.

## Christopher's taste (the brief)

Dark, glossy and colorful beats soft and pale. He loves the rounded page lying on the dark top, and the small metal picks on gig
pay. No hard horizontal lines. He dislikes the generic modern, pastel, weird-colors style. Neon was fun as pops, not as the main
look. A look should feel like its own world, not a recolor: someone glancing at the phone from across the room should know which
one is on.

## What a look may not do (each of these is a test or a house rule)

1. **Move or resize nothing people touch.** No change to where a button, row, tab or card is, or to how big its tap area is
   (a pixel or two from a border is fine; a different font must not push a row onto two lines or off the screen: check the iPhone
   SE and the wide-font run). No new elements that take space. Decoration goes in backgrounds, borders, shadows and
   pseudo-elements that take no room and let taps through (`pointer-events:none`).
2. **Leave gestures alone.** Don't touch `touch-action`, `overflow`, `position` of anything fixed or sticky, `transform` or
   `transition` on anything the swipe engine or a pop-up moves (`.hclip`, `.hsw-*`, `#hsw`, `.sclip`, `.sin`, `.sheet`, `.ov`,
   `#wiz`, `.sg-hl`), `inert`, or z-order. Small motion is welcome on things that don't move under a finger (a button's press, a
   glow, a pop-up's shadow), with `@media (prefers-reduced-motion: reduce)` switching it off.
3. **The top of the page.** `html` and `body` keep one flat background color, the same as the look's `top` (the iPhone blends the
   strip behind the clock from it), in light and in dark. The dark top (`.nh`) and the rounded sheet lying on it stay: restyle
   them, don't remove them. Set `--night` and `--night2` and most of it follows. **Home's big card paints its own dark**
   (`.nh.ra-stage` in `src/rivals/a/a.css` and `src/rivals/f/f.css`, tinted by the gig's month color `--mc`): restyle it too, so its
   top edge is the look's `top` color. Check the very top of every page against the phone's bar in the pictures.
4. **Colors that mean something keep their meaning** in every look: gray = an inquiry, green = booked, blue = invoiced, yellow =
   waiting on something, red = a problem, black with a check = paid, the metals (bronze, silver, gold, diamond) = tiers. Shades can
   shift to suit the look; the hue family can't. A tab's color (`--t-home` and so on) is never a status. A look's own accent color
   must not be mistaken for any of those.
5. **Words you can read.** Text against the flat color behind it: 3 to 1 at the very least, 4.5 to 1 for anything small. Use the
   roles from `src/styles/dark.css` for anything on a card (`--surf`, `--fill`, `--track`, `--soft`, `--edge`, `--ink2`, `--faint`,
   and `--bg --ink --mute --line --field`): set the roles for the look (and again under `html[data-look=<code>].dark`) and most of
   the app follows. Don't hard-code a color where a role exists.
6. **Light and dark both work**, unless the look is `dark: "always"` (then it has one side, and the app is dark with it).
7. **Paper stays white**: invoices, the set list, anything printed (`.paper`, `.setl`, `#print`). A look never touches them.
8. **No hard horizontal lines** across the page. Never a box that scrolls on its own. Nothing wider than the screen.
9. **How it talks (`voice`)** is whole lines only: `{ "the exact line the app says": "the same thing, its way" }`. The line must
   mean exactly the same and be about as long. Second person. Proper Case stays for names. The settled words never change: band,
   take-home, gig pay, Invoicing, Go to, Needs you, and anything Picky
   names (Coming up, Been a while, a button he quotes). Never rude to the person, never a joke about money they're owed that could
   read as wrong information, nothing a client would see (messages and invoices are not the app talking). Find lines by reading
   the pages (`innerText`), not by guessing: a key that isn't on a page does nothing. 30 to 60 good lines beat 200.
10. **Icons** (optional): `icons: { name: "<svg …>" }` swaps entries of `ICON` (`src/ui/icons.js`). Same size, same meaning.

## How to check a look

```bash
npm run build
node tools/looks/shots.mjs --look <code> --out /tmp/<somewhere>            # pictures of ~30 pages as the bandleader; look at them
node tools/looks/shots.mjs --look <code> --out /tmp/<somewhere>-dark --dark
node tools/looks/shots.mjs --look <code> --who B --out /tmp/<somewhere>-b  # the drummer's short version; C = 40 imported gigs; A = brand new
LOOK=<code> npx vitest run --config vitest.touch.config.ts tests/touch/looks.test.ts
LOOK=<code> WIDE=1 npx vitest run --config vitest.touch.config.ts tests/touch/looks.test.ts
npm run names && npm run check && npm test
```

Looking at the pictures is the real check. The test only catches what a machine can: sideways overflow, words too close to their
background, the colors that mean something, paper, the top's color, and anything fetched from outside.
