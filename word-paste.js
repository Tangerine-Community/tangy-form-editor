const KEEP = new Set(['P', 'BR', 'STRONG', 'EM', 'U', 'H1', 'H2', 'H3', 'H4', 'UL', 'OL', 'LI', 'A', 'IMG',
  'TABLE', 'THEAD', 'TBODY', 'TR', 'TD', 'TH'])
const DROP = new Set(['STYLE', 'SCRIPT', 'META', 'LINK', 'TITLE', 'XML'])
const RENAME = { B: 'strong', I: 'em' }
const EMPTY_GOES = new Set(['P', 'LI', 'H1', 'H2', 'H3', 'H4', 'STRONG', 'EM', 'U', 'A'])
const MARKER = '[style*="mso-list:Ignore" i]'

/**
 * @param {string} html clipboard text/html
 * @returns {boolean} true when the HTML was copied from Microsoft Word
 */
export const isWordHtml = (html) => /urn:schemas-microsoft-com:office|class="?Mso|mso-/i.test(html || '')

/**
 * Word clipboard HTML reduced to paragraphs, headings, bold, italic, underline, lists, tables,
 * web links and images. Word classes, styles, fonts, comments and local images are removed.
 * @param {string} html clipboard text/html copied from Word
 * @returns {string} the reduced HTML, one block per line
 */
export function cleanWordHtml(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  wordListsToLists(doc)
  cleanNodes(doc, doc.body)
  return [...doc.body.children].map(blockMarkup).join('\n')
}

function wordListsToLists(doc) {
  for (const p of [...doc.body.querySelectorAll('p')]) {
    if (!/MsoListParagraph/i.test(p.className) && !/mso-list:\s*l\d/i.test(p.getAttribute('style') || '')) continue
    const marker = p.querySelector(MARKER)
    const tag = marker && /^\s*\w+[.)]/.test(marker.textContent) ? 'OL' : 'UL'
    let list = p.previousElementSibling
    if (!list || list.tagName !== tag || !list.hasAttribute('data-word-list')) {
      list = doc.createElement(tag)
      list.setAttribute('data-word-list', '')
      p.before(list)
    }
    if (marker) marker.remove()
    const li = doc.createElement('li')
    li.append(...p.childNodes)
    list.append(li)
    p.remove()
  }
}

function cleanNodes(doc, node) {
  for (const child of [...node.childNodes]) {
    if (child.nodeType === Node.COMMENT_NODE) { child.remove(); continue }
    if (child.nodeType === Node.TEXT_NODE) {
      child.data = child.data.replace(/[\s ]+/g, ' ')
      if (!child.data.trim() && (node === doc.body || /^(UL|OL|TABLE|THEAD|TBODY|TR)$/.test(node.tagName))) child.remove()
      continue
    }
    if (child.nodeType !== Node.ELEMENT_NODE) { child.remove(); continue }
    if (DROP.has(child.tagName)) { child.remove(); continue }
    cleanNodes(doc, child)
    let el = child
    if (RENAME[el.tagName]) {
      const renamed = doc.createElement(RENAME[el.tagName])
      renamed.append(...el.childNodes)
      el.replaceWith(renamed)
      el = renamed
    }
    if (!KEEP.has(el.tagName)) { el.replaceWith(...el.childNodes); continue }
    for (const { name, value } of [...el.attributes]) {
      const keep = (el.tagName === 'A' && name === 'href' && /^https?:/i.test(value)) ||
        (el.tagName === 'IMG' && (name === 'alt' || (name === 'src' && !/^(file|data|blob):/i.test(value))))
      if (!keep) el.removeAttribute(name)
    }
    if (el.tagName === 'IMG' && !el.hasAttribute('src')) { el.remove(); continue }
    if (EMPTY_GOES.has(el.tagName) && !el.textContent.trim() && !el.querySelector('img')) el.remove()
  }
}

function blockMarkup(el) {
  if (el.tagName !== 'UL' && el.tagName !== 'OL') return el.outerHTML
  const tag = el.tagName.toLowerCase()
  return `<${tag}>\n${[...el.children].map((li) => `  ${li.outerHTML}`).join('\n')}\n</${tag}>`
}
