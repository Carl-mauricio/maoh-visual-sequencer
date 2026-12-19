import { useEffect, useRef, useState } from 'react'
import { Check, Download, X, ArrowUpFromLine } from 'lucide-react'
import { detect, type Capabilities } from './capabilities.ts'
import { clock, heights, WIDTH, FPS, timing, type Composition, type Selection } from './composition.ts'
import { IconButton } from './Controls.tsx'
import type { AudioTrack } from './media.ts'

export function Modal({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: React.ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current!.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
    >
      <div className="dialog-head">
        <h2>{title}</h2>
        <IconButton label="Close" onClick={close}>
          <X />
        </IconButton>
      </div>
      {children}
    </dialog>
  )
}

type Props = {
  art: HTMLImageElement
  audio: AudioTrack
  cut: Selection
  settings: Composition
  close: () => void
}

export function ExportDialog({ art, audio, cut, settings, close }: Props) {
  const [caps, setCaps] = useState<Capabilities>()
  const [error, setError] = useState('')
  const [progress, setProgress] = useState<number>()
  const [url, setUrl] = useState('')
  const controller = useRef<AbortController | null>(null)
  const { frames, duration, rpm } = timing(cut.duration, settings)
  const name = '01_MAOH_' + audio.name.replace(/\.wav$/i, '').replace(/[^\p{L}\p{N}_-]/gu, '_') + '.mp4'
  useEffect(() => {
    detect(audio.buffer.numberOfChannels, settings.format)
      .then(setCaps)
      .catch((e) => setError(e.message))
    return () => controller.current?.abort()
  }, [audio, settings.format])
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )

  async function start() {
    if (!caps || controller.current) return
    const job = (controller.current = new AbortController())
    setProgress(0)
    setError('')
    try {
      const { render } = await import('./export.ts')
      const file = await render(art, audio.buffer, cut, settings, caps, job.signal, setProgress)
      if (!job.signal.aborted) setUrl(URL.createObjectURL(file))
    } catch (e) {
      if (!job.signal.aborted)
        setError(
          'Export failed. Try a shorter excerpt or another browser. ' + (e instanceof Error ? e.message : ''),
        )
    } finally {
      controller.current = null
      setProgress(undefined)
    }
  }
  return (
    <Modal title={url ? 'Video ready' : 'Export video'} close={close}>
      <dl>
        <dt>MP4 · H.264</dt>
        <dd>{WIDTH} × {heights[settings.format]} · {FPS} fps</dd>
        <dt>Video</dt>
        <dd>
          {clock(duration)} · {frames} frames
        </dd>
        <dt>Rotation</dt>
        <dd>{+rpm.toFixed(3)} RPM</dd>
        <dt>Audio</dt>
        <dd>{clock(cut.duration)} · 48 kHz</dd>
        <dt>AAC-LC</dt>
        <dd>
          {caps
            ? (caps.native ? 'Native' : 'Local software') + ' · ' + caps.bitrate / 1000 + ' kbps target'
            : error
              ? 'Unavailable'
              : 'Checking…'}
        </dd>
      </dl>
      {duration > cut.duration + 1e-8 && (
        <p>
          Video rounds up to the next frame. Audio ends {((duration - cut.duration) * 1000).toFixed(2)} ms
          earlier.
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {url ? (
        <>
          <p className="success">
            <Check />
            {name}
          </p>
          <a className="primary" href={url} download={name}>
            <Download />
            Download MP4
          </a>
        </>
      ) : (
        <>
          {cut.duration > 60 && (
            <p className="error">Long clips can exceed phone memory. Try a short test first.</p>
          )}
          <p>Keep this tab open and your screen awake. Rendering happens on this device.</p>
          {progress !== undefined ? (
            <>
              <label>
                Rendering MP4 · {Math.floor(progress * 100)}%<progress value={progress} max="1" />
              </label>
              <button className="secondary" onClick={close}>
                Cancel export
              </button>
            </>
          ) : (
            <button className="primary" onClick={start} disabled={!caps}>
              <ArrowUpFromLine />
              Export MP4
            </button>
          )}
        </>
      )}
    </Modal>
  )
}
