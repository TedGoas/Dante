#!/usr/bin/env node
/**
 * Automated checks runner.
 * Discovers *.check.js files in this directory, runs each, reports summary.
 * Exit code: 0 if all pass, 1 if any fail.
 *
 * Usage: node lib/checks/run-all.js
 */

const fs = require('fs');
const path = require('path');

const RESET = '\x1b[0m';
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const DIM = '\x1b[2m';

function discoverChecks() {
  const checksDir = __dirname;
  const files = fs.readdirSync(checksDir);
  return files
    .filter(f => f.endsWith('.check.js'))
    .map(f => path.join(checksDir, f));
}

function runChecks() {
  const checkFiles = discoverChecks();

  if (checkFiles.length === 0) {
    console.log(`${DIM}No checks found (*.check.js)${RESET}`);
    return true;
  }

  console.log(`\nRunning ${checkFiles.length} check(s)...\n`);

  let allPassed = true;
  const results = [];

  for (const file of checkFiles) {
    const check = require(file);
    const name = check.name || path.basename(file, '.check.js');

    try {
      const result = check.run();
      results.push({ name, ...result });

      if (result.ok) {
        console.log(`${GREEN}✓${RESET} ${name}`);
      } else {
        console.log(`${RED}✗${RESET} ${name}`);
        for (const err of result.errors || []) {
          console.log(`  ${RED}→${RESET} ${err}`);
        }
        allPassed = false;
      }
    } catch (err) {
      console.log(`${RED}✗${RESET} ${name}`);
      console.log(`  ${RED}→${RESET} Error: ${err.message}`);
      results.push({ name, ok: false, errors: [err.message] });
      allPassed = false;
    }
  }

  console.log('');

  if (allPassed) {
    console.log(`${GREEN}All checks passed.${RESET}\n`);
  } else {
    const failed = results.filter(r => !r.ok).length;
    console.log(`${RED}${failed} check(s) failed.${RESET}\n`);
  }

  return allPassed;
}

const success = runChecks();
process.exit(success ? 0 : 1);
