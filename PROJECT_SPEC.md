# MAŌH Visual Sequencer — Complete Development Brief

## 1. Project Vision

Build a fully functional, mobile-first Progressive Web App (PWA) called **MAŌH Visual Sequencer**, optimized for iPhone 16 Pro Max and macOS.

I am an electronic music producer and DJ. I want to efficiently create professional music preview videos using my individual vinyl label artworks and unreleased tracks.

The primary use case is creating multiple individual Instagram-ready videos in which a vinyl label rotates continuously while a selected excerpt of a track plays.

The application should feel like a specialized, minimal version of CapCut, tailored specifically to my content creation workflow.

The main objectives are:

- Efficient mobile content creation.
- Intuitive video editing.
- Precise audio and visual synchronization.
- Seamless visual loops.
- BPM-based audio selection.
- High-quality video and audio export.
- Batch processing of multiple videos.
- Reusable visual presets.
- Completely local media processing.
- No recurring operating costs.
- Independence from traditional video editing software and paid video generation services.

The architecture should allow additional creative tools to be integrated in the future, eventually forming a broader MAŌH Creative Suite.

However, only implement the Visual Sequencer at this stage.

## 2. Current Project Environment

The GitHub repository and Codex cloud environment have already been created and configured.

Repository: Carl-mauricio/maoh-visual-sequencer

Default branch: main

The repository has been initialized with a README.md file.

The cloud environment has been prepared for React, TypeScript and Vite. No application has been implemented yet.

Use the existing repository and cloud environment.

Initialize the application inside the repository.

My goal is to have a usable MVP by December 19, 2026.

Prioritize functional reliability and development efficiency over unnecessary complexity.

## 3. Media Import and Management

Support the following image formats:

- PNG
- JPG / JPEG
- WebP
- HEIC where supported

Support the following audio formats:

- WAV
- MP3
- AIFF where supported
- M4A
- FLAC where supported

Requirements:

- Support native iOS Files and Photos pickers.
- Allow drag-and-drop on desktop.
- Allow importing multiple images and audio files.
- Pair each artwork with an individual audio track.
- Support at least 20 image/audio pairs per project.
- Allow manual reordering of tracks.
- Allow replacing images or audio files without losing their individual settings.
- Allow duplicating and deleting track configurations.
- Display artwork thumbnails, filenames and audio durations.
- Suggest automatic pairing when image and audio filenames match.
- Allow manual correction of all pairings.

Do not modify the original source files.

For Phase 1, reliable PNG/JPEG and WAV import is sufficient. Additional formats can be implemented later.

## 4. CapCut-Inspired Editing Experience

Create an intuitive, touch-friendly video editor inspired by mobile applications such as CapCut.

Do not copy CapCut's branding or visual identity.

The editor should include:

- A large live video preview.
- A prominent export button in the top-right corner.
- Playback and pause controls.
- Current playback time and total duration.
- Fullscreen preview.
- An interactive timeline with time markers.
- A draggable playhead.
- A visual artwork track containing repeating thumbnails.
- An audio track displaying the actual audio waveform.
- Draggable audio trim handles.
- Horizontal timeline scrolling.
- Pinch-to-zoom timeline navigation.
- Precise audio and video scrubbing.
- Undo and redo functionality.
- Context-sensitive editing controls.
- A bottom editing toolbar.

Suggested bottom toolbar:

- Trim
- Rotation
- Loop
- Canvas
- Text
- Audio

Selecting a tool should open its relevant editing controls without leaving the main editor.

The artwork animation, audio playback, timeline and playhead must remain synchronized.

Allow users to scrub through the complete source audio and select their preferred excerpt.

The exported timeline should start at zero, even when the selected audio excerpt starts several minutes into the original track.

The application does not need complex multi-track video editing, transitions or general-purpose video production.

Prioritize a polished and efficient experience for the specific vinyl preview workflow.

For the initial MVP, a simplified but functional timeline is acceptable. Advanced gestures and undo/redo can follow later.

## 5. Vinyl Animation

The main visual element is a rotating vinyl label image.

Requirements:

