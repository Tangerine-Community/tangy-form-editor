import "@polymer/paper-card/paper-card.js";
import "@polymer/paper-button/paper-button.js";
import "tangy-form/input/tangy-video-capture.js";
import "tangy-form/input/tangy-checkbox.js";
import { DEFAULT_MAX_SECONDS } from "tangy-form/util/recording-tiers.js";
import { textAttribute, escapeHtml } from "../attribute-text.js";
import { TangyBaseWidget } from "../tangy-base-widget.js";
import { recordingLengthOptions, maxDurationAttribute } from "../recording-length-fields.js";

class TangyVideoCaptureWidget extends TangyBaseWidget {
  get claimElement() {
    return "tangy-video-capture";
  }

  get defaultConfig() {
    return {
      ...this.defaultConfigCoreAttributes(),
      ...this.defaultConfigQuestionAttributes(),
      ...this.defaultConfigConditionalAttributes(),
      ...this.defaultConfigValidationAttributes(),
      ...this.defaultConfigAdvancedAttributes(),
      ...this.defaultConfigUnimplementedAttributes(),
      codec: 'video/webm;codecs=vp9,opus',
      minDuration: 5,
      maxDuration: ''
    };
  }

  upcast(config, element) {
    return {
      ...this.upcastCoreAttributes(config, element),
      ...this.upcastQuestionAttributes(config, element),
      ...this.upcastConditionalAttributes(config, element),
      ...this.upcastValidationAttributes(config, element),
      ...this.upcastAdvancedAttributes(config, element),
      ...this.upcastUnimplementedAttributes(config, element),
      ...element.getProps(),
      minDuration: element.getAttribute('min-duration') || '',
      maxDuration: element.getAttribute('max-duration') || '',
      // frontCamera: element.hasAttribute('front-camera'),
      // noVideoConstraints: element.hasAttribute('no-video-constraints'),
    };
  }

  downcast(config) {
    return `
      <tangy-video-capture 
        ${this.downcastCoreAttributes(config)}
        ${this.downcastQuestionAttributes(config)}
        ${this.downcastConditionalAttributes(config)}
        ${this.downcastValidationAttributes(config)}
        ${this.downcastAdvancedAttributes(config)}
        ${this.downcastUnimplementedAttributes(config)}
        ${config.frontCamera ? 'front-camera' : ""}
        ${config.recordAudio ? 'record-audio' : ""}
        ${config.noVideoConstraints ? 'no-video-constraints' : ""}
        ${config.codec ? `codec="${config.codec}"` : ""}
        ${textAttribute('min-duration', config.minDuration)}
        ${maxDurationAttribute(config.maxDuration)}
      >
      </tangy-video-capture>
    `;
  }

  renderPrint(config) {
    return `
    <table>
      <tr><td><strong>Variable Name:</strong></td><td>${config.name}</td></tr>
      <tr><td><strong>Required:</strong></td><td>${config.required}</td></tr>
      <tr><td><strong>Disabled:</strong></td><td>${config.disabled}</td></tr>
      <tr><td><strong>Hidden:</strong></td><td>${config.hidden}</td></tr>
      <tr><td><strong>Front-facing camera (films the person holding the tablet):</strong></td><td>${config.frontCamera}</td></tr>
      <tr><td><strong>RecordAudio:</strong></td><td>${config.recordAudio}</td></tr>
      <tr><td><strong>Codec:</strong></td><td>${config.codec}</td></tr>
      <tr><td><strong>Min Duration:</strong></td><td>${config.minDuration ? `${escapeHtml(config.minDuration)}s` : 'None'}</td></tr>
      <tr><td><strong>Max Length:</strong></td><td>${config.maxDuration ? `${config.maxDuration / 60} min` : 'Default (5 min)'}</td></tr>
    </table>
    <hr/>
    `;
  }

