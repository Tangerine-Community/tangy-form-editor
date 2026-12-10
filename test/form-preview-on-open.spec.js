// The form preview on the form page: built when opened, removed when closed.
import { assert } from 'chai'
import 'tangy-form/tangy-form.js'
import 'tangy-form/input/tangy-input.js'
import '../tangy-form-editor.js'

let stamped = []
const mount = (formAttrs = '') => {
  const host = document.createElement('div')
  host.innerHTML = `<tangy-form-editor><template><tangy-form id="f1" title="F1" ${formAttrs}>
    <tangy-form-item id="item1" title="Item 1"><template><tangy-input name="q1"></tangy-input></template></tangy-form-item>
  </tangy-form></template></tangy-form-editor>`
  document.body.appendChild(host)
  stamped.push(host)
  return host.firstElementChild
}
const preview = (editor) => editor.$['form-preview']

suite('Form preview is built only when opened', () => {
  teardown(() => { stamped.forEach((host) => host.remove()); stamped = [] })

  test('opening the form page builds no live form', () => {
    const editor = mount()
    assert.equal(preview(editor).querySelectorAll('tangy-form').length, 0, 'live form in preview')
  })

  test('pressing preview builds the live form', () => {
    const editor = mount()
    editor.togglePreview()
    const form = preview(editor).querySelector('tangy-form')
    assert.isNotNull(form, 'preview has no form after opening it')
    assert.isTrue(form.hasAttribute('error-logging'))
  })

  test('closing the preview removes the live form', () => {
    const editor = mount()
    editor.togglePreview()
    editor.togglePreview()
    assert.equal(preview(editor).querySelectorAll('tangy-form').length, 0, 'live form in preview')
  })

  test('a fullscreen form shows the not-compatible note when opened', () => {
    const editor = mount('fullscreen')
    editor.togglePreview()
    assert.equal(preview(editor).querySelectorAll('tangy-form').length, 0, 'live form in preview')
    assert.include(preview(editor).textContent, 'not compatible with fullscreen')
  })
})
