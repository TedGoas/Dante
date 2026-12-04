# Labs / xkcd Password Generator

Four random words, a few options, and a field you can edit. For [TedGoas/Dante#266](https://github.com/TedGoas/Dante/issues/266).

- `words.js`: 3,000 common words, so passwords are easy to type. Four random words give about 46 bits.
  - 1,920 from [Jeff Preshing's xkcd generator](https://preshing.com/20110811/xkcd-password-generator) (Modified BSD, see `LICENSE-preshing.txt`). Words under 3 letters, archaic words (thee, thou, thy), a typo and a few charged words removed.
  - 1,080 from the [EFF Long Wordlist](https://www.eff.org/deeplinks/2016/07/new-wordlists-random-passphrases) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)): 3–8 letter words, most common first by [Peter Norvig's web word counts](https://norvig.com/ngrams/), skipping brands, names and crude or charged words.
- `generator.js`: password model, no DOM. Randomness comes from `crypto.getRandomValues`.
- `app.js`: page wiring.
- `background.js`: decorative character grid. Brightens and scrambles near a mouse pointer; a still frame on touch devices and under reduced motion. Tuning constants are at the top.
- `fonts/`: [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk) 400 and 500, Latin subset, self-hosted. [SIL Open Font License](fonts/OFL.txt). The title uses [Geist Pixel Line](https://vercel.com/font) by Vercel (`fonts/GeistPixel-Line.woff2`, from the `geist` npm package 1.9.2, copied in, not installed), [SIL Open Font License](fonts/OFL-geist.txt).

## Rules

- Symbols and numbers fill the start, each gap, then the end. A symbol goes before a number in the same spot.
- Four different words every time; a word never repeats in one password.
- Options change only generated characters. Anything typed by hand survives, including capital letters, and spaces you add or delete. Generating another password discards hand edits.
- Symbol and number counts cover generated characters only, not typed ones.
- Strength is an estimate based on how the password was made. Generated words earn full credit (about 11.55 bits each). Hand-typed text splits into parts at symbols, numbers and capitals; each part earns 2 bits per unique letter (so "aaaaaaaa" earns 2), up to one generated word, and a repeated part counts once. Typed symbols and numbers earn 3.32 bits each like generated ones.
- Colors: dark only, with every color tinted toward the accent green (#3ecf8e). Tokens live in `:root` in `styles.css`; the background characters blend from a dim green-gray to the accent near the cursor (`INK_FAR` / `INK_NEAR` in `background.js`).
- About: the footer link "That’s a battery staple? What is this?" opens a native `<dialog>` explaining the tool. It shows [xkcd #936](https://xkcd.com/936/) by Randall Munroe (`img/xkcd-936-password-strength.jpg`, [CC BY-NC 2.5](https://creativecommons.org/licenses/by-nc/2.5/), credited in its caption). The word-list credits, and a note on how the lists were trimmed, live at the bottom of that window.
- Copy: an icon button at the end of the password row, ported from Sizzle Reel's `CopyButton.vue`. The tooltip reads "Copy to clipboard"; after a copy the icon turns into a check for 2 seconds (`COPY_RESET_MS` in `app.js`). If copying fails, the password is selected and a message explains.
- Labels: Weak under 46 bits (below four plain words), Good under 56, Strong under 70, Very strong at 70 or more. "(edited)" follows the label after any hand edit, until the next generated password.
- Screen readers: a hidden polite region announces the strength after Generate another, an option, or a stepper change (for example "Symbols 3. Strength: Strong."), and "Copied" after a copy. Typing isn't announced, and the password itself is never spoken.
- `background.js` draws the faint grid once to an offscreen canvas; each frame only repaints cells near the pointer and those still fading.

## Local URL

With `npm start`: [http://localhost:8080/labs/password-generator/](http://localhost:8080/labs/password-generator/)
