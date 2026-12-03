#!/usr/bin/env node
// Builds the static legal pages from source/<lang>/<doc>.md.
// No dependencies: run with `node build.js`.
//
// Output:
//   <lang>/privacidad.html, <lang>/terminos.html  (16 pages)
//   index.html                                    (language chooser)
//
// Supported Markdown: "# " and "## " headings, paragraphs, "- " bullets,
// **bold**, and single line breaks inside a paragraph.

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const SITE = 'https://nikole-lacunza.github.io/micompanero-legal';
const SOURCE_LANG = 'es';
const DOCS = ['privacidad', 'terminos'];

// Order matters: it is the order shown in the switcher and the chooser.
const LANGS = [
  { code: 'es', name: 'Español' },
  { code: 'en', name: 'English' },
  { code: 'pt', name: 'Português' },
  { code: 'it', name: 'Italiano' },
  { code: 'de', name: 'Deutsch' },
  { code: 'fr', name: 'Français' },
  { code: 'ru', name: 'Русский' },
  { code: 'ja', name: '日本語' },
];

// UI strings in each language. Document names are used in the chooser.
const UI = {
  es: { other: 'Otros idiomas', home: 'Elegir idioma', privacidad: 'Política de privacidad', terminos: 'Términos y condiciones', draft: 'Borrador: no válido hasta su revisión legal.' },
  en: { other: 'Other languages', home: 'Choose language', privacidad: 'Privacy Policy', terminos: 'Terms and Conditions', draft: 'Draft: not valid until legal review.' },
  pt: { other: 'Outros idiomas', home: 'Escolher idioma', privacidad: 'Política de Privacidade', terminos: 'Termos e Condições', draft: 'Rascunho: não válido até a revisão jurídica.' },
  it: { other: 'Altre lingue', home: 'Scegli la lingua', privacidad: 'Informativa sulla privacy', terminos: 'Termini e condizioni', draft: 'Bozza: non valida fino alla revisione legale.' },
  de: { other: 'Andere Sprachen', home: 'Sprache wählen', privacidad: 'Datenschutzerklärung', terminos: 'Allgemeine Geschäftsbedingungen', draft: 'Entwurf: nicht gültig vor der rechtlichen Prüfung.' },
  fr: { other: 'Autres langues', home: 'Choisir la langue', privacidad: 'Politique de confidentialité', terminos: 'Conditions générales', draft: 'Projet : non valide avant la relecture juridique.' },
  ru: { other: 'Другие языки', home: 'Выбрать язык', privacidad: 'Политика конфиденциальности', terminos: 'Условия использования', draft: 'Черновик: не имеет силы до юридической проверки.' },
  ja: { other: '他の言語', home: '言語を選択', privacidad: 'プライバシーポリシー', terminos: '利用規約', draft: '草案：法務レビューまで有効ではありません。' },
};

