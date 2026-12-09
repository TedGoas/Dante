/**
 * Check: prototype-sync
 * Validates that every slug registered in prototypeEmbed.js and thumbPrototype.js
 * has a CASE_BY_SLUG mapping and its expected prototype directory on disk.
 *
 * Catches:
 * - Slug registered but directory missing (broken embed or thumb)
 * - Slug registered but CASE_BY_SLUG mapping missing
 *
 * Does NOT flag unregistered directories. HTML embeds and other bundles can
 * live under prototypes/ without a shortcode slug.
 */

const fs = require('fs');
const path = require('path');

const name = 'prototype-sync';

const SHORTCODE_FILES = ['prototypeEmbed.js', 'thumbPrototype.js'];

function parseShortcodeFile(filename) {
  const shortcodePath = path.join(__dirname, '../shortcodes', filename);
  const content = fs.readFileSync(shortcodePath, 'utf8');

  const slugsMatch = content.match(/const VALID_SLUGS\s*=\s*new Set\(\[([\s\S]*?)\]\)/);
  if (!slugsMatch) {
    throw new Error(`Could not parse VALID_SLUGS from ${filename}`);
  }

  const slugs = new Set();
  const slugRegex = /'([^']+)'/g;
  let m;
  while ((m = slugRegex.exec(slugsMatch[1])) !== null) {
    slugs.add(m[1]);
  }

  const caseMatch = content.match(/const CASE_BY_SLUG\s*=\s*\{([\s\S]*?)\};/);
  if (!caseMatch) {
    throw new Error(`Could not parse CASE_BY_SLUG from ${filename}`);
  }

  const caseBySlug = {};
  const entryRegex = /['"]?([a-z0-9-]+)['"]?\s*:\s*'([^']+)'/g;
  while ((m = entryRegex.exec(caseMatch[1])) !== null) {
    caseBySlug[m[1]] = m[2];
  }

  return { slugs, caseBySlug };
}

function directoryExists(casePath) {
  const fullPath = path.join(__dirname, '../../src/work/img', casePath);
  return fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory();
}

function run() {
  const errors = [];

  for (const filename of SHORTCODE_FILES) {
    const label = filename.replace(/\.js$/, '');
    const { slugs, caseBySlug } = parseShortcodeFile(filename);

    for (const slug of slugs) {
      const caseFolder = caseBySlug[slug];
      if (!caseFolder) {
        errors.push(`${label}: slug '${slug}' in VALID_SLUGS but missing from CASE_BY_SLUG`);
        continue;
      }

      const expectedPath = `${caseFolder}/prototypes/${slug}`;
      if (!directoryExists(expectedPath)) {
        errors.push(`${label}: slug '${slug}' registered but directory missing: src/work/img/${expectedPath}/`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors
  };
}

module.exports = { name, run };
