# Newsletter workflow reference

Shared reference for the `newsletter-start`, `newsletter-build`, and `newsletter-review` skills. Rules summary: [AGENTS.md](../../../AGENTS.md) (*Newsletter*).

## Outputs

One source file per issue renders twice from the same [Cerberus Fluid](https://github.com/emailmonday/Cerberus) shell:

1. **Web page** at `/newsletter/{issue}/`: a standalone document with **no site header, nav, or footer**, plus a slim dark banner (← tedgoas.com · Subscribe). Listed newest-first in Past issues on `/newsletter/`. Not in RSS.
2. **Email file** `newsletter-email/{issue}.html` (gitignored, never in `dist/`): adds the preheader, View in browser, and the Email Octopus merge-tag footer, and makes every URL absolute on `site.url`. Pasted by hand into Email Octopus "Code your own".

## Issue file

`src/newsletter/{issue}/index.njk`. Use `.njk` because `.html` would render as Liquid. Front matter:
- `issue`: the issue number, which also sets the permalink. Never set `permalink` yourself.
- `title`: the h1, page title and email subject.
- `description`: the meta description and the email preview text.
- `date`: shown in the header as "February 2026 · No. 47".
- `draft`: `true` renders in dev only. It's left out of the listing, the sitemap and the production build, including the issue's images.

The body is **raw HTML: a stack of full-width bands, one per section**. This is Cerberus's full-bleed pattern, and the shell's header and footer use it too. Each band is a 100%-wide table carrying the background color, with the 700px column and its Outlook ghost table inside:

```html
<table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%" style="background-color: #f3f3f3;">
  <tr>
    <td>
      <div style="max-width: 700px; margin: 0 auto;" class="email-container">
        <!--[if mso]><table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0" width="700"><tr><td><![endif]-->
        <table role="presentation" cellspacing="0" cellpadding="0" border="0" width="100%">
          <tr><td class="pad" style="padding: 48px 24px 0; …">…</td></tr>
        </table>
        <!--[if mso]></td></tr></table><![endif]-->
      </div>
    </td>
  </tr>
</table>
```

Inline styles on everything. The `<td class="pad">` padding inside each band sets the spacing between sections. Section order:

| Section | Pattern |
|---|---|
| Intro | light band; `<td class="pad" style="padding: 24px 24px 0; …sans 17px/1.6 #3a3a3a">` with `<p style="margin: 0 0 16px;">` |
| Hyperlinks | light band; `padding: 48px 24px` (the bottom padding is the canvas gap above the dark band); `<h2 class="serif">` Georgia 22px bold #141414; paragraphs with inline links |
| Nice site | **dark band** (`background-color: #141414` on the outer table, full bleed); h2 `#f5f5f5` with 48px top padding; `<img width="652" style="width:100%; max-width:652px; height:auto; display:block">`; caption 16px `rgba(245,245,245,.75)` with 48px bottom padding, links `#f5f5f5` |
| Quote (optional) | Georgia italic 28px #141414 + 14px #6b6b6b attribution |
| Sign-off | sans 17px |

Copy the most recent issue as the starting point.

**Tokens:**
- Canvas `#f3f3f3`; text `#141414`; body text `#3a3a3a`; muted text `#6b6b6b`; hairline `#d9d9d9`.
- Links `#c41230`, underlined.
- Dark band `#141414` with text `#f5f5f5`.

**Fonts:**
- **Georgia** stands in for Redaction (headings, quotes). Always add `class="serif"`, or Outlook's Arial fallback overrides it.
- **System sans** stands in for Geist: `-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`.

**Images:**
- Put them in the issue folder and reference them relatively.
- Use JPG, PNG or GIF, never WebP or SVG.
- Always include `alt` and `width`.

## Files

| Piece | Location |
|-------|----------|
| Shared `<head>` (Cerberus resets, mso, mobile padding) | [`src/_includes/newsletter/head.njk`](../../../src/_includes/newsletter/head.njk) |
| Shared body shell (header, title, footer) | [`src/_includes/newsletter/shell.njk`](../../../src/_includes/newsletter/shell.njk) |
| Web layout (banner) | [`src/_includes/layouts/newsletter.njk`](../../../src/_includes/layouts/newsletter.njk) |
| Email layout (preheader, view in browser, merge tags) | [`src/_includes/layouts/newsletter-email.njk`](../../../src/_includes/layouts/newsletter-email.njk) |
| Directory data (permalink, layout swap, drafts) | [`src/newsletter/newsletter.11tydata.js`](../../../src/newsletter/newsletter.11tydata.js) |
| Listing collection | [`lib/collections/newsletter.js`](../../../lib/collections/newsletter.js) |
| Email build | [`scripts/build-newsletter-email.js`](../../../scripts/build-newsletter-email.js), `npm run newsletter:email -- {issue}` |

## Email build rules

`NEWSLETTER_EMAIL=1` swaps in the email layout. Eleventy runs through its CLI so that `--output` overrides `dist/`.

The build:
- rewrites relative `src`, `href`, `url()` and `srcset` values to absolute URLs
- warns about WebP or SVG images and any image missing `alt` or `width`
- warns when the file is over 90 KB (Gmail clips at about 102 KB)

It **fails** when:
- any of the required merge tags (written exactly, inside `{% raw %}`) is missing or malformed:
  - `{{UnsubscribeURL}}` as the `href` of a **text** link
  - `{{SenderInfoLine}}`
  - `{{RewardsURL}}` as a link `href`
- a relative URL remains
- stray `{{`, `}}`, `{%` or `%}` leaks into the output

## Preview

- **Web:** `npm start`, then `http://localhost:8080/newsletter/{issue}/` (live reload; drafts render).
- **Email:** run `npm run newsletter:email -- {issue}`, then open the file. Then send an Email Octopus test to Gmail, Apple Mail and Outlook. Outlook and Gmail's forced dark mode can only be checked in real clients.