const CSS = `
:root { color-scheme: light; }
body { margin: 0; background: #FEFEFE; color: #1F2937; font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Hiragino Sans", "Noto Sans JP", "Yu Gothic", sans-serif; font-size: 16px; line-height: 1.6; overflow-wrap: break-word; }
main, footer { box-sizing: border-box; max-width: 720px; margin: 0 auto; padding: 16px; }
h1 { font-size: 1.5rem; line-height: 1.3; margin: 0.8em 0 0.6em; }
h2 { font-size: 1.1rem; margin: 1.6em 0 0.4em; }
p, li { margin: 0.5em 0; }
ul { padding-left: 1.3em; }
a { color: #1F4E79; }
.draft { border-left: 4px solid #B45309; padding: 0.4em 0.8em; background: #FFF7ED; }
footer { border-top: 1px solid #E5E7EB; font-size: 0.95rem; }
footer ul.langs { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 6px 16px; }
.cards { list-style: none; padding: 0; }
.cards li { border: 1px solid #E5E7EB; border-radius: 8px; padding: 12px 16px; margin: 12px 0; }
.cards h2 { margin: 0 0 4px; font-size: 1.05rem; }
.cards a { display: inline-block; margin: 4px 16px 4px 0; }
`;

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Supports **bold** and [text](target) links; the target is a relative page such as privacidad.html.
function inline(text) {
  return escapeHtml(text)
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

// Converts the supported Markdown subset to { title, bodyHtml, h2Count }.
function markdownToHtml(source) {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  let title = '';
  let paragraph = [];
  let inList = false;

  const closeParagraph = () => {
    if (paragraph.length) {
      out.push(`<p>${paragraph.map(inline).join('<br>\n')}</p>`);
      paragraph = [];
    }
  };
  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  for (const raw of lines) {
    const line = raw.trimEnd();
    if (line.trim() === '') {
      closeParagraph();
      closeList();
      continue;
    }
    if (line.startsWith('## ')) {
      closeParagraph();
      closeList();
      out.push(`<h2>${inline(line.slice(3).trim())}</h2>`);
    } else if (line.startsWith('# ')) {
      closeParagraph();
      closeList();
      title = line.slice(2).trim();
      out.push(`<h1>${inline(title)}</h1>`);
    } else if (line.startsWith('- ')) {
      closeParagraph();
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${inline(line.slice(2).trim())}</li>`);
    } else {
      closeList();
      paragraph.push(line.trim());
    }
  }
  closeParagraph();
  closeList();

  const bodyHtml = out.join('\n');
  const h2Count = (bodyHtml.match(/<h2>/g) || []).length;
  return { title, bodyHtml, h2Count };
}

function hreflangLinks(doc) {
  const alts = LANGS.map(
    (l) => `<link rel="alternate" hreflang="${l.code}" href="${SITE}/${l.code}/${doc}.html">`,
  );
  alts.push(`<link rel="alternate" hreflang="x-default" href="${SITE}/${SOURCE_LANG}/${doc}.html">`);
  return alts.join('\n');
}

function languageFooter(lang, doc) {
  const ui = UI[lang];
  const items = LANGS.filter((l) => l.code !== lang).map(
    (l) => `      <li><a href="../${l.code}/${doc}.html" lang="${l.code}" hreflang="${l.code}">${escapeHtml(l.name)}</a></li>`,
  );
  return `<footer>
  <nav aria-label="${escapeHtml(ui.other)}">
    <p>${escapeHtml(ui.other)}</p>
    <ul class="langs">
${items.join('\n')}
    </ul>
    <p><a href="../index.html">${escapeHtml(ui.home)}</a></p>
  </nav>
</footer>`;
}

function renderDocPage(lang, doc, parsed) {
  const title = parsed.title || doc;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)}</title>
<link rel="canonical" href="${SITE}/${lang}/${doc}.html">
${hreflangLinks(doc)}
<style>${CSS}</style>
</head>
<body>
<main>
${parsed.bodyHtml}
</main>
${languageFooter(lang, doc)}
</body>
</html>
`;
}

function renderIndex() {
  const cards = LANGS.map((l) => {
    const ui = UI[l.code];
    return `  <li lang="${l.code}">
    <h2>${escapeHtml(l.name)}</h2>
    <p class="draft">${escapeHtml(ui.draft)}</p>
    <a href="${l.code}/privacidad.html" hreflang="${l.code}">${escapeHtml(ui.privacidad)}</a>
    <a href="${l.code}/terminos.html" hreflang="${l.code}">${escapeHtml(ui.terminos)}</a>
  </li>`;
  }).join('\n');
  const alts = LANGS.map(
    (l) => `<link rel="alternate" hreflang="${l.code}" href="${SITE}/${l.code}/privacidad.html">`,
  ).join('\n');
  return `<!doctype html>
<html lang="${SOURCE_LANG}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>MiCompañero · Legal</title>
<meta name="robots" content="index, follow">
${alts}
<style>${CSS}</style>
</head>
<body>
<main>
<h1>MiCompañero · Legal</h1>
<ul class="cards">
${cards}
</ul>
</main>
</body>
</html>
`;
}

// Placeholders are bracketed text that is not a link label.
function brackets(text) {
  return (text.match(/\[[^\]\n]*\](?!\()/g) || []).slice().sort();
}

function main() {
  const problems = [];
  const report = [];
  const sourceBrackets = {};

  for (const doc of DOCS) {
    const file = path.join(ROOT, 'source', SOURCE_LANG, `${doc}.md`);
    sourceBrackets[doc] = brackets(fs.readFileSync(file, 'utf8'));
  }
  const expectedH2 = {};

  for (const { code: lang } of LANGS) {
    for (const doc of DOCS) {
      const srcFile = path.join(ROOT, 'source', lang, `${doc}.md`);
      if (!fs.existsSync(srcFile)) {
        problems.push(`missing source: source/${lang}/${doc}.md`);
        continue;
      }
      const source = fs.readFileSync(srcFile, 'utf8');
      const parsed = markdownToHtml(source);
      const html = renderDocPage(lang, doc, parsed);

      const outDir = path.join(ROOT, lang);
      fs.mkdirSync(outDir, { recursive: true });
      const outFile = path.join(outDir, `${doc}.html`);
      fs.writeFileSync(outFile, html, 'utf8');

      if (lang === SOURCE_LANG) expectedH2[doc] = parsed.h2Count;

      const bracketsHere = brackets(source);
      // Placeholder text is translated per language, so only the count must match the Spanish source.
      if (bracketsHere.length !== sourceBrackets[doc].length) {
        problems.push(`bracket placeholder count differs from source in ${lang}/${doc}.md (${bracketsHere.length} vs ${sourceBrackets[doc].length})`);
      }
      report.push({ lang, doc, h2: parsed.h2Count, bytes: Buffer.byteLength(html, 'utf8') });
    }
  }

  fs.writeFileSync(path.join(ROOT, 'index.html'), renderIndex(), 'utf8');

  for (const row of report) {
    const expected = expectedH2[row.doc];
    if (row.h2 !== expected) {
      problems.push(`section count mismatch: ${row.lang}/${row.doc}.html has ${row.h2} <h2>, Spanish has ${expected}`);
    }
  }

  for (const row of report) {
    console.log(`${row.lang}/${row.doc}.html  h2=${row.h2}  ${row.bytes} bytes`);
  }
  console.log('index.html written');
  console.log(`pages built: ${report.length}`);
  if (problems.length) {
    console.log('\nWARNINGS:');
    for (const p of problems) console.log(`- ${p}`);
    process.exitCode = 1;
  } else {
    console.log('section counts match the Spanish source; bracket placeholders intact.');
  }
}

main();
