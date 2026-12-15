// The HTML content container and HTML template edit cards: a formatting toolbar over the Ace
// source, Word paste cleaned to plain HTML, and a preview of the content.
//
// LOCAL ONLY, same harness as video-capture-widget.spec.js (tangy-form's karma, this repo as basePath).
import { assert } from 'chai'
import 'juicy-ace-editor/juicy-ace-editor-module.js'
import 'tangy-form/tangy-form.js'
import 'tangy-form/input/tangy-input.js'
import '../tangy-code.js'
import '../tangy-widgets.js'
import '../widget/tangy-box-widget.js'
import '../widget/tangy-template-widget.js'
import { cleanWordHtml } from '../word-paste.js'

const frames = (n = 2) => new Promise((resolve) => {
  const step = () => (--n <= 0 ? resolve() : requestAnimationFrame(step))
  requestAnimationFrame(step)
})

let stamped = []
const mount = (html) => {
  const host = document.createElement('div')
  host.innerHTML = html
  document.body.appendChild(host)
  stamped.push(host)
  return host.firstElementChild
}
const code = async (toolbar, content) => {
  const el = mount(`<tangy-code mode="ace/mode/html" name="htmlCode" height="200"${toolbar ? ` toolbar="${toolbar}"` : ''}></tangy-code>`)
  el.innerHTML = content
  el.render()
  await frames()
  return el
}
const ace = (el) => el.shadowRoot.querySelector('juicy-ace-editor').editor
const button = (el, label) => el.shadowRoot.querySelector(`#toolbar button[aria-label="${label}"]`)
const select = (el, row, start, end) => {
  ace(el).selection.setSelectionRange({ start: { row, column: start }, end: { row, column: end } })
}
const paste = (el, html) => {
  const data = new DataTransfer()
  data.setData('text/html', html)
  data.setData('text/plain', 'plain')
  const event = new ClipboardEvent('paste', { clipboardData: data, bubbles: true, composed: true, cancelable: true })
  ace(el).textInput.getElement().dispatchEvent(event)
  return event
}
const WORD = '<html xmlns:o="urn:schemas-microsoft-com:office:office"><body><!--StartFragment-->' +
  '<p class=MsoNormal style="mso-margin-top-alt:auto"><b><span style="font-size:14pt;font-family:Calibri">Section 2</span></b><o:p></o:p></p>' +
  '<p class=MsoListParagraphCxSpFirst style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">·<span>&nbsp;&nbsp;</span></span>Read the <i>first</i> line</p>' +
  '<p class=MsoListParagraphCxSpLast style="mso-list:l0 level1 lfo1"><span style="mso-list:Ignore">·<span>&nbsp;&nbsp;</span></span>Then the second</p>' +
  '<p class=MsoNormal><o:p>&nbsp;</o:p></p><!--EndFragment--></body></html>'