- Smooth, continuous linear rotation.
- Clockwise rotation by default.
- Optional counterclockwise rotation.
- Adjustable requested rotation speed from 1 to 45 RPM.
- Default rotation speed: 10 RPM.
- Adjustable initial rotation angle.
- Adjustable artwork size.
- Adjustable artwork position.
- Adjustable rotation center.
- Interactive center-point correction tool.
- Optional circular cropping.
- Manual circular crop positioning and diameter adjustment.
- Optional image zoom within the circular crop.

The user must be able to precisely align the rotation center with the spindle hole of the vinyl label.

This is especially important because some generated artworks may have slightly off-center spindle holes.

The artwork should rotate independently while the background and any text overlays remain stationary.

Preserve:

- Original image colors.
- Original surface textures.
- Original image proportions.
- Original artistic characteristics.

Do not automatically apply filters, artificial aging, grain, sharpening or color adjustments.

Do not generate artificial vinyl grooves or additional record elements.

The imported artwork is the final visual asset.

Use mathematically deterministic rotation based on elapsed time and frame timestamps.

Do not incrementally accumulate rotation angles, as this can cause timing drift.

## 6. Seamless Visual Loop

Implement an optional feature called **Seamless Loop**.

When enabled, automatically adjust the rotation speed according to the final video duration so that the vinyl completes an exact integer number of rotations.

The resulting video should loop without a visible jump in the artwork's orientation.

### Automatic calculation

Calculate the desired number of rotations:

desiredRotations = requestedRPM × videoDuration / 60

Round this value to the nearest positive integer:

fullRotations = max(1, round(desiredRotations))

Calculate the effective rotation speed:

effectiveRPM = fullRotations × 60 / videoDuration

Use the actual encoded video duration, derived from the total frame count and frame rate, for the final calculation.

### Example

For a 25-second video with a requested rotation speed of 10 RPM:

- Desired rotations: 4.1667
- Full rotations: 4
- Effective rotation speed: 9.6 RPM
- Result: seamless visual loop

### User controls

Provide:

- Seamless Loop on/off toggle.
- Requested RPM.
- Automatically calculated effective RPM.
- Number of completed rotations.
- Optional manual integer rotation count.
- Seamless loop status indicator.
- Continuous loop preview.

When Seamless Loop is disabled, restore the original requested RPM.

Automatically recalculate the effective RPM whenever:

- Video duration changes.
- Frame rate changes.
- Requested rotation speed changes.
- Manual rotation count changes.
- BPM-based duration changes.

Keep the effective RPM as close as possible to the requested RPM.

If the required effective RPM falls outside the normal rotation speed range, display a warning rather than silently clamping it and breaking the seamless loop.

Allow global Seamless Loop settings and individual track overrides.

### Frame accuracy

For a video containing N frames, render frames at timestamps from 0 to (N-1)/FPS.

The theoretical frame at the exact end of the video should match the initial orientation but must not be encoded as an additional duplicate frame.

Avoid:

- Duplicate endpoint frames.
- Frozen frames.
- Black frames between loops.
- Rotation discontinuities.
- Timing drift.

Use identical rotation calculations for the live preview and the exported video.

Enable Seamless Loop by default in the initial MAŌH preset, while allowing it to be disabled at any time.

The seamless loop feature applies to visual rotation. It must not automatically modify the audio.

## 7. Audio Editing

Provide a functional, precise audio editor.

Requirements:

- Display the actual waveform of the imported audio file.
- Allow playback of the complete source track.
- Allow selection of individual audio excerpts.
- Provide draggable start and end handles.
- Allow precise timestamp input.
- Support millisecond-level timestamp display.
- Allow custom clip durations.
- Default clip duration: 30 seconds.
- Allow adjusting the start position while preserving the selected duration.
- Provide loop playback of the selected excerpt.
- Allow optional fade-in and fade-out.
- Allow manual volume adjustment.
- Display peak levels where practical.
- Warn about potential clipping.

Do not apply automatic:

- Normalization.
- Compression.
- Limiting.
- Equalization.
- Time stretching.
- Pitch shifting.

These operations must not alter my original music.

Preserve the highest practical audio quality.

Never silently repeat, stretch or truncate audio beyond the user's selected settings.

If the source audio is shorter than the requested excerpt, display a clear warning and allow the user to correct the selection.

