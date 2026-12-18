// Form settings switch that writes the record-response-times attribute on <tangy-form>.
import { assert } from 'chai'
import 'tangy-form/tangy-form.js'
import 'tangy-form/input/tangy-input.js'
import '../tangy-form-editor.js'

let stamped = []
const mount = (formAttrs) => {
  const host = document.createElement('div')
  host.innerHTML = `<tangy-form-editor><template><tangy-form id="f1" title="F1" ${formAttrs}>
    <tangy-form-item id="item1" title="Item 1"><template><tangy-input name="q1"></tangy-input></template></tangy-form-item>
  </tangy-form></template></tangy-form-editor>`
  document.body.appendChild(host)
  stamped.push(host)
  return host.firstElementChild
}
const savedForm = (editor) => {
  const template = document.createElement('template')
  template.innerHTML = editor.formHtml
  return template.content.querySelector('tangy-form')
}

suite('Record response times form setting', () => {
  teardown(() => { stamped.forEach((host) => host.remove()); stamped = [] })

  test('a form with the attribute keeps it and shows the switch checked', () => {
    const editor = mount('record-response-times')
    assert.isTrue(savedForm(editor).hasAttribute('record-response-times'))
    const box = editor.$.container.querySelector('#record-response-times-checkbox')
    assert.isNotNull(box, 'switch missing on the form settings page')
    assert.isTrue(box.hasAttribute('checked'))
  })

  test('a form without the attribute shows the switch unchecked and does not gain it', () => {
    const editor = mount('')
    assert.isFalse(savedForm(editor).hasAttribute('record-response-times'))
    const box = editor.$.container.querySelector('#record-response-times-checkbox')
    assert.isNotNull(box, 'switch missing on the form settings page')
    assert.isFalse(box.hasAttribute('checked'))
  })

  test('turning the switch on and saving writes the attribute', () => {
    const editor = mount('')
    editor.$.container.querySelector('#record-response-times-checkbox').setAttribute('checked', '')
    editor.onSaveFormClick()
    assert.isTrue(savedForm(editor).hasAttribute('record-response-times'))
  })

  test('the "first opened time" switch is gone and saving drops its attribute', () => {
    const editor = mount('record-item-first-open-times')
    assert.isNull(editor.$.container.querySelector('#record-item-first-open-times-checkbox'))
    editor.onSaveFormClick()
    assert.isFalse(savedForm(editor).hasAttribute('record-item-first-open-times'))
  })

  test('turning the switch off and saving removes the attribute', () => {
    const editor = mount('record-response-times')
    editor.$.container.querySelector('#record-response-times-checkbox').removeAttribute('checked')
    editor.onSaveFormClick()
    assert.isFalse(savedForm(editor).hasAttribute('record-response-times'))
  })
})
