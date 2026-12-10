// The form preview on the form page: built when opened, removed when closed.
import { assert } from 'chai'
import 'tangy-form/tangy-form.js'
import 'tangy-form/input/tangy-input.js'
import 'tangy-form/input/tangy-audio-recording.js'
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

suite('Form preview with background audio', () => {
  const realGetUserMedia = navigator.mediaDevices.getUserMedia
  let streams
  let contexts
  const waitFor = (condition, timeoutMs = 4000) => new Promise((resolve, reject) => {
    const started = Date.now()
    const check = () => {
      if (condition()) return resolve()
      if (Date.now() - started > timeoutMs) return reject(new Error('timed out waiting'))
      setTimeout(check, 25)
    }
    check()
  })
  const mountAudio = () => {
    const host = document.createElement('div')
    host.innerHTML = `<tangy-form-editor><template><tangy-form id="f2" title="F2">
      <tangy-form-item id="item1" title="Item 1"><template><tangy-audio-recording name="bg1" background></tangy-audio-recording></template></tangy-form-item>
    </tangy-form></template></tangy-form-editor>`
    document.body.appendChild(host)
    stamped.push(host)
    return host.firstElementChild
  }
  const live = () => streams.filter((stream) => stream.getTracks().some((track) => track.readyState === 'live'))

  setup(() => {
    streams = []
    contexts = []
    navigator.mediaDevices.getUserMedia = async () => {
      const ctx = new AudioContext()
      contexts.push(ctx)
      const oscillator = ctx.createOscillator()
      const destination = ctx.createMediaStreamDestination()
      oscillator.connect(destination)
      oscillator.start()
      streams.push(destination.stream)
      return destination.stream
    }
  })

  teardown(() => {
    stamped.forEach((host) => host.remove())
    stamped = []
    navigator.mediaDevices.getUserMedia = realGetUserMedia
    contexts.splice(0).forEach((ctx) => ctx.close())
  })

  test('opening the form page asks for no microphone', async () => {
    mountAudio()
    await new Promise((resolve) => setTimeout(resolve, 500))
    assert.equal(streams.length, 0, 'microphone requests')
  })

  test('pressing preview starts the recording and closing it stops the microphone', async () => {
    const editor = mountAudio()
    editor.togglePreview()
    await waitFor(() => live().length === 1)
    editor.togglePreview()
    await waitFor(() => live().length === 0)
    assert.equal(streams.length, 1, 'microphone requests')
  })
})
