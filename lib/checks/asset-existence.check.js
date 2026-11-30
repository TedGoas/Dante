/**
 * Check: asset-existence
 * Validates that asset paths referenced in shortcode calls exist on disk.
 *
 * Catches:
 * - Typos in poster/video/background paths
 * - Deleted assets still referenced
 * - Copy-paste errors from other case studies
 */

const fs = require('fs');
const path = require('path');

const name = 'asset-existence';

const SRC_DIR = path.join(__dirname, '../../src');

function findMarkdownFiles(dir) {
  const files = [];

  function walk(currentDir) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        if (!entry.name.startsWith('.') && entry.name !== 'node_modules') {
          walk(fullPath);
        }
      } else if (entry.name.endsWith('.md')) {
        files.push(fullPath);
      }
    }
  }

  walk(dir);
  return files;
}

function extractShortcodePaths(content, filePath) {
  const paths = [];

  const clickToPlayRegex = /\{%\s*clickToPlayVideo\s+"([^"]+)"\s*,\s*"([^"]+)"[^%]*%\}/g;
  let match;
  while ((match = clickToPlayRegex.exec(content)) !== null) {
    paths.push({ path: match[1], type: 'poster', source: filePath });
    paths.push({ path: match[2], type: 'video', source: filePath });
  }

  const prototypeRegex = /\{%\s*prototypeEmbed\s+"([^"]+)"\s*,\s*"[^"]+"\s*,\s*\d+\s*,\s*\d+(?:\s*,\s*"([^"]+)")?\s*%\}/g;
  while ((match = prototypeRegex.exec(content)) !== null) {
    if (match[2]) {
      paths.push({ path: match[2], type: 'background', source: filePath });
    }
  }

  const thumbRegex = /\{%\s*thumbPrototype\s+"([^"]+)"/g;
  while ((match = thumbRegex.exec(content)) !== null) {
    // thumbPrototype uses slugs, not paths - handled by prototype-sync
  }

  const imgRegex = /src\s*=\s*"(\/assets\/img\/[^"]+)"/g;
  while ((match = imgRegex.exec(content)) !== null) {
    paths.push({ path: match[1], type: 'img-src', source: filePath });
  }

  return paths;
}

function resolvePath(assetPath) {
  if (assetPath.startsWith('/assets/img/')) {
    const relativePath = assetPath.replace('/assets/img/', '');
    const inPostsImg = path.join(SRC_DIR, 'posts/img', relativePath);
    if (fs.existsSync(inPostsImg)) return inPostsImg;

    const inWorkImg = path.join(SRC_DIR, 'work/img', relativePath);
    if (fs.existsSync(inWorkImg)) return inWorkImg;

    const inAssetsImg = path.join(SRC_DIR, 'assets/img', relativePath);
    if (fs.existsSync(inAssetsImg)) return inAssetsImg;

    return null;
  }

  if (assetPath.startsWith('/')) {
    const resolved = path.join(SRC_DIR, assetPath.slice(1));
    return fs.existsSync(resolved) ? resolved : null;
  }

  return null;
}

function run() {
  const errors = [];
  const workDir = path.join(SRC_DIR, 'work');

  if (!fs.existsSync(workDir)) {
    return { ok: true, errors: [] };
  }

  const mdFiles = findMarkdownFiles(workDir);
  const allPaths = [];

  for (const file of mdFiles) {
    const content = fs.readFileSync(file, 'utf8');
    const paths = extractShortcodePaths(content, file);
    allPaths.push(...paths);
  }

  for (const { path: assetPath, type, source } of allPaths) {
    const resolved = resolvePath(assetPath);
    if (!resolved) {
      const relSource = path.relative(path.join(__dirname, '../..'), source);
      errors.push(`${type} path '${assetPath}' not found (in ${relSource})`);
    }
  }

  return {
    ok: errors.length === 0,
    errors
  };
}

module.exports = { name, run };
