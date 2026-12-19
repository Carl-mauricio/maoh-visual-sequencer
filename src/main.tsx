import { useEffect, useState, useRef } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowUpFromLine,
  AudioLines,
  CircleHelp,
  Crosshair,
  Image as ImageIcon,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Upload,
  Volume2,
  VolumeX,
  Infinity as InfinityIcon,
  X,
  SlidersHorizontal,
  Move,
  FolderOpen,
} from 'lucide-react'
import '@fontsource-variable/inter/index.css'
import './style.css'
import { defaults, clock, selectionError, timing, type Composition, type Selection } from './composition.ts'
import { demoAudio, readArt, readAudio, type AudioTrack, type Artwork } from './media.ts'
import { usePlayback } from './usePlayback.ts'
import { IconButton, Slider, NumberField } from './Controls.tsx'
import { Stage } from './Stage.tsx'
import { Trim } from './Trim.tsx'
import { ExportDialog, Modal } from './Export.tsx'

function MediaButton({
  art,
  audio,
  select,
}: {
  art?: Artwork
  audio?: AudioTrack
  select: (f: File) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const name = art?.name ?? audio?.name
  const demo = art?.demo || audio?.demo
  const label = art ? 'Import artwork' : 'Import WAV'
  return (
    <div className="media-row">
      <input
        hidden
        ref={input}
        type="file"
        aria-label={label}
        accept={art ? 'image/png,image/jpeg,.png,.jpg,.jpeg' : 'audio/wav,audio/x-wav,.wav'}
        onChange={(e) => {
          if (e.target.files?.[0]) select(e.target.files[0])
          e.target.value = ''
        }}
      />
      <button onClick={() => input.current?.click()} aria-label={label} title={label}>
        <span className="thumb">{art ? <img src={art.image.src} alt="" /> : <AudioLines />}</span>
        <span className="details">
          <strong title={name}>{name}</strong>
          <small>
            <span className="kind">{art ? 'Artwork' : 'Audio'} · </span>
            {demo && <span className="mobile-demo">{art ? 'Demo · PNG' : 'Demo · '}</span>}
            {art ? (
              <span className={demo ? 'kind' : ''}>
                {art.image.naturalWidth + ' × ' + art.image.naturalHeight}
              </span>
            ) : (
              clock(audio!.buffer.duration, 0)
            )}
          </small>
        </span>
        <Upload />
      </button>
    </div>
  )
}

function App() {
  const [art, setArt] = useState<Artwork>()
  const [audio, setAudio] = useState<AudioTrack>()
  const [loading, setLoading] = useState('Preparing demo…')
  const [error, report] = useState('')
  const [drag, setDrag] = useState(false)
  const [modal, show] = useState<'help' | 'export' | null>(null)
  const [pivot, setPivot] = useState(false)
  const [settings, configure] = useState(defaults)
  const [cut, trim] = useState<Selection>({ start: 0, duration: 30 })
  const playback = usePlayback(audio?.buffer, cut, report)
  const { rpm, turns } = timing(cut.duration, settings)
  const problem = audio ? selectionError(cut, audio.buffer.duration) : ''
  const change = (patch: Partial<Composition>) => configure((s) => ({ ...s, ...patch }))
  const close = () => show(null)

  useEffect(() => {
    readArt()
      .then((a) => {
        setArt(a)
        setAudio(demoAudio())
      })
      .catch((e) => report(e.message))
      .finally(() => setLoading(''))
  }, [])
  useEffect(
    () => () => {
      if (art && !art.demo) URL.revokeObjectURL(art.image.src)
    },
    [art],
  )

  async function load(files: File[]) {
    if (loading || modal || !files.length) return
    const images = files.filter((f) => /\.(png|jpe?g)$/i.test(f.name))
    const tracks = files.filter((f) => /\.wav$/i.test(f.name))
    if (images.length > 1 || tracks.length > 1 || images.length + tracks.length !== files.length) {
      report('Choose one PNG or JPEG and one WAV, or replace them separately.')
      return
    }
    playback.reset()
    setPivot(false)
    report('')
    setLoading('Reading media…')
    try {
      const track = tracks[0] && (await readAudio(tracks[0]))
      const artwork = images[0] && (await readArt(images[0]))
      if (track) setAudio(track)
      if (artwork) setArt(artwork)
    } catch (e) {
      report(e instanceof Error ? e.message : 'Could not load media.')
    } finally {
      setLoading('')
    }
  }

  if (!art || !audio)
    return (
      <div className="loading">
        {loading || error}
        {error && (
          <button className="secondary" onClick={() => location.reload()}>
            Reload
          </button>
        )}
      </div>
    )
  const unavailable = !!problem || !!loading
  const { playing, time, pause, muted, mute, seek, reset } = playback
  function toggle() {
    setPivot(false)
    if (playing) pause()
    else playback.play()
  }
  function dialog(name: 'help' | 'export') {
    pause()
    show(name)
    setPivot(false)
  }
  const position = (key: 'x' | 'y' | 'pivotX' | 'pivotY', label: string) => (
    <NumberField
      label={label}
      min={0}
      max={100}
      unit="%"
      value={settings[key]}
      change={(n) => change({ [key]: n })}
    />
  )
  return (
    <main
      onDragOver={(e) => {
        e.preventDefault()
        if (!modal && !loading) setDrag(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDrag(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setDrag(false)
        void load(Array.from(e.dataTransfer.files))
      }}
    >
      <header>
        <div className="brand">
          <strong>MAŌH</strong>
          <span>Visual Sequencer</span>
        </div>
        <div className="actions">
          <span className="privacy">
            <ShieldCheck />
            Local only
          </span>
          <IconButton label="Editor help" onClick={() => dialog('help')}>
            <CircleHelp />
          </IconButton>
          <button className="primary" disabled={unavailable} onClick={() => dialog('export')}>
            <ArrowUpFromLine />
            Export
          </button>
        </div>
      </header>
      <div className="workspace" inert={!!loading}>
        <Stage
          art={art.image}
          {...{ settings, rpm, time, change, pivot }}
          finish={() => setPivot(false)}
        >
          <div className="transport">
            <div className="time">
              <b>{clock(time, 2)}</b>
              <span>/</span>
              {clock(cut.duration, 2)}
            </div>
            <div className="playback">
              <IconButton label="Go to start" onClick={reset}>
                <SkipBack fill="currentColor" />
              </IconButton>
              <button
                aria-label={playing ? 'Pause' : 'Play'}
                className="play"
                disabled={unavailable}
                onClick={toggle}
              >
                {playing ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
              </button>
              <IconButton label="Go to end" disabled={unavailable} onClick={() => seek(cut.duration)}>
                <SkipForward fill="currentColor" />
              </IconButton>
            </div>
            <div className="sound">
              <span>30 FPS</span>
              <IconButton label={muted ? 'Unmute preview' : 'Mute preview'} onClick={mute}>
                {muted ? <VolumeX /> : <Volume2 />}
              </IconButton>
            </div>
          </div>
        </Stage>
        <aside>
          <section className="media">
            <div className="heading">
              <h2>
                <FolderOpen />
                Media
              </h2>
              {(art.demo || audio.demo) && (
                <span className="demo">
                  {art.demo && audio.demo ? 'Demo' : art.demo ? 'Demo artwork' : 'Demo audio'}
                </span>
              )}
            </div>
            <div className="sources">
              <MediaButton art={art} select={(f) => load([f])} />
              <MediaButton audio={audio} select={(f) => load([f])} />
            </div>
          </section>
          <section className="rotation">
            <div className="heading">
              <h2>
                <RotateCw />
                Rotation
              </h2>
              <div className="direction">
                <IconButton
                  label="Counterclockwise"
                  active={!settings.clockwise}
                  onClick={() => change({ clockwise: false })}
                >
                  <RotateCcw />
                </IconButton>
                <IconButton
                  label="Clockwise"
                  active={settings.clockwise}
                  onClick={() => change({ clockwise: true })}
                >
                  <RotateCw />
                </IconButton>
              </div>
            </div>
            <Slider
              label="Speed"
              value={settings.rpm}
              min={1}
              max={45}
              unit="RPM"
              change={(rpm) => change({ rpm })}
            />
            <button
              className="switch"
              role="switch"
              aria-checked={settings.loop}
              onClick={() => change({ loop: !settings.loop })}
            >
              Seamless Loop
              <span />
            </button>
            <div className="effective">
              {settings.loop ? <InfinityIcon /> : <RotateCw />} Effective {+rpm.toFixed(3)} RPM <i />{' '}
              {+turns.toFixed(2)} {turns === 1 ? 'rotation' : 'rotations'}
            </div>
            {settings.loop && (rpm > 45 || rpm < 1) && (
              <small className="error">Loop speed is outside 1–45 RPM.</small>
            )}
          </section>
          <section className="artwork">
            <div className="heading">
              <h2>
                <ImageIcon />
                Artwork
              </h2>
              <button
                className="reset"
                onClick={() => {
                  setPivot(false)
                  change({ size: 90, x: 50, y: 50, pivotX: 50, pivotY: 50 })
                }}
              >
                Reset
              </button>
            </div>
            <Slider
              label="Scale"
              value={settings.size}
              min={10}
              max={180}
              unit="%"
              change={(size) => change({ size })}
            />
            <div className="art-actions">
              <button
                className="secondary"
                aria-pressed={pivot}
                onClick={() => {
                  if (!pivot) document.querySelector('.monitor')?.scrollIntoView({ block: 'nearest' })
                  setPivot(!pivot)
                }}
              >
                <Crosshair />
                Rotation center
              </button>
              <button className="secondary" onClick={() => change({ x: 50, y: 50 })}>
                <Move />
                Center
              </button>
            </div>
            {pivot && (
              <div className="coordinates">
                X {position('pivotX', 'Pivot X')} Y {position('pivotY', 'Pivot Y')}
              </div>
            )}
          </section>
        </aside>
        <Trim
          buffer={audio.buffer}
          {...{ cut, time, seek, playing }}
          error={problem}
          update={(s) => {
            if (s.start !== cut.start || s.duration !== cut.duration) {
              playback.reselect(s)
              trim(s)
            }
          }}
        />
      </div>
      {loading && (
        <div className="veil busy" role="status">
          {loading}
        </div>
      )}
      {drag && (
        <div className="veil">
          <Upload />
          Drop artwork or WAV
        </div>
      )}
      {error && (
        <div className="toast" role="alert">
          {error}
          <IconButton label="Dismiss" onClick={() => report('')}>
            <X />
          </IconButton>
        </div>
      )}
      {modal === 'export' && <ExportDialog art={art.image} {...{ audio, cut, settings, close }} />}
      {modal === 'help' && (
        <Modal title="Visual Sequencer" close={close}>
          <h3>
            <Upload />
            Import media
          </h3>
          <p>
            Tap either media row to replace the demo artwork or sound. On desktop, drop one PNG or JPEG and
            one WAV directly into the editor. A transparent PNG keeps the shape of your label.
          </p>
          <h3>
            <SlidersHorizontal />
            Compose and trim
          </h3>
          <p>
            Drag the artwork in the preview. Choose Rotation center and tap the spindle hole, then Done. Set
            Start and Duration in seconds. Tap or drag the waveform to seek. Choose the aspect ratio
            above the preview. Seamless Loop adjusts only the rotation speed, never the sound.
          </p>
          <h3>
            <ShieldCheck />
            Local only
          </h3>
          <p>
            Nothing is uploaded. Download your MP4 before leaving. Closing or refreshing this page clears the
            session.
          </p>
        </Modal>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
