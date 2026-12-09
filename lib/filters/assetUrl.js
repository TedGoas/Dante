const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/**
 * Cache-busting URL for first-party CSS/JS: `/assets/css/styles.css` →
 * `/assets/css/styles.css?v=1a2b3c4d`. The hash is taken from the source file,
 * so it changes only when the file does. netlify.toml caches these paths as
 * `immutable`, so every <link>/<script> for them must go through this filter.
 *
 * Fonts are deliberately not versioned: site-fonts.css requests them by bare
 * URL, and a preload with a query string would not match that request.
 */
const ROOT = path.join(__dirname, '..', '..');
const SOURCES = [
  ['/assets/', 'src/assets/'],
  ['/themes/', 'themes/']
];

const cache = new Map();

// JS under /assets/js/ is usually emitted by src/misc/{name}.njk, which includes a
// source file (sometimes under a different name). Hash the template and its includes.
function sourceFiles(url) {
  const name = path.basename(url);
  const misc = path.join(ROOT, 'src/misc', `${name}.njk`);
  if (url.startsWith('/assets/js/') && fs.existsSync(misc)) {
    const template = fs.readFileSync(misc, 'utf8');
    const includes = [...template.matchAll(/{%-?\s*include\s+["']([^"']+)["']/g)].map((m) =>
      path.join(ROOT, 'src/_includes', m[1])
    );
    return [misc, ...includes];
  }
  for (const [prefix, dir] of SOURCES) {
    if (url.startsWith(prefix)) {
      return [path.join(ROOT, dir, url.slice(prefix.length))];
    }
  }
  return [];
}

function assetUrl(url) {
  if (cache.has(url)) {
    return cache.get(url);
  }
  const files = sourceFiles(url);
  if (!files.length || !files.every((file) => fs.existsSync(file))) {
    throw new Error(`assetUrl: no source file for ${url}`);
  }
  const sha = crypto.createHash('sha256');
  files.forEach((file) => sha.update(fs.readFileSync(file)));
  const hash = sha.digest('hex').slice(0, 8);
  const versioned = `${url}?v=${hash}`;
  cache.set(url, versioned);
  return versioned;
}

// Cleared before each build so `npm start` picks up edits.
assetUrl.clearCache = () => cache.clear();

module.exports = assetUrl;
