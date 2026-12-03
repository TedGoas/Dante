# Labs / Password Generator

Four random words, a few options, and a field you can edit. For [TedGoas/Dante#266](https://github.com/TedGoas/Dante/issues/266).

- `words.js`: 3,000 common words, so passwords are easy to type. Four random words give about 46 bits.
  - 1,920 from [Jeff Preshing's xkcd generator](https://preshing.com/20110811/xkcd-password-generator) (Modified BSD, see `LICENSE-preshing.txt`). Words under 3 letters, archaic words (thee, thou, thy), a typo and a few charged words removed.
  - 1,080 from the [EFF Long Wordlist](https://www.eff.org/deeplinks/2016/07/new-wordlists-random-passphrases) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)): 3–8 letter words, most common first by [Peter Norvig's web word counts](https://norvig.com/ngrams/), skipping brands, names and crude or charged words.
- `generator.js`: password model, no DOM. Randomness comes from `crypto.getRandomValues`.
- `app.js`: page wiring.
- `background.js`: decorative character grid. Brightens and scrambles near a mouse pointer; a still frame on touch devices and under reduced motion. Tuning constants are at the top.
- `fonts/`: [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk) 400 and 500, Latin subset, self-hosted. [SIL Open Font License](fonts/OFL.txt).

## Rules

- Symbols and numbers fill the start, each gap, then the end. A symbol goes before a number in the same spot.
- Options change only their own characters, so manual edits survive. Generating another password discards them.
- Symbol and number counts cover generated characters only, not typed ones.
- Strength is an estimate based on how the password was made. Hand-typed text earns little credit.

## Local URL

With `npm start`: [http://localhost:8080/labs/password-generator/](http://localhost:8080/labs/password-generator/)
