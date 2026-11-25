// The Photo size list for the Photo Capture widget. Sizes match tangy-photo-capture's presets
// (longest side). A question made before presets has max-size-in-kb, which is really the longest
// side in pixels; it is offered as "Current" and kept until another size is chosen.
const SIZES = [['small', 'Small (640 px)'], ['medium', 'Medium (1280 px)'], ['high', 'High (1920 px)']]

const set = (value) => value && value !== 'undefined' ? String(value) : ''

export function photoSizeOptions(photoSize, maxSizeInKb) {
  const legacy = !set(photoSize) && set(maxSizeInKb)
  const current = set(photoSize) || (legacy ? '' : 'small')
  const option = (value, text) => `<option value="${value}"${current === value ? ' selected' : ''}>${text}</option>`
  return [
    ...(legacy ? [option('', `Current: ${set(maxSizeInKb)} px`)] : []),
    ...SIZES.map(([value, text]) => option(value, text)),
  ].join('\n')
}

export function photoSizeAttributes({ photoSize, maxSizeInKb } = {}) {
  if (set(photoSize)) return `photo-size="${set(photoSize)}"`
  if (set(maxSizeInKb)) return `max-size-in-kb="${set(maxSizeInKb)}"`
  return ''
}
