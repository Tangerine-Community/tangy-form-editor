import { PolymerElement, html } from '@polymer/polymer/polymer-element.js';
import { isWordHtml, cleanWordHtml } from './word-paste.js';

const TOOLS = [
  ['Bold', 'format_bold', '<strong>', '</strong>', 'text'],
  ['Italic', 'format_italic', '<em>', '</em>', 'text'],
  ['Underline', 'format_underlined', '<u>', '</u>', 'text'],
  ['Heading', 'title', '<h2>', '</h2>', 'Heading'],
  ['Paragraph', 'notes', '<p>', '</p>', 'text'],
  ['Bullet list', 'format_list_bulleted', '<ul>\n  <li>', '</li>\n</ul>', 'item'],
  ['Numbered list', 'format_list_numbered', '<ol>\n  <li>', '</li>\n</ol>', 'item'],
  ['Link', 'link', '<a href="https://">', '</a>', 'link text'],
  ['Image', 'image', '<img src="./assets/" alt="', '">', 'description'],
];
const TEMPLATE_TOOL = ['Insert ${}', '', '${', '}', "getValue('question_name')"];

    /**
     * `tangy-code`
     *
     *
     * @customElement
     * @polymer
     * @demo demo/index.html
     */
export class TangyCode extends PolymerElement {
  static get template () {
    return html`
      <div id="container"></div>
    `
  }

  static get is () {
    return 'tangy-code'
  }

  static get properties () {
    return {
      name: {
        type: String,
        value: '',
        reflectToAttribute: true
      },
      required: {
        type: Boolean,
        value: false,
        reflectToAttribute: true
      },
      hidden: {
        type: Boolean,
        value: false,
        observer: 'render',
        reflectToAttribute: true
      },
      value: {
        type: String,
        value: ''
      },
      invalid: {
        type: Boolean,
        value: false,
        reflectToAttribute: true
      },
      mode: {
        type: String,
        value: '',
        observer: 'render',
        reflectToAttribute: true
      },
      height: {
        type: Number,
        value: 600,
        observer: 'render',
        reflectToAttribute: true
      }
    }
  }

  render() {
    const toolbar = this.getAttribute('toolbar')
    const tools = toolbar === 'template' ? [...TOOLS, TEMPLATE_TOOL] : TOOLS
    this.$.container.innerHTML = `
      ${toolbar ? `
        <style>
          #toolbar { display: flex; flex-wrap: wrap; gap: 4px; padding: 4px 0; }
          #toolbar button { min-width: 36px; height: 32px; cursor: pointer; }
          #hint, #preview-label { margin: 12px 0 4px; color: #6D6E71; font-size: 14px; }
          #preview { border: 1px solid #A7A9AC; border-radius: 8px; padding: 8px 16px; min-height: 40px; }
        </style>
        <div id="hint">Type here or copy and paste straight from Word, then check the preview below the box.</div>
        <div id="toolbar" role="toolbar" aria-label="Formatting">
          ${tools.map(([label, icon], i) => `<button type="button" data-tool="${i}" aria-label="${label}" title="${label}">${icon ? `<mwc-icon>${icon}</mwc-icon>` : '${}'}</button>`).join('')}
        </div>` : ''}
      <juicy-ace-editor mode="${this.mode}" style="height: ${this.height}px;">
      </juicy-ace-editor>
      ${toolbar ? `
        <div id="preview-label">${toolbar === 'template'
          ? 'Preview: ${...} shows as written; the tablet fills in the values. Not saved.'
          : 'Preview: how it looks on the tablet. Not saved.'}</div>
        <div id="preview"></div>` : ''}
    `
    const aceEl = this.shadowRoot.querySelector('juicy-ace-editor')
    aceEl.value = this.innerHTML
    this.value = this.innerHTML
    this.renderPreview()
    aceEl.addEventListener('change', (event) => {
      this.value = event.target.value
      this.renderPreview()
    })
    if (!toolbar) return
    this.shadowRoot.querySelector('#toolbar').addEventListener('click', (event) => {
      const button = event.target.closest('button[data-tool]')
      if (!button) return
      const [, , before, after, fallback] = tools[button.dataset.tool]
      const editor = aceEl.editor
      editor.session.replace(editor.getSelectionRange(), before + (editor.getSelectedText() || fallback) + after)
      editor.focus()
    })
    aceEl.addEventListener('paste', (event) => {
      const pasted = event.clipboardData && event.clipboardData.getData('text/html')
      if (!isWordHtml(pasted)) return
      event.preventDefault()
      event.stopPropagation()
      aceEl.editor.insert(cleanWordHtml(pasted))
    }, true)
  }

  /** Shows the current source in #preview, when the element has a toolbar. */
  renderPreview() {
    const preview = this.shadowRoot.querySelector('#preview')
    if (preview) preview.innerHTML = this.value
  }


  validate() {
    if (this.shadowRoot.querySelector('juicy-ace-editor').shadowRoot.querySelector('.ace_error')) {
      this.invalid = true
      return false
    } else {
      this.invalid = false
      return true
    }
  }

}
window.customElements.define(TangyCode.is, TangyCode)