## 8. BPM-Based Audio Selection

Implement an optional BPM-based editing mode specifically designed for electronic music.

Allow manual BPM input, including decimal values.

Default time signature: 4/4.

Provide bar-based duration presets:

- 1 bar
- 2 bars
- 4 bars
- 8 bars
- 16 bars
- 24 bars
- 32 bars
- 64 bars
- Custom number of bars

Calculate the duration using:

durationInSeconds = numberOfBars × beatsPerBar × 60 / BPM

Allow users to:

- Manually specify the first downbeat.
- Adjust the beat grid.
- Snap the selection start to a beat or bar.
- Snap the selection end to a beat or bar.
- Move the selected excerpt by whole beats or bars.
- Preview the excerpt continuously.

For example, 16 bars at 140 BPM in 4/4 correspond to approximately 27.4286 seconds.

When Seamless Loop is enabled, automatically calculate the effective rotation speed based on the final video duration.

Handle the small difference between musical duration and frame-quantized video duration explicitly and consistently.

Preserve the original audio tempo.

Do not automatically time-stretch the audio to match the video frame count.

Automatic BPM detection is not required in the initial version.

Clearly distinguish between:

- Seamless visual loop.
- BPM-aligned audio selection.
- Musically seamless audio loop.

Selecting a whole number of bars does not guarantee that the audio itself will loop seamlessly.

Audio fades must remain optional and independent of the visual loop function.

## 9. Canvas and Video Composition

Support the following output formats:

- 1:1 — 1080 × 1080
- 4:5 — 1080 × 1350
- 9:16 — 1080 × 1920
- 16:9 — 1920 × 1080

Default aspect ratio: 4:5.

Allow:

- Custom output resolution within supported limits.
- Custom background color.
- Pure black background by default.
- Adjustable artwork diameter.
- Adjustable artwork position.
- Interactive artwork positioning.
- Horizontal and vertical centering controls.
- Pinch-to-zoom artwork scaling.
- Reset to default positioning.

The editor should show an accurate preview of the exported canvas.

The artwork must not be stretched or distorted.

Changing the aspect ratio should preserve the artwork proportions and maintain the selected rotation center.

Provide optional composition guides and alignment guides. These must never appear in the exported video.

## 10. Typography and Text Overlays

Support optional stationary text overlays.

Possible overlays:

- Artist name.
- Track title.
- Release title.
- Track numbering, e.g. 01/10.
- Custom text.

Allow adjustment of:

- Font family.
- Font weight.
- Font size.
- Font color.
- Letter spacing.
- Opacity.
- Horizontal alignment.
- Vertical alignment.
- Position.

Allow multiple independent text elements where practical.

All text must remain stationary while the vinyl rotates.

Text overlays should be disabled by default.

Use locally bundled or appropriately licensed fonts.

Avoid external font requests when the app is used offline.

Advanced typography is not required for the initial MVP.

## 11. Batch Editing and Export Workflow

Batch processing is one of the most important features of the application.

The ideal workflow is:

1. Import ten vinyl label artworks.
2. Import ten WAV files.
3. Pair each artwork with its corresponding track.
4. Select an individual audio excerpt for each track.
5. Configure the overall visual appearance once.
6. Apply global settings to all tracks.
7. Make individual adjustments where necessary.
8. Export ten separate MP4 videos automatically.

Do not combine all tracks into one video.

Allow global settings for:

- Aspect ratio.
- Resolution.
- Video duration.
- Requested rotation speed.
- Seamless Loop.
- Rotation direction.
- Background color.
- Artwork size.
- Artwork position.
- Typography.
- Frame rate.
- Export quality.
- Audio fades.

Allow individual overrides for every track.

Each track may have a different duration, BPM, rotation center and effective RPM.

Provide a batch overview displaying:

- Artwork thumbnail.
- Track name.
- Track number.
- Selected audio timestamps.
- Video duration.
- BPM, if configured.
- Requested RPM.
- Effective RPM.
- Seamless Loop status.
- Export status.

Allow users to select which tracks should be exported.

Support individual export as well as exporting the entire batch.

## 12. Video Export

