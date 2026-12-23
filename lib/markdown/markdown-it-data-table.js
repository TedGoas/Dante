/**
 * Wraps every Markdown table in `.data-table` so it gets the site table style
 * and can scroll sideways on narrow screens without widening the page.
 * The wrapper is a focusable, labeled region so keyboard users can scroll it.
 * Hand-written HTML tables use the same wrapper markup (see DESIGN.md).
 */

module.exports = function markdownItDataTable(md) {
  const render = (tokens, idx, options, env, self) => self.renderToken(tokens, idx, options);
  const originalOpen = md.renderer.rules.table_open || render;
  const originalClose = md.renderer.rules.table_close || render;

  md.renderer.rules.table_open = (tokens, idx, options, env, self) =>
    '<div class="data-table" role="region" tabindex="0" aria-label="Data table">' +
    originalOpen(tokens, idx, options, env, self);

  md.renderer.rules.table_close = (tokens, idx, options, env, self) =>
    originalClose(tokens, idx, options, env, self) + '</div>\n';
};
