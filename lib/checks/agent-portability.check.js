/**
 * Check: agent-portability
 * Keeps one shared set of agent rules and skills (AGENTS.md + .agents/) that
 * works in any AI tool. See AGENTS.md "Agent file layout".
 *
 * Catches:
 * - CLAUDE.md holding anything besides the AGENTS.md import
 * - .claude/skills replaced by a real folder or pointing elsewhere
 * - Skills missing name/description, or using one tool's extra frontmatter
 * - Skills or rules folders created for a single tool
 */

const fs = require('fs');
const path = require('path');

const name = 'agent-portability';

const ROOT = path.join(__dirname, '../..');
const SKILLS_DIR = '.agents/skills';
const SKILLS_LINK = '.claude/skills';
const TOOL_DIRS = ['.claude', '.codex', '.cursor', '.grok'];
const REQUIRED_KEYS = ['name', 'description'];

const lstat = (rel) => fs.lstatSync(path.join(ROOT, rel), { throwIfNoEntry: false });
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function checkSkill(dir, errors) {
  const file = `${SKILLS_DIR}/${dir}/SKILL.md`;
  if (!lstat(file)) {
    errors.push(`${file} is missing`);
    return;
  }

  const frontmatter = read(file).match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const keys = frontmatter
    ? [...frontmatter[1].matchAll(/^([\w-]+):/gm)].map((m) => m[1])
    : [];

  for (const key of REQUIRED_KEYS) {
    if (!keys.includes(key)) errors.push(`${file}: frontmatter is missing '${key}'`);
  }
  for (const key of keys) {
    if (!REQUIRED_KEYS.includes(key)) errors.push(`${file}: '${key}' frontmatter isn't portable; use only name + description`);
  }
}

function run() {
  const errors = [];

  if (!lstat('CLAUDE.md') || read('CLAUDE.md').trim() !== '@AGENTS.md') {
    errors.push('CLAUDE.md must contain only @AGENTS.md; put rules in AGENTS.md');
  }

  const link = lstat(SKILLS_LINK);
  if (!link?.isSymbolicLink() || fs.readlinkSync(path.join(ROOT, SKILLS_LINK)) !== '../.agents/skills') {
    errors.push(`${SKILLS_LINK} must be a symlink to ../.agents/skills`);
  }

  for (const toolDir of TOOL_DIRS) {
    for (const kind of ['skills', 'rules']) {
      const rel = `${toolDir}/${kind}`;
      if (rel !== SKILLS_LINK && lstat(rel)?.isDirectory()) {
        errors.push(`${rel}/ is tool-specific; move its contents to AGENTS.md or ${SKILLS_DIR}/`);
      }
    }
  }

  for (const entry of fs.readdirSync(path.join(ROOT, SKILLS_DIR), { withFileTypes: true })) {
    if (entry.isDirectory()) checkSkill(entry.name, errors);
  }

  return { ok: errors.length === 0, errors };
}

module.exports = { name, run };