Export actual video files, not screenshots, animated GIFs or browser-only previews.

Primary output format:

- Container: MP4
- Video codec: H.264
- Audio codec: AAC
- Audio bitrate: target 320 kbps where supported
- Frame rate: 30 FPS by default
- Optional frame rate: 60 FPS
- Hardware-accelerated encoding where available
- High-quality video encoding

Provide configurable video quality settings:

- Draft
- Standard
- High
- Maximum practical quality

Include a reduced-resolution test export option.

Requirements:

- Accurate video timestamps.
- Consistent frame counts.
- Accurate audio/video synchronization.
- Correct MP4 muxing.
- Appropriate handling of audio encoder delay and padding where possible.
- No unnecessary black frames.
- No duplicate endpoint frames.
- No frozen frames.
- No unexpected changes to rotation speed.
- No watermarks.

Use an Instagram-compatible H.264/AAC MP4 configuration wherever possible.

Preserve the original audio characteristics.

If a browser cannot support the requested audio bitrate, display the actual supported export settings.

Do not misrepresent lossy AAC audio as lossless.

The exported video must match the preview in terms of:

- Artwork position.
- Artwork size.
- Rotation speed.
- Rotation direction.
- Rotation center.
- Background.
- Text overlays.
- Duration.

## 13. Export Queue

Provide a dedicated export queue.

Requirements:

- Sequential batch processing to reduce memory usage.
- Individual export progress.
- Overall batch progress.
- Current file being rendered.
- Completed, pending, failed and cancelled states.
- Cancellation.
- Retry failed exports.
- Preserve successfully completed exports if a later export fails.
- Download completed videos individually.
- Native iOS share sheet integration where supported.
- Save to Files or Photos where supported by the browser and operating system.

Use consistent automatic filenames.

Examples:

01_MAOH_Rainborne.mp4

02_MAOH_Trackname.mp4

Allow users to customize filenames.

Optional ZIP export of completed videos may be added later if memory consumption remains reasonable.

Clearly warn the user if the app must remain open and the screen must remain active during export.

Do not assume that background rendering will continue reliably on iOS.

## 14. Projects and Presets

Allow users to create, save, reopen, duplicate, rename and delete projects.

Store project configurations locally using IndexedDB or another suitable browser storage solution.

Save:

- Media pairings.
- Selected audio excerpts.
- BPM settings.
- Rotation settings.
- Rotation center.
- Seamless Loop settings.
- Canvas settings.
- Typography.
- Export settings.
- Track ordering.

Allow automatic saving of project configuration.

Allow users to create reusable presets.

Presets should include:

- Aspect ratio.
- Resolution.
- Duration.
- Rotation speed.
- Rotation direction.
- Seamless Loop settings.
- Artwork size.
- Background color.
- Typography.
- Frame rate.
- Export quality.

Allow importing and exporting presets and project configurations as JSON files.

Clearly communicate that configuration-only JSON exports do not include the original media files.

Do not require permanent storage of large WAV files inside the browser.

Handle:

- Browser storage limits.
- Storage eviction.
- Missing media files.
- Interrupted sessions.
- Unavailable source files.

Allow missing media to be reconnected without losing the saved editing configuration.

Never delete or modify the original files.

Advanced project management can be implemented after the initial MVP.

## 15. Default MAŌH Preset

Create a default preset called:

MAŌH — Vinyl Preview

Settings:

- Aspect ratio: 4:5
- Resolution: 1080 × 1350
- Video duration: 30 seconds
- Requested rotation speed: 10 RPM
- Seamless Loop: enabled
- Full rotations: automatically calculated
- Rotation direction: clockwise
- Initial rotation angle: 0 degrees
- Frame rate: 30 FPS
- Background color: #000000
- Artwork position: centered
- Artwork diameter: 90% of the shorter canvas dimension
- Typography: disabled
- Audio normalization: disabled
- Audio compression: disabled
- Audio fades: disabled
- Audio volume adjustment: 0 dB
- Video container: MP4
- Video codec: H.264
- Audio codec: AAC
- Target audio bitrate: 320 kbps where supported
- Export quality: High

All settings must remain editable.

## 16. Visual Identity and UI Design

The application should feel like a professional, understated creative tool for an underground electronic music artist.

