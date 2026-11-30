/**
 * Check: prototype-sync
 * Validates that every slug in prototypeEmbed.js VALID_SLUGS has its expected
 * prototype directory on disk.
 *
 * Catches:
 * - Slug registered but directory missing (broken embed)
 * - Slug registered but CASE_BY_SLUG mapping missing
 *
 * Does NOT flag unregistered directories as errors — those may be thumbPrototype
 * bundles, HTML embeds, or other prototype types.
 */

const fs = require('fs');
const path = require('path');

const name = 'prototype-sync';

function parseShortcodeFile() {
  const shortcodePath = path.join(__dirname, '../shortcodes/prototypeEmbed.js');
  const content = fs.readFileSync(shortcodePath, 'utf8');

  const slugsMatch = content.match(/const VALID_SLUGS\s*=\s*new Set\(\[([\s\S]*?)\]\)/);
  if (!slugsMatch) {
    throw new Error('Could not parse VALID_SLUGS from prototypeEmbed.js');
  }

  const slugs = new Set();
  const slugRegex = /'([^']+)'/g;
  let m;
  while ((m = slugRegex.exec(slugsMatch[1])) !== null) {
    slugs.add(m[1]);
  }

  const caseMatch = content.match(/const CASE_BY_SLUG\s*=\s*\{([\s\S]*?)\};/);
  if (!caseMatch) {
    throw new Error('Could not parse CASE_BY_SLUG from prototypeEmbed.js');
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
  const { slugs, caseBySlug } = parseShortcodeFile();

  for (const slug of slugs) {
    const caseFolder = caseBySlug[slug];
    if (!caseFolder) {
      errors.push(`Slug '${slug}' in VALID_SLUGS but missing from CASE_BY_SLUG`);
      continue;
    }

    const expectedPath = `${caseFolder}/prototypes/${slug}`;
    if (!directoryExists(expectedPath)) {
      errors.push(`Slug '${slug}' registered but directory missing: src/work/img/${expectedPath}/`);
    }
  }

  return {
    ok: errors.length === 0,
    errors
  };
}

module.exports = { name, run };