  renderInfo(config) {
    console.log(config)
    const icon = (this.shadowRoot.querySelector(
      "#icon"
    ).innerHTML = `<span class="header-text"><mwc-icon>videocam</mwc-icon><span>`);
    const name = (this.shadowRoot.querySelector(
      "#name"
    ).innerHTML = `<span class="header-text">${config.name}</span>`);
    return `${icon} ${name} ${this.downcast(config)}`;
  }

  renderEdit(config) {
    console.log(config)
    const action = config.name ? "Edit" : "Add";
    return `
      <h2>${action} Video Capture</h2>
      <div>
      <h4>Defaults:</h4>
        <ul>
          <li>Camera: the back camera, filming away from the person holding the tablet.</li>
          <li>Max length: 5 minutes. The max length sets the resolution and quality.</li>
        </ul>
      </div>
      <tangy-form id="tangy-video-capture">
        <tangy-form-item>
          <template>
            <paper-tabs selected="0">
                <paper-tab>General</paper-tab>
                <paper-tab>Conditional Display</paper-tab>
                <paper-tab>Validation</paper-tab>
                <paper-tab>Advanced</paper-tab>
            </paper-tabs>
            <iron-pages selected="">
                <div>
                  ${this.renderEditCoreAttributes(config)}
                  ${this.renderEditQuestionAttributes(config)}
                  
                  <tangy-toggle name="front-camera" help-text="Off: the back camera films away from you. (default: off)"
                      ${config.frontCamera ? 'value="on"' : ''}>Use front-facing camera to film the person holding the tablet
                  </tangy-toggle>

                  <tangy-toggle name="record-audio" help-text="Record Audio? (default: false)"
                      ${config.recordAudio ? 'value="on"' : ''}>Record Audio
                  </tangy-toggle>
                  
                  <tangy-input name="minDuration" label="Minimum Duration (seconds)" type="number"
                    value="${escapeHtml(config.minDuration)}" min="0"
                    valid-if="!input.value || (Number(input.value) >= 0 && Number(input.value) <= Number(getValue('maxDuration') || ${DEFAULT_MAX_SECONDS}))"
                    error-text="Enter a duration between zero and the maximum length in seconds.">
                  </tangy-input>
                  <tangy-select name="maxDuration" label="Max length"
                    hint-text="The max length sets the resolution and quality. The recording stops by itself at this length."
                    value="${config.maxDuration || ''}">
                    ${recordingLengthOptions('video', config.maxDuration)}
                  </tangy-select>
                </div>
                <div>
                  ${this.renderEditConditionalAttributes(config)}
                </div>
                <div>
                  ${this.renderEditValidationAttributes(config)}
                </div>
                <div>
                  ${this.renderEditAdvancedAttributes(config)}
                </div>
            </iron-pages>
          </template>
        </tangy-form-item>
      </tangy-form>
    `;
  }

  onSubmit(config, formEl) {
    return {
      ...this.onSubmitCoreAttributes(config, formEl),
      ...this.onSubmitQuestionAttributes(config, formEl),
      ...this.onSubmitConditionalAttributes(config, formEl),
      ...this.onSubmitValidationAttributes(config, formEl),
      ...this.onSubmitAdvancedAttributes(config, formEl),
      ...this.onSubmitUnimplementedAttributes(config, formEl),
      noVideoConstraints: false,
      frontCamera: !!formEl.inputs.find(e=>e.name==='front-camera').value,
      recordAudio: !!formEl.inputs.find(e=>e.name==='record-audio').value,
      codec: config.codec,
      minDuration: formEl.querySelector('tangy-input[name="minDuration"]').value,
      maxDuration: formEl.querySelector('tangy-select[name="maxDuration"]').value || ''
    };
  }
}

window.customElements.define("tangy-video-capture-widget", TangyVideoCaptureWidget);
window.tangyFormEditorWidgets.define(
  "tangy-video-capture-widget",
  "tangy-video-capture",
  TangyVideoCaptureWidget
);