Visual direction:

- Minimalistic.
- Sophisticated.
- Functional.
- Dark.
- Organic but precise.
- Inspired by contemporary music production software.

Use the following color palette:

- Obsidian: #151713
- Charcoal: #20221E
- Moss: #343D2F
- Olive: #76795F
- Bone: #CBC3AA
- Warm off-white for primary text.

Use muted olive green as the primary accent color.

Avoid:

- Gradients.
- Glossy interfaces.
- Excessive rounded cards.
- Bright saturated interface colors.
- Generic AI-generated aesthetics.
- Unnecessary decorative elements.
- Excessive interface animations.

The artwork should remain the visual focus of the application.

Use clear typography, subtle borders and a strong visual hierarchy.

## 17. Mobile User Experience

Prioritize the iPhone experience.

The application should feel as close as reasonably possible to a native mobile creative application.

Requirements:

- Responsive mobile-first layout.
- Touch-friendly controls.
- Large interactive hit areas.
- Support for iPhone safe areas.
- Portrait orientation optimization.
- Appropriate desktop and landscape layouts.
- Intuitive gesture-based editing.
- Minimal navigation between common editing operations.
- No unintended horizontal page overflow.
- Avoid accidental page zoom during timeline gestures.
- Respect accessibility and system preferences.
- Clear loading states.
- Clear error messages.

Main application navigation:

- Projects
- Editor
- Export Queue
- Presets

The main editor should prioritize:

1. Video preview.
2. Playback controls.
3. Interactive timeline.
4. Audio waveform.
5. Bottom editing toolbar.

Place advanced settings inside collapsible panels or mobile bottom sheets.

Do not overwhelm the user with all available settings simultaneously.

Provide a simple initial workflow for new projects.

Optimize for comfortable one-handed iPhone usage where practical.

Only display navigation items for implemented functionality. Do not introduce non-functional placeholder buttons.

## 18. Technical Architecture

Use:

- TypeScript.
- React.
- Vite.
- Canvas API for video composition.
- Web Audio API for playback, audio processing and waveform generation.
- IndexedDB for local project persistence.
- A suitable lightweight state management solution.

Keep dependencies lightweight and maintainable.

Prefer WebCodecs with a compatible, actively maintained MP4 muxing solution for efficient, deterministic local video export.

Evaluate MediaRecorder as a fallback where necessary.

Use browser capability detection rather than relying solely on browser names or user-agent strings.

Check:

- VideoEncoder availability.
- AudioEncoder availability.
- Supported H.264 configurations.
- Supported AAC configurations.
- MediaRecorder MIME type support.
- Hardware acceleration availability where detectable.
- File sharing capabilities.
- Local storage availability.

Do not rely on FFmpeg.wasm as the primary iPhone encoding solution because of potential performance and memory limitations.

If a fallback is required, evaluate its actual performance and compatibility before enabling it.

Do not generate incompatible files with an MP4 extension.

If reliable local H.264/AAC MP4 export is unavailable on a specific browser, clearly communicate this limitation.

For fallback export paths, do not claim frame-accurate or seamless output unless the actual encoded result satisfies the relevant tests.

Use modular architecture with separate components for:

- Media management.
- Timeline.
- Audio playback and trimming.
- Waveform generation.
- Rotation mathematics.
- Canvas composition.
- Video encoding.
- Audio encoding.
- MP4 muxing.
- Export queue.
- Project persistence.
- Preset management.
- PWA integration.

Use a shared composition engine for preview and export wherever practical.

Use deterministic frame-based rendering for exported videos.

Avoid unnecessary architectural complexity during Phase 1.

## 19. Performance and Memory Management

Optimize the application for iPhone 16 Pro Max while maintaining compatibility with other reasonably capable devices.

Requirements:

- Avoid decoding and retaining all full-length WAV files in memory simultaneously.
- Generate efficient waveform summaries.
- Release unnecessary audio buffers.
- Use appropriately sized preview images.
- Preserve full-resolution assets for final export.
- Release temporary video frames immediately after encoding.
- Release object URLs when no longer needed.
- Close unused audio contexts.
- Implement encoder backpressure handling.
- Process batch exports sequentially.
- Avoid unnecessary live preview rendering during export.
- Avoid accumulating all completed video files in RAM.
- Use Web Workers and OffscreenCanvas where supported and beneficial.
- Provide graceful fallbacks where these APIs are unavailable.

