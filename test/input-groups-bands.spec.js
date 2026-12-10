import { assert } from 'chai'
import 'tangy-form/tangy-form.js'
import 'tangy-form/input/tangy-input.js'
import 'tangy-form/input/tangy-checkbox.js'
import '../tangy-widgets.js'
import '../tangy-form-condensed-editor.js'

const frames = (n = 2) => new Promise((resolve) => {
  const step = () => (--n <= 0 ? resolve() : requestAnimationFrame(step))
  requestAnimationFrame(step)
})

const GROUP = `<tangy-input name="before" label="Before"></tangy-input>
<tangy-input-groups name="person" label="Person" initial-count="2" max-count="3" skip-if="getValue('before') === 'x'" required>
  <tangy-input name="age" label="Age" valid-if="input.value > 0"></tangy-input>
  <tangy-checkbox name="ok" label="OK"></tangy-checkbox>
</tangy-input-groups>
<tangy-input name="after" label="After"></tangy-input>`

let stamped = []
const open = async (markup) => {
  const editor = document.createElement('tangy-form-condensed-editor')
  editor.innerHTML = `<template>${markup}</template>`
  document.body.appendChild(editor)
  stamped.push(editor)
  await frames()
  return editor
}
const cards = (editor) => [...editor.shadowRoot.querySelector('sortable-list').children].filter((el) => el.hasAttribute('widget'))
const claimed = (editor) => cards(editor).map((card) => card.firstElementChild.tagName.toLowerCase())
const parse = (markup) => {
  const template = document.createElement('template')
  template.innerHTML = markup
  return template.content
}
const outline = (root) => [...root.children].map((el) => el.tagName === 'TANGY-INPUT-GROUPS'
  ? { group: el.getAttribute('name'), inner: [...el.children].map((child) => child.getAttribute('name')) }
  : el.getAttribute('name'))

