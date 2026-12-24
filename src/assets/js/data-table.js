/**
 * Data tables: only a table that actually scrolls sideways becomes a
 * keyboard-focusable, labeled region, so keyboard users can scroll it.
 * Tables that fit stay plain tables, so screen readers don't hear a stack of
 * identical landmarks and tabbing doesn't stop on them.
 *
 * Label, in order: a wrapping <figure>'s <figcaption>, the wrapper's
 * data-table-label attribute, then a generic fallback.
 */
(function () {
  var tables = document.querySelectorAll('.data-table');
  if (!tables.length) return;

  var captionCount = 0;

  function update(wrapper) {
    var scrolls = wrapper.scrollWidth > wrapper.clientWidth + 1;

    if (!scrolls) {
      wrapper.removeAttribute('tabindex');
      wrapper.removeAttribute('role');
      wrapper.removeAttribute('aria-label');
      wrapper.removeAttribute('aria-labelledby');
      return;
    }

    if (wrapper.getAttribute('role') === 'region') return;

    wrapper.setAttribute('tabindex', '0');
    wrapper.setAttribute('role', 'region');

    var figure = wrapper.parentElement && wrapper.parentElement.closest('figure');
    var caption = figure && figure.querySelector(':scope > figcaption');
    if (caption) {
      if (!caption.id) caption.id = 'data-table-caption-' + ++captionCount;
      wrapper.setAttribute('aria-labelledby', caption.id);
    } else {
      wrapper.setAttribute('aria-label', wrapper.dataset.tableLabel || 'Table, scrolls sideways');
    }
  }

  function updateAll() {
    for (var i = 0; i < tables.length; i++) update(tables[i]);
  }

  updateAll();

  if ('ResizeObserver' in window) {
    var observer = new ResizeObserver(updateAll);
    // Watch the wrapper (viewport changes) and the table (content gets wider).
    for (var j = 0; j < tables.length; j++) {
      observer.observe(tables[j]);
      if (tables[j].firstElementChild) observer.observe(tables[j].firstElementChild);
    }
  } else {
    window.addEventListener('resize', updateAll);
  }
})();