Prevent memory leaks during repeated imports, editing and exports.

Support exporting multiple videos in one session without requiring the user to reload the application after each export.

If device limitations prevent a reliable full-resolution export, provide a clear error and suggest alternative export settings.

Never silently reduce export quality.

## 20. Browser Compatibility

Prioritize:

- Safari on iOS.
- Chrome on iOS.
- Ecosia on iOS.
- Safari on macOS.
- Chrome on macOS.

Support additional desktop browsers where practical.

Test actual browser capabilities.

Do not assume identical encoding performance or API availability across browsers.

The application should remain usable as an editor even if certain export functionality is unavailable on a particular browser.

Where possible, provide a capability diagnostic screen showing:

- Available video encoders.
- Available audio encoders.
- Supported export formats.
- Available fallback export methods.
- Storage status.

Distinguish between verified compatibility and expected compatibility.

Do not claim physical iPhone compatibility unless it has actually been tested on a physical iPhone.

Safari on iOS is the primary mobile acceptance target.

## 21. Privacy and Cost

My music is unreleased and confidential.

All media processing must occur locally on the user's device.

Strict requirements:

- Never upload image files.
- Never upload audio files.
- Never upload exported videos.
- Never send filenames or media metadata to external services.
- No external processing APIs.
- No authentication.
- No analytics.
- No tracking.
- No advertising.
- No paid API dependencies.
- No mandatory subscriptions.
- No cloud storage requirements.

Bundle dependencies and fonts locally where practical.

Use generated test audio and artwork during development.

Do not include my personal media in the source code repository.

The application may be served from a static hosting provider, but the hosting provider must not receive imported media or project contents.

Do not purchase services, activate paid subscriptions or create paid infrastructure.

## 22. Progressive Web App and Installation

Implement the application as an installable Progressive Web App.

Requirements:

- PWA manifest.
- Service worker.
- Application icons.
- Apple touch icon.
- Standalone display mode.
- Appropriate theme and background colors.
- Support for installation on the iPhone home screen.
- Offline functionality after the initial successful installation and caching of required application resources.
- Appropriate handling of application updates.

The installed application should open from its own home screen icon and feel like a standalone application.

Service worker updates must not interrupt active projects or ongoing exports.

Provide clear installation instructions for iPhone users.

No App Store distribution should be required.

## 23. Deployment

The application should be deployable as a static website using:

- GitHub Pages.
- Cloudflare Pages.
- Vercel static hosting.
- Another suitable static hosting provider.

No backend should be required.

The GitHub repository is private.

Select a suitable free static hosting solution that supports the existing private repository, subject to my approval.

Do not make the repository public without my explicit permission.

Ensure that deployment works correctly with repository subpaths where applicable.

Provide:

- Clear README.
- Local development instructions.
- Production build instructions.
- Deployment instructions.
- iPhone installation instructions.
- Troubleshooting documentation.
- Browser compatibility information.

Configure an automated deployment workflow where appropriate.

Do not require paid infrastructure.

Prepare a deployable preview as early as Phase 1 so that I can test actual functionality on my physical iPhone.

If deployment requires manual authorization or account configuration, provide precise step-by-step instructions instead of claiming deployment has been completed.

## 24. Automated Testing and Quality Assurance

Create automated tests for core functionality.

### Rotation and loop tests

Test:

- Different requested RPM values.
- Different video durations.
- Fractional video durations.
- Different frame rates.
- Manual rotation counts.
- Clockwise rotation.
- Counterclockwise rotation.
- Changing duration after selecting audio.
- Enabling and disabling Seamless Loop.
- Preserving the original requested RPM.
- Off-center artwork correction.
- Exact loop boundary continuity.
- No duplicated endpoint frame.

Include durations of:

- 5 seconds
- 10 seconds
- 15 seconds
- 20 seconds
- 25 seconds
- 30 seconds
- 45 seconds
- 60 seconds
- BPM-derived fractional durations

