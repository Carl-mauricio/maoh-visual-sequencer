import { useEffect, useRef, useState } from 'react'
import { clamp, selectionError, type Selection } from './composition.ts'

type Run = {
  node: AudioBufferSourceNode
  zero: number
  duration: number
}

// Only the Web Audio clock advances the preview. UI frame drops cannot change tempo.
export function usePlayback(buffer: AudioBuffer | undefined, cut: Selection, report: (s: string) => void) {
  const context = useRef<AudioContext | null>(null)
  const current = useRef<Run | null>(null)
  const animation = useRef(0)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [muted, setMuted] = useState(false)
  const gain = useRef<GainNode | null>(null)

  function pause() {
    cancelAnimationFrame(animation.current)
    const run = current.current
    if (!run) return time
    const { node, zero, duration } = run
    current.current = null
    node.context.onstatechange = null
    node.onended = null
    node.stop()
    node.disconnect()
    const position = clamp(node.context.currentTime - zero, 0, duration)
    setTime(position)
    setPlaying(false)
    return position
  }

  function startSource(position: number, selection: Selection) {
    if (!buffer || selectionError(selection, buffer.duration)) return
    try {
      if (!context.current || context.current.state === 'closed') {
        context.current = new AudioContext()
        gain.current = null
      }
      const ctx = context.current
      // Request resumption directly in the user gesture, before scheduling audio.
      const resuming = ctx.state !== 'running' ? ctx.resume() : undefined
      if (!gain.current) {
        gain.current = ctx.createGain()
        gain.current.connect(ctx.destination)
      }
      gain.current.gain.value = muted ? 0 : 1
      const node = ctx.createBufferSource()
      node.buffer = buffer
      node.connect(gain.current)
      const { start, duration } = selection
      const when = ctx.currentTime
      node.start(when, start + position, duration - position)
      const run = { node, zero: when - position, duration }
      current.current = run
      node.onended = () => {
        if (current.current !== run) return
        pause()
        setTime(duration)
      }
      function failed() {
        if (current.current !== run) return
        pause()
        report('Cannot start audio. Tap play again.')
      }
      resuming?.catch(failed)
      // Safari can interrupt the context without ending the one-shot source.
      ctx.onstatechange = () => {
        if (current.current === run && ctx.state !== 'running') pause()
      }
      let lastClock = when
      let lastAdvance = performance.now()
      function tick() {
        if (current.current !== run) return
        const now = ctx.currentTime
        if (now > lastClock) {
          lastAdvance = performance.now()
          lastClock = now
          setPlaying(true)
        } else if (performance.now() - lastAdvance > 1500) {
          // A resume promise can stay pending, or the clock can stall while "running".
          failed()
          context.current = null
          void ctx.close().catch(() => {})
          return
        }
        setTime(clamp(now - run.zero, 0, duration))
        animation.current = requestAnimationFrame(tick)
      }
      tick()
    } catch {
      pause()
      report('This browser could not play the clip. Check audio permissions.')
    }
  }

  function seek(t: number | undefined, resume = !!current.current, selection = cut) {
    const previous = pause()
    const position = clamp(t ?? previous, 0, selection.duration)
    setTime(position)
    if (resume && position < selection.duration) startSource(position, selection)
  }

  function reselect(next: Selection) {
    seek(undefined, !!current.current, next)
  }

  function mute() {
    if (gain.current) gain.current.gain.value = muted ? 1 : 0
    setMuted(!muted)
  }

  useEffect(
    () => () => {
      cancelAnimationFrame(animation.current)
      if (current.current) {
        current.current.node.onended = null
        current.current.node.stop()
        current.current.node.disconnect()
        current.current = null
      }
      if (context.current) {
        context.current.onstatechange = null
        void context.current.close()
      }
    },
    [],
  )
  return {
    time,
    playing,
    muted,
    mute,
    seek,
    play() {
      if (!current.current) startSource(time >= cut.duration ? 0 : time, cut)
    },
    pause,
    reselect,
    reset() {
      seek(0, false)
    },
  }
}
