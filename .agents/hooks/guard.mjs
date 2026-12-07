#!/usr/bin/env node
// Shared pre-tool guard for Claude Code, Codex, and Cursor.
// One script, thin per-harness adapters:
//   .claude/settings.json  (PreToolUse)
//   .codex/hooks.json      (PreToolUse)
//   .cursor/hooks.json     (beforeShellExecution + preToolUse)
//
// Blocks, inside this repo only:
//   1. File edits under dist/ (generated output; edit src/ instead)
//   2. File edits while the branch is main (create a feature branch first)
//   3. git commit / git push while on main, and any push that targets main
//
// Ted can always bypass by running a command himself (e.g. `! git push` in Claude Code).

import { execFileSync } from 'node:child_process';
import path from 'node:path';

const chunks = [];
for await (const chunk of process.stdin) chunks.push(chunk);

let input = {};
try {
  input = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
} catch {
  input = {}; // Unknown payload: fail open rather than wedge the agent.
}

const isCursor = 'cursor_version' in input;
const toolInput = input.tool_input || {};
const cwd = input.cwd || toolInput.working_directory || (input.workspace_roots || [])[0] || process.cwd();

function git(args, dir = cwd) {
  try {
    return execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

const repoRoot = git(['rev-parse', '--show-toplevel']);
if (!repoRoot) allow();
const branch = git(['branch', '--show-current']);
const onMain = branch === 'main' || branch === 'master';

function deny(reason) {
  if (isCursor) {
    process.stdout.write(JSON.stringify({ permission: 'deny', user_message: reason, agent_message: reason }));
    process.exit(0);
  }
  process.stderr.write(`${reason}\n`);
  process.exit(2); // Claude Code + Codex: exit 2 blocks and feeds stderr to the agent.
}

// --- Shell commands -------------------------------------------------------
const command = typeof input.command === 'string' ? input.command
  : typeof toolInput.command === 'string' ? toolInput.command
  : Array.isArray(toolInput.command) ? toolInput.command.join(' ')
  : '';

// --- File paths being written ----------------------------------------------
const filePaths = [];
for (const key of ['file_path', 'path', 'target_file', 'notebook_path']) {
  if (typeof toolInput[key] === 'string') filePaths.push(toolInput[key]);
}
// Codex apply_patch carries the patch text; pull out the touched files.
const patchText = typeof toolInput.input === 'string' ? toolInput.input : command;
for (const match of patchText.matchAll(/^\*\*\* (?:Add|Update|Delete) File: (.+)$/gm)) {
  filePaths.push(match[1].trim());
}
const isPatch = /^\*\*\* Begin Patch/m.test(patchText);

const inRepo = (p) => {
  const abs = path.resolve(cwd, p);
  return { abs, inside: abs === repoRoot || abs.startsWith(repoRoot + path.sep) };
};

for (const p of filePaths) {
  const { abs, inside } = inRepo(p);
  if (!inside) continue;
  const rel = path.relative(repoRoot, abs);
  if (rel === 'dist' || rel.startsWith(`dist${path.sep}`)) {
    deny(`Blocked: ${rel} is generated build output. Edit the source under src/ (or themes/) instead.`);
  }
  if (onMain) {
    deny(`Blocked: on ${branch}. Create a descriptive feature branch first (git checkout -b <name>), tell Ted its name, then retry. See AGENTS.md "Branch first".`);
  }
}

if (command && !isPatch) {
  // Only inspect real command segments that start with `git …`, so text inside
  // heredocs, echo strings, or commit messages can't trigger a false block.
  const segments = command.split(/\n|;|&&|\|\||\|/).map((s) => s.trim());
  const gitSegs = segments.filter((s) => /^git\s/.test(s));
  const createsBranch = gitSegs.some((s) => /^git\s+(checkout\s+-b|switch\s+(-c|--create))\b/.test(s));
  const pushesMain = gitSegs.some((s) => /^git\s+push\b/.test(s)
    && s.split(/\s+/).some((arg) => /^(\+?(\S*:)?(refs\/heads\/)?(main|master))$/.test(arg)));
  if (pushesMain) {
    deny('Blocked: never push to main. Push the feature branch and open a PR (pr-create skill).');
  }
  if (onMain && !createsBranch && gitSegs.some((s) => /^git\s+(commit|push)\b/.test(s))) {
    deny(`Blocked: on ${branch}. Create a feature branch before committing or pushing. See AGENTS.md "Branch first".`);
  }
}

allow();

function allow() {
  // Cursor treats empty/invalid output from a permission hook as a deny, so answer explicitly.
  if (isCursor) process.stdout.write(JSON.stringify({ permission: 'allow' }));
  process.exit(0);
}
