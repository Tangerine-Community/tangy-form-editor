// Author text (label, hint, error, warning, image URL) as the editor writes it into a form.
// An editor round trip used to write a missing value out as the word "undefined" or "null",
// which the form then showed on screen. Neither is something an author typed.
export function cleanText(value) {
  const text = value == null ? '' : String(value)
  const word = text.trim()
  return word === 'undefined' || word === 'null' ? '' : text
}

// Text as markup that reads back as the same text, in element content or in a quoted attribute
// of either quote style. For values the author did not type, such as location-list metadata.
export function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

// `name="text"`, or nothing at all when there is no text to write. `&` then `"` are escaped so
// the text can never end the attribute early (an image path like images/a"b.png garbled the form).
export function textAttribute(name, value) {
  const text = cleanText(value)
  return text === '' ? '' : `${name}="${text.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`
}
