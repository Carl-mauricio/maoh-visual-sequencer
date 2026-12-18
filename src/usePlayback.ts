import { useEffect, useRef, useState } from 'react'
import { clamp, type Selection } from './composition.ts'

// Only the Web Audio clock advances the preview. UI frame drops cannot change tempo.
export function usePlayback(buffer: AudioBuffer | undefined, cut: Selection, report: (s: string) => void) {
  const context = useRef<AudioContext | null>(null)
  const current = useRef<{ node: AudioBufferSourceNode; zero: number } | null>(null)
  const animation = useRef(0)
  const [playing, setPlaying] = useState(false)
  const [time, setTime] = useState(0)
  const [muted, setMuted] = useState(false)
  const gain = useRef<GainNode | null>(null)

  function pause() {
    cancelAnimationFrame(animation.current)
    if (current.current) {
      const { node, zero } = current.current
      current.current = null
      node.onended = null
      node.stop()
      node.disconnect()
      setTime(clamp(node.context.currentTime - zero, 0, cut.duration))
    }
    setPlaying(false)
  }

  function play(position = time) {
    if (!buffer) return
    pause()
    try {
      const ctx = (context.current ??= new AudioContext())
      if (!gain.current) {
        gain.current = ctx.createGain()
        gain.current.connect(ctx.destination)
      }
      gain.current.gain.value = muted ? 0 : 1
      const node = ctx.createBufferSource()
      node.buffer = buffer
      node.connect(gain.current)
      const offset = position >= cut.duration ? 0 : position
      const when = ctx.currentTime
      node.start(when, cut.start + offset, cut.duration - offset)
      current.current = { node, zero: when - offset }
      setPlaying(true)
      node.onended = () => {
        if (current.current?.node !== node) return
        pause()
        setTime(cut.duration)
      }
      function tick() {
        const run = current.current
        if (!run || run.node !== node) return
        setTime(clamp(node.context.currentTime - run.zero, 0, cut.duration))
        animation.current = requestAnimationFrame(tick)
      }
      tick()
      ctx.resume().catch(() => {
        if (current.current?.node === node) {
          pause()
          report('Cannot start audio. Tap play again.')
        }
      })
    } catch {
      pause()
      report('This browser could not play the clip. Check audio permissions.')
    }
  }

  function seek(t: number) {
    if (playing && t < cut.duration) play(t)
    else {
      pause()
      setTime(t)
    }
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
      }
      void context.current?.close()
    },
    [],
  )
  return {
    time,
    playing,
    muted,
    mute,
    seek,
    play,
    pause,
    reset() {
      pause()
      setTime(0)
    },
  }
}
