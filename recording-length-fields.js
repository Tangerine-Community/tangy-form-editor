import { RECORDING_TIERS, VIDEO_AUDIO_BITS_PER_SECOND } from 'tangy-form/util/recording-tiers.js'

// The Max length list for the audio and video widgets. The length picks the quality
// (tangy-form util/recording-tiers.js), so each option says what it records and its largest file.

const kbps = (bits) => bits >= 1000000 ? `${bits / 1000000} Mbps` : `${bits / 1000} kbps`

function label(kind, tier) {
  const minutes = tier.maxSeconds / 60
  if (kind === 'video') {
    const mb = Math.round((tier.videoBitsPerSecond + VIDEO_AUDIO_BITS_PER_SECOND) * tier.maxSeconds / 8 / 1e6)
    return `${minutes} minutes: ${tier.videoHeight}p, ${kbps(tier.videoBitsPerSecond)}, up to ~${mb} MB`
  }
  const mb = (tier.audioBitsPerSecond * tier.maxSeconds / 8 / 1e6).toFixed(1)
  return `${minutes} minutes: ${kbps(tier.audioBitsPerSecond)} (${tier.audioKHz} kHz), up to ${mb} MB`
}

export function recordingLengthOptions(kind, selected) {
  const current = String(selected == null ? '' : selected)
  const option = (value, text) => `<option value="${value}"${current === value ? ' selected' : ''}>${text}</option>`
  return [
    option('', kind === 'video' ? 'Default: 5 minutes' : 'Default: 5 minutes, or 60 with background'),
    ...RECORDING_TIERS.map(tier => option(String(tier.maxSeconds), label(kind, tier))),
  ].join('\n')
}

export function maxDurationAttribute(value) {
  return value && value !== 'undefined' ? `max-duration="${value}"` : ''
}
