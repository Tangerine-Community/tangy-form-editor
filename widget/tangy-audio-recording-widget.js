import "@polymer/paper-card/paper-card.js";
import "@polymer/paper-button/paper-button.js";
import "tangy-form/input/tangy-audio-recording.js";
import "tangy-form/input/tangy-checkbox.js";
import { TangyBaseWidget } from "../tangy-base-widget.js";
import { recordingLengthOptions, maxDurationAttribute } from "../recording-length-fields.js";

class TangyAudioRecordingWidget extends TangyBaseWidget {
  get claimElement() {
    return "tangy-audio-recording";
  }

  get defaultConfig() {
    return {
      ...this.defaultConfigCoreAttributes(),
      ...this.defaultConfigQuestionAttributes(),
      ...this.defaultConfigConditionalAttributes(),
      ...this.defaultConfigValidationAttributes(),
      ...this.defaultConfigAdvancedAttributes(),
      ...this.defaultConfigUnimplementedAttributes(),
      minDuration: 5 // Default value for new questions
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
      // Use the attribute if it exists, otherwise fall back to the default from config
      minDuration: element.hasAttribute("min-duration") ? element.getAttribute("min-duration") : '',
      maxDuration: element.getAttribute("max-duration") || '',
      background: element.hasAttribute("background")
    };
  }

  downcast(config) {
    const minDurationAttr = (config.minDuration !== '' && config.minDuration !== undefined) ? `min-duration="${config.minDuration}"` : '';

    return `
      <tangy-audio-recording 
        ${this.downcastCoreAttributes(config)}
        ${this.downcastQuestionAttributes(config)}
        ${this.downcastConditionalAttributes(config)}
        ${this.downcastValidationAttributes(config)}
        ${this.downcastAdvancedAttributes(config)}
        ${this.downcastUnimplementedAttributes(config)}
        ${minDurationAttr}
        ${maxDurationAttribute(config.maxDuration)}
        ${config.background ? 'background' : ''}
      >
      </tangy-audio-recording>
    `;
  }

  renderPrint(config) {
    return `
    <table>
      <tr><td><strong>Variable Name:</strong></td><td>${config.name}</td></tr>
      <tr><td><strong>Required:</strong></td><td>${config.required}</td></tr>
      <tr><td><strong>Min Duration:</strong></td><td>${config.minDuration}s</td></tr>
      <tr><td><strong>Max Length:</strong></td><td>${config.maxDuration ? `${config.maxDuration / 60} min` : 'Default'}</td></tr>
      <tr><td><strong>Background:</strong></td><td>${!!config.background}</td></tr>
      <tr><td><strong>Disabled:</strong></td><td>${config.disabled}</td></tr>
      <tr><td><strong>Hidden:</strong></td><td>${config.hidden}</td></tr>
    </table>
    <hr/>
    `;
  }

  renderInfo(config) {
    const icon = (this.shadowRoot.querySelector(
      "#icon"
    ).innerHTML = `<span class="header-text"><mwc-icon>settings_voice</mwc-icon><span>`);
    const name = (this.shadowRoot.querySelector(
      "#name"
    ).innerHTML = `<span class="header-text">${config.name}</span>`);
    return `${icon} ${name} ${this.downcast(config)}`;
  }

  renderEdit(config) {
    const action = config.name ? "Edit" : "Add";
    return `
      <h2>${action} Audio Recording</h2>
      
      <tangy-form id="tangy-audio-recording">
        <tangy-form-item>
          <template>
            <paper-tabs selected="0">
                <paper-tab>General</paper-tab>
                <paper-tab>Conditional Display</paper-tab>
                <paper-tab>Validation</paper-tab>
                <paper-tab>Advanced</paper-tab>
            </paper-tabs>
            <iron-pages selected="0">
                <div>
                  ${this.renderEditCoreAttributes(config)}
                  ${this.renderEditQuestionAttributes(config)}
                  <tangy-input 
                    name="minDuration" 
                    label="Minimum Duration (seconds)" 
                    value="${config.minDuration}" 
                    type="number">
                  </tangy-input>
                  <tangy-select name="maxDuration" label="Max length"
                    hint-text="The max length sets the quality. The recording stops by itself at this length."
                    value="${config.maxDuration || ''}">
                    ${recordingLengthOptions('audio', config.maxDuration)}
                  </tangy-select>
                  <tangy-checkbox name="background" ${config.background ? 'value="on"' : ''}
                    hint-text="Records automatically, with no buttons, from the section that holds this question until the form is submitted or closed, or until a later section starts its own background recording. A resumed form records a new part.">Record in the background</tangy-checkbox>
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
    const minDurInput = formEl.querySelector('tangy-input[name="minDuration"]').value;

    return {
      ...this.onSubmitCoreAttributes(config, formEl),
      ...this.onSubmitQuestionAttributes(config, formEl),
      ...this.onSubmitConditionalAttributes(config, formEl),
      ...this.onSubmitValidationAttributes(config, formEl),
      ...this.onSubmitAdvancedAttributes(config, formEl),
      ...this.onSubmitUnimplementedAttributes(config, formEl),
      minDuration: (minDurInput !== '' && !isNaN(minDurInput)) ? parseInt(minDurInput) : '',
      maxDuration: formEl.querySelector('tangy-select[name="maxDuration"]').value || '',
      background: formEl.values['background'] === 'on'
    };
  }
}

window.customElements.define("tangy-audio-recording-widget", TangyAudioRecordingWidget);
window.tangyFormEditorWidgets.define(
  "tangy-audio-recording-widget",
  "tangy-audio-recording",
  TangyAudioRecordingWidget
);