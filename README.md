# MiCompañero legal pages

Public, multilingual Privacy Policy and Terms and Conditions for the MiCompañero app, served with GitHub Pages at https://nikole-lacunza.github.io/micompanero-legal/.

Languages: Español (es, source), English (en), Português (pt), Italiano (it), Deutsch (de), Français (fr), Русский (ru), 日本語 (ja).

## Layout

- `source/<lang>/privacidad.md` and `source/<lang>/terminos.md`: Markdown source for each page (16 files). The Spanish files are the authoritative content.
- `build.js`: dependency-free Node script that generates `<lang>/privacidad.html`, `<lang>/terminos.html` and `index.html`.
- `.nojekyll`: empty file so GitHub Pages serves the folders as-is.

## Rebuild

```sh
node build.js
```

No `npm install` is needed. Edit the Markdown in `source/`, then rebuild and commit both the sources and the generated HTML.

## Review status

The drafts are not valid until reviewed by a lawyer. The translations need review by a native speaker and a lawyer in each language before publication. Bracketed placeholders such as `[FECHA]` are unfilled company data and must be completed in every language.