suite('tangy-input-groups in the editor: start and end bands', () => {
  teardown(() => { stamped.forEach((el) => el.remove()); stamped = [] })

  test('a group opens as a start band, its questions as their own cards, and an end band', async () => {
    const editor = await open(GROUP)
    assert.deepEqual(claimed(editor), ['tangy-input', 'tangy-input-groups', 'tangy-input', 'tangy-checkbox', 'tangy-input-groups-end', 'tangy-input'])
    assert.include(cards(editor)[1].shadowRoot.textContent, 'Person')
    assert.include(cards(editor)[4].shadowRoot.textContent, 'End of')
  })

  test('the questions between the bands are marked as inside the group', async () => {
    const editor = await open(GROUP)
    assert.deepEqual(cards(editor).map((card) => card.hasAttribute('in-group')), [false, false, true, true, false, false])
  })

  test('saving gives back the same form: questions inside the group, settings and logic kept', async () => {
    const editor = await open(GROUP)
    const saved = parse(editor.markup)
    assert.deepEqual(outline(saved), ['before', { group: 'person', inner: ['age', 'ok'] }, 'after'])
    const group = saved.querySelector('tangy-input-groups')
    assert.equal(group.getAttribute('label'), 'Person')
    assert.equal(group.getAttribute('initial-count'), '2')
    assert.equal(group.getAttribute('max-count'), '3')
    assert.equal(group.getAttribute('skip-if'), "getValue('before') === 'x'")
    assert.isTrue(group.hasAttribute('required'))
    assert.equal(saved.querySelector('[name=age]').getAttribute('valid-if'), 'input.value > 0')
    assert.notInclude(editor.markup, 'tangy-input-groups-end')
  })

  test('a question dragged between the bands is saved inside the group', async () => {
    const editor = await open(GROUP)
    const list = editor.shadowRoot.querySelector('sortable-list')
    const [, , , , end, after] = cards(editor)
    list.insertBefore(after, end)
    list.dispatchEvent(new CustomEvent('sort-finish'))
    assert.deepEqual(outline(parse(editor.markup)), ['before', { group: 'person', inner: ['age', 'ok', 'after'] }])
    assert.isTrue(after.hasAttribute('in-group'))
  })

  test('a question dragged out of the group is saved outside it', async () => {
    const editor = await open(GROUP)
    const list = editor.shadowRoot.querySelector('sortable-list')
    const [before, , age] = cards(editor)
    list.insertBefore(age, before)
    list.dispatchEvent(new CustomEvent('sort-finish'))
    assert.deepEqual(outline(parse(editor.markup)), ['age', 'before', { group: 'person', inner: ['ok'] }, 'after'])
    assert.isFalse(age.hasAttribute('in-group'))
  })

  test('a group holding markup no card can show stays one card and keeps that markup', async () => {
    const editor = await open(`<tangy-input-groups name="g"><div class="note">Hi</div><tangy-input name="a"></tangy-input></tangy-input-groups>`)
    assert.deepEqual(claimed(editor), ['tangy-input-groups'])
    const saved = parse(editor.markup)
    assert.equal(saved.querySelector('tangy-input-groups .note').textContent, 'Hi')
    assert.ok(saved.querySelector('tangy-input-groups [name=a]'))
  })

  test('a label or name with markup shows as text on the bands', async () => {
    const editor = await open(`<tangy-input-groups name="g&quot;&gt;&lt;b&gt;x" label="&lt;img src=x&gt;Kids" max-count="2&lt;b&gt;"><tangy-input name="a"></tangy-input></tangy-input-groups>`)
    const [start, , end] = cards(editor)
    assert.notOk(start.shadowRoot.querySelector('#container img, #container .counts b'))
    assert.include(start.shadowRoot.querySelector('.group-band').textContent, '<img src=x>Kids')
    assert.notOk(end.shadowRoot.querySelector('#container b'))
  })

  test('two groups each keep their own questions', async () => {
    const editor = await open(`<tangy-input-groups name="g1"><tangy-input name="a"></tangy-input></tangy-input-groups><tangy-input-groups name="g2"><tangy-input name="b"></tangy-input></tangy-input-groups>`)
    assert.deepEqual(outline(parse(editor.markup)), [{ group: 'g1', inner: ['a'] }, { group: 'g2', inner: ['b'] }])
  })

  test('a new group gets its end band when it is saved', async () => {
    const editor = await open(`<tangy-input name="a"></tangy-input>`)
    const list = editor.shadowRoot.querySelector('sortable-list')
    const widget = document.createElement('tangy-input-groups-widget')
    list.appendChild(widget)
    widget.markup = '<tangy-input-groups name="kids" label="Kids"></tangy-input-groups>'
    widget.dispatchEvent(new CustomEvent('submit-input', { bubbles: true }))
    assert.deepEqual(claimed(editor), ['tangy-input', 'tangy-input-groups', 'tangy-input-groups-end'])
    assert.deepEqual(outline(parse(editor.markup)), ['a', { group: 'kids', inner: [] }])
  })

  test('copying a start band copies the whole group after it and leaves the original whole', async () => {
    const editor = await open(GROUP)
    editor.copyInput(cards(editor)[1])
    const saved = outline(parse(editor.markup))
    assert.deepEqual(saved.slice(0, 2), ['before', { group: 'person', inner: ['age', 'ok'] }])
    assert.deepEqual(saved[2].inner, ['age', 'ok'])
    assert.notEqual(saved[2].group, 'person')
    assert.equal(saved[3], 'after')
    assert.deepEqual(cards(editor).map((card) => card.hasAttribute('in-group')), [false, false, true, true, false, false, true, true, false, false])
  })

  test('an end band dragged above its start goes back and nothing joins the group', async () => {
    const editor = await open(GROUP)
    const list = editor.shadowRoot.querySelector('sortable-list')
    const [before, , , , end] = cards(editor)
    list.insertBefore(end, before)
    list.dispatchEvent(new CustomEvent('sort-finish'))
    assert.deepEqual(claimed(editor), ['tangy-input', 'tangy-input-groups', 'tangy-input', 'tangy-checkbox', 'tangy-input-groups-end', 'tangy-input'])
    assert.deepEqual(outline(parse(editor.markup)), ['before', { group: 'person', inner: ['age', 'ok'] }, 'after'])
  })

  test('a start band dragged below its end goes back', async () => {
    const editor = await open(GROUP)
    const list = editor.shadowRoot.querySelector('sortable-list')
    const [, start, , , , after] = cards(editor)
    list.insertBefore(start, after)
    list.dispatchEvent(new CustomEvent('sort-finish'))
    assert.deepEqual(outline(parse(editor.markup)), ['before', { group: 'person', inner: ['age', 'ok'] }, 'after'])
  })

  test('a group dragged inside another group goes back', async () => {
    const editor = await open(`<tangy-input-groups name="g1"><tangy-input name="a"></tangy-input></tangy-input-groups><tangy-input-groups name="g2"><tangy-input name="b"></tangy-input></tangy-input-groups>`)
    const list = editor.shadowRoot.querySelector('sortable-list')
    const [, a, , g2] = cards(editor)
    list.insertBefore(g2, a)
    list.dispatchEvent(new CustomEvent('sort-finish'))
    assert.deepEqual(outline(parse(editor.markup)), [{ group: 'g1', inner: ['a'] }, { group: 'g2', inner: ['b'] }])
  })

  test('a question inside a group shows the group helpers, with its own group name', async () => {
    const editor = await open(GROUP)
    const [before, , age] = cards(editor)
    const editText = async (card) => {
      card.shadowRoot.querySelector('#edit-button').click()
      await frames()
      return card.shadowRoot.textContent
    }
    const inside = await editText(age)
    assert.include(inside, "getValue('person.' + groupIndex() + '.other_question')")
    assert.include(inside, "groupCount('person')")
    assert.include(inside, "groupValues('person', 'other_question')")
    assert.notInclude(inside, 'replace(/[^.]*$/')
    assert.notInclude(await editText(before), 'groupIndex()')
  })

  test('the group indent sits on the reading side in left-to-right and right-to-left', async () => {
    const ltr = await open(GROUP)
    assert.equal(getComputedStyle(cards(ltr)[2]).marginLeft, '24px')
    const rtl = await open(GROUP)
    rtl.setAttribute('dir', 'rtl')
    assert.equal(getComputedStyle(cards(rtl)[2]).marginRight, '24px')
    assert.equal(getComputedStyle(cards(rtl)[2]).marginLeft, '0px')
  })
})

