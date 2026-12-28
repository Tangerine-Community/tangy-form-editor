// The duplicate question name warning at the top of the form page.
import { assert } from 'chai'
import '../tangy-form-editor.js'

let stamped = []
const section = (id, content) => `<tangy-form-item id="${id}" title="${id}"><template>${content}</template></tangy-form-item>`
const formHtml = (...sections) => `<tangy-form id="f1" title="F1">${sections.join('')}</tangy-form>`
const input = (name) => `<tangy-input name="${name}"></tangy-input>`
const mount = (html, attrs = '') => {
  const host = document.createElement('div')
  host.innerHTML = `<tangy-form-editor ${attrs}><template>${html}</template></tangy-form-editor>`
  document.body.appendChild(host)
  stamped.push(host)
  return host.firstElementChild
}
const warning = (editor) => editor.hasAttribute('has-warning') ? editor.$.warning.textContent.replace(/\s+/g, ' ').trim() : ''
const click = (editor, selector) => editor.$.container.querySelector(selector).click()
const saveSection = (editor, id, template) => editor.onItemEditorSave({
  detail: { ...editor.store.getState().items.find((item) => item.id === id), template }
})

suite('Duplicate question names', () => {
  const realConfirm = window.confirm
  teardown(() => { stamped.forEach((host) => host.remove()); stamped = []; window.confirm = realConfirm })

  test('a form with no duplicates shows no warning, on open and after a save', () => {
    const editor = mount(formHtml(section('s1', input('age') + input('ages')), section('s2', input('name'))))
    assert.equal(warning(editor), '')
    click(editor, '.save-form')
    assert.equal(warning(editor), '')
  })

  test('a duplicate in another section shows as soon as the form opens, named once', () => {
    const editor = mount(formHtml(section('s1', input('age')), section('s2', input('age') + input('age'))))
    assert.match(warning(editor), /WARNING.*: age$/)
  })

  test('age and Age are duplicates, and both spellings show', () => {
    const editor = mount(formHtml(section('s1', input('age') + input('town')), section('s2', input('Age') + input('town'))))
    assert.match(warning(editor), /: age \/ Age, town$/)
  })

  test('saving a section adds the warning, and fixing the name removes it', () => {
    const editor = mount(formHtml(section('s1', input('age')), section('s2', input('name'))))
    saveSection(editor, 's2', input('AGE'))
    assert.match(warning(editor), /: age \/ AGE$/)
    saveSection(editor, 's2', input('age_2'))
    assert.equal(warning(editor), '')
  })

  test('a warning seen on save goes away once the name is fixed', () => {
    const editor = mount(formHtml(section('s1', input('age')), section('s2', input('age'))))
    click(editor, '.save-form')
    assert.include(warning(editor), 'age')
    saveSection(editor, 's2', input('age_2'))
    assert.equal(warning(editor), '')
  })

  test('deleting the section with the duplicate removes the warning', () => {
    window.confirm = () => true
    const editor = mount(formHtml(section('s1', input('age')), section('s2', input('age'))))
    assert.include(warning(editor), 'age')
    click(editor, '.item-delete[data-item-id="s2"] paper-icon-button')
    assert.equal(warning(editor), '')
  })

  test('copying a section warns about a name the copy keeps', () => {
    const editor = mount(formHtml(section('s1', `<div>${input('age')}</div>`)))
    click(editor, '.item-copy[data-item-id="s1"] paper-icon-button')
    assert.equal(editor.store.getState().items.length, 2)
    assert.match(warning(editor), /: age$/)
  })

  test('editing the form HTML checks the new names', () => {
    const editor = mount(formHtml(section('s1', input('age'))))
    editor.onFormHtmlEditorSave({ detail: formHtml(section('s1', input('age') + input('Age'))) })
    assert.match(warning(editor), /: age \/ Age$/)
    editor.onFormHtmlEditorSave({ detail: formHtml(section('s1', input('age'))) })
    assert.equal(warning(editor), '')
  })

  test('saving is never blocked', () => {
    const editor = mount(formHtml(section('s1', input('age') + input('Age'))))
    const saved = []
    editor.addEventListener('tangy-form-editor-save', (event) => saved.push(event.detail))
    click(editor, '.save-form')
    assert.equal(saved.length, 1)
    assert.include(saved[0], 'name="Age"')
  })

  test('names that are not questions give no warning', () => {
    const editor = mount(formHtml(
      section('s1', input('age') + `
        <tangy-radio-buttons name="r1"><option name="yes">Yes</option></tangy-radio-buttons>
        <tangy-radio-buttons name="r2"><option name="yes">Yes</option></tangy-radio-buttons>
        <tangy-box name=""><a name="top"></a><a name="top"></a></tangy-box><tangy-box name=""></tangy-box>`),
      section('s2', `<tangy-input-groups name="people"><template>${input('age')}</template></tangy-input-groups>
        <tangy-input-groups name="animals">${input('age')}</tangy-input-groups>`)
    ))
    assert.equal(warning(editor), '')
  })

  test('two repeatable groups with one name are duplicates', () => {
    const group = `<tangy-input-groups name="people"><template>${input('age')}</template></tangy-input-groups>`
    assert.match(warning(mount(formHtml(section('s1', group + group)))), /: people$/)
  })

  test('a name with markup shows as text', () => {
    const editor = mount(formHtml(section('s1', input('&lt;img src=x&gt;') + input('&lt;img src=x&gt;'))))
    assert.include(warning(editor), '<img src=x>')
    assert.isNull(editor.$.warning.querySelector('img'))
  })

  test('the check does not put the form on the page', () => {
    const editor = mount(formHtml(section('s1', input('age') + input('age'))))
    const observer = new MutationObserver(() => {})
    observer.observe(document.body, { childList: true })
    click(editor, '.save-form')
    const added = observer.takeRecords().flatMap((record) => [...record.addedNodes])
    observer.disconnect()
    assert.isFalse(added.some((node) => node.querySelector && node.querySelector('tangy-form')))
  })

  test('the print view shows no warning', () => {
    assert.equal(warning(mount(formHtml(section('s1', input('age') + input('age'))), 'print')), '')
  })
})