### Audio tests

Test:

- Audio import.
- Waveform generation.
- Audio trimming.
- Timestamp precision.
- Playback synchronization.
- BPM-based duration calculations.
- Beat and bar snapping.
- Optional fades.
- Volume adjustment.
- Audio clipping warnings.
- Audio/video synchronization.

### Export tests

Test:

- Actual MP4 file generation.
- H.264 video compatibility.
- AAC audio compatibility.
- Accurate video duration.
- Accurate encoded frame count.
- Audio and video synchronization.
- Preview and export consistency.
- Individual exports.
- Sequential batch exports.
- Cancellation.
- Failed export recovery.
- Repeated exports.
- Resource cleanup.

Where possible, independently inspect exported media metadata and decode sample output files to verify their contents.

Do not consider an export successful solely because a file was created.

### Application tests

Test:

- Project creation.
- Project persistence.
- Preset persistence.
- Global settings.
- Individual overrides.
- Media replacement.
- Track reordering.
- Undo and redo.
- Missing media recovery.
- Responsive layout.
- Mobile touch interactions.
- Offline functionality.

Document which tests were performed in automated environments and which require manual testing on a physical iPhone.

Only test functionality that has actually been implemented during the current development phase.

## 25. Development Roadmap

Implement the application in clearly defined phases.

The immediate objective is a usable MVP by December 19, 2026.

Prioritize the functionality required to produce ten separate vinyl preview videos. Advanced features can follow after the MVP has been validated.

### Phase 1 — Functional Core

Implement:

- Project initialization.
- Basic responsive mobile-first interface.
- Single artwork import.
- Single WAV import.
- Artwork positioning and scaling.
- Rotation preview.
- Adjustable rotation center.
- Configurable rotation speed.
- Configurable video duration.
- Seamless Loop calculations.
- Seamless Loop toggle.
- Basic audio trimming.
- Synchronized audio and visual playback.
- Actual local H.264/AAC MP4 export.
- Export progress.
- Video download.
- Browser capability detection.
- Basic automated tests.
- Production build and test deployment preparation.

Use the default 4:5 composition and 30 FPS initially.

Acceptance criteria:

- An image and WAV file can be imported.
- The artwork rotates smoothly.
- The rotation center can be corrected.
- Changing the duration recalculates the effective RPM when Seamless Loop is enabled.
- The selected audio excerpt plays in synchronization with the animation.
- An actual MP4 file can be exported.
- The exported video contains both rotating artwork and audio.
- The output has the expected duration and visual composition.
- The application can be prepared for testing on a physical iPhone.

Do not proceed to unnecessary interface complexity before the core export functionality works.

### Phase 2 — Timeline and BPM Editor

Implement:

- Interactive audio waveform.
- Draggable playhead.
- Audio trim handles.
- Synchronized preview.
- Timeline zoom.
- Simplified CapCut-inspired editing controls.
- Manual BPM input.
- Bar-based audio duration.
- Beat and bar snapping.
- Continuous audio excerpt preview.

Advanced gestures and undo/redo may be deferred until after the MVP.

Acceptance criteria:

- Audio excerpts can be selected intuitively and precisely.
- Video duration can be specified in seconds or musical bars.
- Seamless Loop automatically adapts to the selected duration.
- Existing export functionality remains reliable.

### Phase 3 — Essential Composition Tools

Implement:

- Multiple aspect ratios.
- Canvas positioning.
- Background controls.
- Circular cropping.
- Artwork scaling.
- Global visual settings.

Basic optional text overlays may be implemented if they do not delay the MVP.

Acceptance criteria:

- The user can customize the visual composition.
- The preview accurately matches the exported video.
- Original artwork quality and proportions are preserved.

### Phase 4 — Batch Processing

Implement:

- Multiple artwork/audio pairs.
- Batch overview.
- Track reordering.
- Global settings.
- Individual track overrides.
- Sequential export queue.
- Export progress.
- Retry and cancellation.
- Individual video downloads.
- Native sharing where supported.

Acceptance criteria:

- Ten artwork/audio pairs can be configured.
- Each track can have an individual audio excerpt.
- Each track can have an individual duration and rotation center.
- Global visual settings can be applied efficiently.
- Ten separate MP4 files can be exported sequentially.
- A failed export does not invalidate previously completed exports.
- Memory usage remains manageable.

