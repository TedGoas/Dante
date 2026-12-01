/** #/inbox, optionally with the review drawer open on an item. */
export function inboxHref(item?: string | null) {
  return item ? `#/inbox?item=${encodeURIComponent(item)}` : '#/inbox'
}
