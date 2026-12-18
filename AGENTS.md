# Working on MAŌH Visual Sequencer

Read PROJECT_SPEC.md and ROADMAP.md before editing. Stay within the approved phase. Stop after each phase for review. Keep the repository private. Obtain approval before moving phases, deploying externally or merging.

- Use Node 24, npm ci, npm run dev. Run npm test and npm run build after changes. Run npm run test:browser against the fresh dist build for UI or encoding changes. README.md lists Python and media test dependencies.
- React state lives in src/main.tsx. Keep media decoding in media.ts, clock handling in usePlayback.ts, preview interaction in Stage.tsx and excerpt display in Trim.tsx.
- Keep layout and timestamp math in composition.ts shared between preview and export. Calculate angles directly from time. Use actual encoded frame duration and never emit the endpoint.
- capabilities.ts probes the local codecs. export.ts handles audio blocks, video backpressure and MP4 muxing. Export.tsx owns progress, cancellation and blob URL lifetime. Avoid retaining buffers or running concurrent exports.
- Preserve audio tempo, original artwork and the selected audio bounds. Do not silently downgrade settings. A download alone never proves success. Check tracks, counts, timing and decoded pixels and samples independently.
- All processing must stay on the device. Never upload media, metadata, filenames, outputs or project state. No analytics, cloud processing or third-party runtime requests. Use generated fixtures only.
- Preserve working behavior and add regression coverage. Check small touch viewports and document physical-device results separately. Update ROADMAP.md and verification notes before handing off a phase.