### Phase 5 — MVP Deployment and iPhone Optimization

Implement:

- Essential memory optimizations.
- iPhone-specific usability improvements.
- PWA manifest.
- Application icons.
- Service worker.
- Home screen installation.
- Offline support.
- Static deployment configuration.
- Final MVP regression tests.
- User documentation.

Acceptance criteria:

- The application is accessible through a suitable HTTPS URL.
- It can be installed on the iPhone home screen.
- Core editing functionality works on the target device.
- Actual MP4 export is manually verified on the physical iPhone.
- The application can be used to produce the intended Instagram music previews.

Phases 1–5 constitute the initial MVP.

### Phase 6 — Projects, Presets and Advanced Features

Implement after the MVP:

- Advanced project management.
- Automatic configuration saving.
- Reusable presets.
- JSON import and export.
- Missing media recovery.
- Advanced typography.
- Undo and redo.
- Advanced timeline gestures.
- Additional media formats.
- Further performance improvements.
- Expanded browser compatibility.
- Additional optional export features.

Do not allow these features to delay the initial MVP.

## 26. Development Workflow and Documentation

Save this complete development brief as PROJECT_SPEC.md in the repository.

Create ROADMAP.md containing:

- All development phases.
- Requirements for each phase.
- Acceptance criteria.
- Dependencies between phases.
- Current development status.
- Known blockers.
- Deferred features.

Create or update AGENTS.md with concise repository-specific development instructions, including:

- Project architecture.
- Development commands.
- Build commands.
- Test commands.
- Privacy requirements.
- Export reliability requirements.
- Rules for preserving existing functionality.
- Instructions to consult PROJECT_SPEC.md and ROADMAP.md before implementing changes.

At the end of each development phase:

- Run all relevant tests.
- Run the production build.
- Fix discovered errors.
- Document implemented functionality.
- Document known bugs and technical limitations.
- Document tests that passed, failed or could not be executed.
- Provide instructions for testing the application.
- Update ROADMAP.md.
- Prepare the changes for a GitHub pull request.
- Summarize the changes concisely.
- Wait for my approval before beginning the next phase.

Preserve all existing working functionality when implementing new features.

Run regression tests after every substantial change.

Use meaningful Git commits where supported by the environment.

Do not merge changes, publish external deployments or change repository visibility without my approval.

Avoid repeatedly rewriting working code without a clear technical reason.

If a technical blocker arises, investigate practical solutions before expanding the scope.

Do not spend excessive development time on cosmetic details before the core functionality is verified.

## 27. Immediate Implementation Instructions

IMPORTANT:

My goal is to have a usable MVP by December 19, 2026.

The full specification describes the long-term application, not the scope of the first development task.

**Implement Phase 1 only.**

Use the existing Codex cloud environment and initialize the application inside the GitHub repository.

Your immediate priorities are:

1. Image and WAV import.
2. Real-time vinyl rotation.
3. Adjustable rotation center.
4. Configurable video duration and RPM.
5. Automatic Seamless Loop.
6. Basic audio trimming and synchronized playback.
7. Actual local H.264/AAC MP4 export.
8. Mobile-first interface.
9. Automated tests and a deployable production build.

Prioritize establishing a reliable export pipeline before building advanced interface features.

Run available automated tests and verify an actual exported MP4 file wherever the environment permits.

Use generated test assets.

Inspect the encoded result rather than relying solely on successful API calls.

If the cloud environment cannot perform actual browser encoding, clearly document this limitation and provide a practical manual test procedure.

Do not claim that export functionality or iPhone compatibility has been verified unless the relevant tests were actually performed.

Fix discovered errors before completing the task.

Prepare a working preview where supported and provide precise instructions for testing the application on my physical iPhone.

Document all implemented features, test results and remaining technical limitations.

Prepare the changes for a GitHub pull request.

Do not deliver only a UI mockup, a design concept or a browser animation.

Do not implement placeholder buttons or pretend that unsupported functionality works.

Do not begin Phase 2 without my explicit approval.

Begin implementation now.