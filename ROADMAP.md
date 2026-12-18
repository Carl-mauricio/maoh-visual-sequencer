# Development roadmap

The complete requirements are in [PROJECT_SPEC.md](PROJECT_SPEC.md). The target for phases 1–5 is December 19, 2026. Each phase requires approval after the preceding review. No automatic advancement.

## 1 · Functional core — implemented, ready for review

**Dependency** — Existing private repository with Node, React, TypeScript and Vite.

- One PNG/JPEG and one WAV, artwork drag, scaling, spindle selection and rotation controls.
- Millisecond start and duration, synchronized playback, calculated loop speed and fixed 4:5 output at 30 fps.
- Local H.264/AAC MP4, capability detection, progress, cancellation, download and static test build.

**Acceptance** — Import a real image and WAV, observe rotation about the corrected pivot, change duration and check effective speed. Confirm that the chosen excerpt and rotating image export together with the expected composition and timing. Prepare iPhone testing.

**Evidence** — Automated Chromium imports, playback, decoded video and audio tests passed. See [verification](VERIFICATION.md) for results, limits and manual checks. Production files are built locally. No external deployment or merge.

**Open items** — Physical iPhone and macOS Safari results are unknown. This Cloud instance initially provided only SSH. Enabling a private HTTPS preview requires an environment change by the owner, or use the Mac procedure in README.md. Approval for Phase 2 is pending.

## 2 · Timeline and BPM editor — deferred

**Dependency** — Approved Phase 1, verified shared timebase and exporter.

Add a source waveform with draggable selection and playhead, zoom, touch tools, manual BPM, downbeat, bar durations, beat/bar snapping and continuous excerpt playback. The Phase 1 level display is read-only.

**Acceptance** — Scrub and trim precisely in seconds or musical bars. Preserve tempo, calculate loop speed from frame-quantized duration and repeat the Phase 1 export checks.

## 3 · Composition tools — deferred

**Dependency** — Approved Phase 2 and stable shared canvas rendering.

Support square, portrait, vertical and landscape output, background colors, crop and zoom, global placement and scaling. Basic text is optional if time allows.

**Acceptance** — Compare preview and export across all formats. Keep correct proportions, pivot, colors and texture. Guides stay out of video.

## 4 · Batch processing — deferred

**Dependency** — Approved Phase 3 and a single-export path with reliable cleanup.

Support 20 pairs, pairing corrections, reordering, shared settings and per-track overrides. Add sequential jobs, progress, retry, cancellation, individual downloads and supported native sharing.

**Acceptance** — Export ten distinct clips in one session, each with its own start, duration and pivot. Keep successful jobs after a failure. Check peak memory and cleanup on device.

## 5 · Deployment and iPhone optimization — deferred

**Dependency** — Approved Phase 4, hosting authorization and physical iPhone access.

Optimize memory and iOS interaction. Add icons, manifest, standalone mode, offline caching and safe service worker updates. Configure approved HTTPS hosting and run regressions.

**Acceptance** — Install through Safari on a physical iPhone. Verify offline startup and rendering, download and playback of real files. Complete the intended Instagram preview workflow.

## 6 · Projects, presets and advanced tools — deferred until after MVP

**Dependency** — Accepted MVP and user approval.

Add IndexedDB configuration autosave, project management, reusable presets, JSON interchange, missing-file reconnection, richer typography, undo, gestures, formats and browser coverage.

**Acceptance** — Reopen and round-trip settings, pairings and order without including media in JSON. Reconnect missing files and verify undo and preset behavior without regressing export.
