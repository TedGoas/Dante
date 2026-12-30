/**
 * Check: agent-portability
 * Keeps one shared set of agent rules and skills (AGENTS.md + .agents/) that
 * works in any AI tool. See AGENTS.md "Agent file layout".
 *
 * Catches:
 * - CLAUDE.md, if present, holding anything besides the AGENTS.md import
 * - .claude/skills replaced by a real folder or pointing elsewhere
 * - Skills missing name/description
 * - Common tool-specific rules, skills, or commands at the repo root
 *
 * Does NOT know every tool, and doesn't look in subfolders.
 */

const fs = require('fs');
const path = require('path');

const name = 'agent-portability';

const ROOT = path.join(__dirname, '../..');
const SKILLS_DIR = '.agents/skills';
const SKILLS_LINK = '.claude/skills';
const REQUIRED_KEYS = ['name', 'description'];
const TOOL_SPECIFIC = [
  '.claude/CLAUDE.md', '.claude/agents', '.claude/commands', '.claude/rules',
  '.codex/skills', '.codex/rules',
  '.cursorrules', '.cursor/commands', '.cursor/rules', '.cursor/skills',
  '.grok/rules', '.grok/skills',
  '.windsurfrules', '.windsurf/rules',
  '.github/copilot-instructions.md',
  'CURSOR.md', 'GEMINI.md', '.gemini/skills'
];

const lstat = (rel) => fs.lstatSync(path.join(ROOT, rel), { throwIfNoEntry: false });
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function checkSkill(file, errors) {
  const frontmatter = read(file).match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const keys = frontmatter
    ? [...frontmatter[1].matchAll(/^([\w-]+):/gm)].map((m) => m[1])
    : [];

  for (const key of REQUIRED_KEYS) {
    if (!keys.includes(key)) errors.push(`${file}: frontmatter is missing '${key}'`);
  }
}

function run() {
  const errors = [];

  if (lstat('CLAUDE.md') && read('CLAUDE.md').trim() !== '@AGENTS.md') {
    errors.push('CLAUDE.md must contain only @AGENTS.md; put rules in AGENTS.md');
  }

  const link = lstat(SKILLS_LINK);
  if (!link?.isSymbolicLink() || fs.readlinkSync(path.join(ROOT, SKILLS_LINK)) !== '../.agents/skills') {
    errors.push(`${SKILLS_LINK} must be a symlink to ../.agents/skills`);
  }

  for (const rel of TOOL_SPECIFIC) {
    if (lstat(rel)) errors.push(`${rel} is tool-specific; move its contents to AGENTS.md or ${SKILLS_DIR}/`);
  }

  for (const dir of fs.readdirSync(path.join(ROOT, SKILLS_DIR))) {
    const file = `${SKILLS_DIR}/${dir}/SKILL.md`;
    if (lstat(file)) checkSkill(file, errors);
  }

  return { ok: errors.length === 0, errors };
}

module.exports = { name, run };