suite('tangy-input-groups-widget: count settings', () => {
  let hosts = []
  teardown(() => { hosts.forEach((el) => el.remove()); hosts = [] })
  const mount = (attrs) => {
    const host = document.createElement('div')
    host.innerHTML = `<tangy-input-groups-widget group-start><tangy-input-groups name="person"${attrs}></tangy-input-groups></tangy-input-groups-widget>`
    document.body.appendChild(host)
    hosts.push(host)
    return host.firstElementChild
  }
  const openEdit = async (el) => {
    el.shadowRoot.querySelector('#edit-button').click()
    await frames()
    return el.shadowRoot.querySelector('tangy-form-item')
  }
  const field = (formItem, name) => formItem.querySelector(`tangy-input[name="${name}"]`)

  test('the edit card shows initial and max count, and no raw template box for a banded group', async () => {
    const formItem = await openEdit(mount(' initial-count="2" max-count="5"'))
    assert.equal(field(formItem, 'initialCount').value, '2')
    assert.equal(field(formItem, 'maxCount').value, '5')
    assert.notOk(field(formItem, 'template'))
  })

  test('setting the counts writes them; empty writes nothing', async () => {
    const el = mount(' max-count="5"')
    const formItem = await openEdit(el)
    field(formItem, 'initialCount').value = '3'
    field(formItem, 'maxCount').value = ''
    const saved = new Promise((resolve) => el.addEventListener('submit-input', resolve, { once: true }))
    formItem.clickedComplete()
    await saved
    const group = parse(el.markup).querySelector('tangy-input-groups')
    assert.equal(group.getAttribute('initial-count'), '3')
    assert.isFalse(group.hasAttribute('max-count'))
  })
})