suite('tangy-code toolbar, Word paste and preview', () => {
  teardown(() => { stamped.forEach((host) => host.remove()); stamped = [] })

  test('without the toolbar attribute there is no toolbar and no preview', async () => {
    const el = await code('', '<p>x</p>')
    assert.isNull(el.shadowRoot.querySelector('#toolbar'))
    assert.isNull(el.shadowRoot.querySelector('#preview'))
  })

  test('toolbar="html" offers the formatting buttons and no ${} button', async () => {
    const el = await code('html', '')
    for (const label of ['Bold', 'Italic', 'Underline', 'Heading', 'Paragraph', 'Bullet list', 'Numbered list', 'Link', 'Image']) {
      assert.isOk(button(el, label), label)
    }
    assert.isNull(button(el, 'Insert ${}'))
  })

  test('Bold wraps the selected text and the preview shows it bold', async () => {
    const el = await code('html', '<p>say hello</p>')
    select(el, 0, 7, 12)
    button(el, 'Bold').click()
    await frames()
    assert.equal(el.value, '<p>say <strong>hello</strong></p>')
    assert.equal(el.shadowRoot.querySelector('#preview strong').textContent, 'hello')
  })

  test('Bullet list with nothing selected inserts a list at the cursor', async () => {
    const el = await code('html', '')
    button(el, 'Bullet list').click()
    await frames()
    assert.equal(el.value, '<ul>\n  <li>item</li>\n</ul>')
  })

  test('toolbar="template" adds an Insert ${} button that wraps the selection', async () => {
    const el = await code('template', 'Name: x')
    select(el, 0, 6, 7)
    button(el, 'Insert ${}').click()
    await frames()
    assert.equal(el.value, 'Name: ${x}')
    assert.include(el.shadowRoot.querySelector('#preview').textContent, 'Name: ${x}')
  })

  test('existing markup the toolbar has no button for is kept as written and previewed', async () => {
    const markup = '<div style="color: rgb(204, 85, 0)">Note <span class="k">here</span></div>'
    const el = await code('html', markup)
    assert.equal(el.value, markup)
    const div = el.shadowRoot.querySelector('#preview div')
    assert.equal(getComputedStyle(div).color, 'rgb(204, 85, 0)')
  })

  test('pasting from Word inserts clean HTML: bold, italic, list and paragraphs, no Word styles or comments', async () => {
    const el = await code('html', '')
    const event = paste(el, WORD)
    await frames()
    assert.isTrue(event.defaultPrevented)
    assert.equal(el.value, '<p><strong>Section 2</strong></p>\n<ul>\n  <li>Read the <em>first</em> line</li>\n  <li>Then the second</li>\n</ul>')
  })

  test('pasting HTML that is not from Word pastes its plain text, as before', async () => {
    const el = await code('html', '')
    paste(el, '<p><b>web page</b></p>')
    await frames()
    assert.equal(el.value, 'plain')
  })

  test('the HTML content container and HTML template cards use the toolbar', async () => {
    for (const [tag, kind] of [['tangy-box', 'html'], ['tangy-template', 'template']]) {
      const widget = mount(`<${tag}-widget><${tag} name="t1"><p>x</p></${tag}></${tag}-widget>`)
      await frames()
      widget.shadowRoot.querySelector('#edit-button').click()
      await frames()
      assert.equal(widget.shadowRoot.querySelector('tangy-code[name=htmlCode]').getAttribute('toolbar'), kind, tag)
    }
  })

  test('the HTML content container and HTML template cards open a 300 px box, half the old 600', async () => {
    for (const tag of ['tangy-box', 'tangy-template']) {
      const widget = mount(`<${tag}-widget><${tag} name="t1"><p>x</p></${tag}></${tag}-widget>`)
      await frames()
      widget.shadowRoot.querySelector('#edit-button').click()
      await frames()
      const el = widget.shadowRoot.querySelector('tangy-code[name=htmlCode]')
      assert.equal(el.shadowRoot.querySelector('juicy-ace-editor').style.height, '300px', tag)
    }
  })

  test('with the toolbar, a hint above the box says to paste from Word and check the preview below', async () => {
    for (const kind of ['html', 'template']) {
      const el = await code(kind, '')
      const hint = el.shadowRoot.querySelector('#hint')
      assert.equal(hint.textContent.trim(), 'Type here or copy and paste straight from Word, then check the preview below the box.', kind)
      assert.isTrue(!!(hint.compareDocumentPosition(el.shadowRoot.querySelector('juicy-ace-editor')) & Node.DOCUMENT_POSITION_FOLLOWING), kind)
    }
    const plain = await code('', '')
    assert.isNull(plain.shadowRoot.querySelector('#hint'))
  })
})

suite('cleanWordHtml', () => {
  test('keeps links and tables, drops Word attributes, local images and empty paragraphs', () => {
    const html = '<p class=MsoNormal><a href="https://example.org" style="color:blue">site</a></p>' +
      '<table class=MsoTableGrid border=1><tr><td style="width:100pt"><p class=MsoNormal>cell</p></td></tr></table>' +
      '<p class=MsoNormal><img src="file:///C:/Users/x/image001.png" width=10></p><p class=MsoNormal>&nbsp;</p>'
    assert.equal(cleanWordHtml(html),
      '<p><a href="https://example.org">site</a></p>\n<table><tbody><tr><td><p>cell</p></td></tr></tbody></table>')
  })

  test('a numbered Word list becomes an ol', () => {
    const html = '<p class=MsoListParagraphCxSpFirst><span style="mso-list:Ignore">1.<span>&nbsp;</span></span>One</p>' +
      '<p class=MsoListParagraphCxSpLast><span style="mso-list:Ignore">2.<span>&nbsp;</span></span>Two</p>'
    assert.equal(cleanWordHtml(html), '<ol>\n  <li>One</li>\n  <li>Two</li>\n</ol>')
  })
})
