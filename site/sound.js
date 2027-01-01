// Blood owns two playback clocks. A mouth tap can run over the final
// ambience or on its own when the user pauses on the last pose.
const river = { url: 'river.mp3?rev=5', loopStart: 4, loopEnd: 24 }
const story = { url: 'ravine.mp3?rev=7', loopStart: 30, loopEnd: 42 }
const reactions = ['gape', 'snarl', 'wail'].map(name => ({ url: name + '.mp3?rev=7' }))
let take = 0
let reaction
let context

function stop(track) {
  if (!track.playing) return
  const now = context.currentTime
  const { gain, source } = track.playing
  gain.cancelScheduledValues(now)
  gain.setTargetAtTime(0, now, 0.009)
  source.stop(now + 0.06)
  track.playing = null
}

function silence() {
  stop(story)
  stop(river)
  if (reaction) stop(reaction)
}

async function load(track) {
  if (track.buffer || track.loading) return
  track.loading = true
  try {
    const response = await fetch(track.url)
    if (!response.ok) throw new Error(response.statusText)
    track.buffer = await context.decodeAudioData(await response.arrayBuffer())
    sync()
  } catch (error) {
    console.error('Unable to load ' + track.url, error)
    const state = document.querySelector('#controls')?.dataset.audio
    if ((track === river && state === 'river') || (track === story && Number.isFinite(Number(state)))) {
      document.querySelector('#sound').click()
    }
  } finally {
    track.loading = false
  }
}

function start(track, offset, now, speed) {
  const source = context.createBufferSource()
  source.buffer = track.buffer
  if (track.loopEnd) {
    source.loop = true
    source.loopStart = track.loopStart
    source.loopEnd = track.loopEnd
  }
  const output = context.createGain()
  output.gain.value = 0
  source.connect(output).connect(context.destination)
  source.playbackRate.value = speed
  source.start(now, offset)
  track.playing = { source, gain: output.gain, last: now, position: offset, offset, speed, trim: 0 }
}

function follow(track, offset, idle = false, volume = 1) {
  if (!track.buffer) return load(track)
  const now = context.currentTime
  const voice = track.playing
  let speed = 1
  let slow = false
  if (voice && !idle) {
    // The renderer caps long frames at 80 ms. Learn its effective speed
    // from the displayed clock and correct small discrepancies smoothly.
    const dt = now - voice.last
    voice.position += dt * voice.source.playbackRate.value
    const drift = offset - voice.position
    // A single late frame is common during a seek or asset decode.
    // Follow sustained slowdown, keeping isolated hitches from bending
    // the sung vowel or the octaves of the Shepard rise.
    slow = dt > 0.09 && offset > voice.offset
    if (slow && voice.slow) {
      speed = Math.max(0.2, Math.min(1, (offset - voice.offset) / dt))
    } else {
      speed = voice.speed + 0.35 * (1 - voice.speed)
    }
    if (offset < voice.offset || Math.abs(drift) > 0.06) {
      stop(track)
    } else {
      voice.speed = speed
      // Reject frame-to-frame clock jitter without stepping the pitch.
      const target = Math.max(-0.025, Math.min(0.025, drift))
      voice.trim += (target - voice.trim) * (1 - Math.exp(-dt / 0.1))
      voice.source.playbackRate.value = speed + voice.trim
      voice.last = now
      voice.offset = offset
    }
  }
  if (!track.playing) start(track, offset, now, speed)
  track.playing.slow = slow
  const { gain, source } = track.playing
  if (idle) source.playbackRate.value = 1
  // A blocked render thread mustn't play the next splash over a frozen frame.
  gain.cancelScheduledValues(now)
  gain.setTargetAtTime(volume, now, 0.012)
  if (!idle) gain.setTargetAtTime(0, now + 0.19, 0.025)
}

function sync() {
  if (!context) return
  const state = document.querySelector('#controls')?.dataset
  if (!state || state.audio === 'off' || document.hidden) return silence()
  const time = Number(state.audio)
  const jaw = Number(state.gape)
  const biting = Number.isFinite(jaw)
  if (state.audio === 'river') follow(river, 0, true)
  else stop(river)
  if (Number.isFinite(time)) {
    const idle = time >= Number(document.querySelector('#scrub').max)
    follow(story, time, idle, biting ? 0.52 : 1)
  } else stop(story)
  if (biting) {
    if (!reaction) {
      reaction = reactions[take]
      take = (take + 1) % reactions.length
    }
    follow(reaction, jaw)
  } else if (reaction) {
    stop(reaction)
    reaction = null
  }
}

// Unlock on the enabling gesture. Preload the short reactions so even
// the first mouth tap can start immediately.
document.addEventListener('click', event => {
  if (!event.target.closest('#sound[aria-pressed="false"]')) return
  context ??= new AudioContext()
  context.resume()
  reactions.forEach(load)
}, true)
new MutationObserver(sync).observe(document.querySelector('[data-bw-island]'), {
  subtree: true, attributes: true, attributeFilter: ['data-audio', 'data-gape']
})
document.addEventListener('visibilitychange', sync)
window.addEventListener('pagehide', silence)
window.addEventListener('pageshow', sync)
