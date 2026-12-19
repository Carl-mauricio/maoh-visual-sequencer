# Phase 1.1 verification

The owner verified the original Phase 1 on MacBook and iPhone 16 Pro Max, including MP4 export. Phase 1.1 device testing is pending.

### Reproduction and changes

The old waveform drew a cursor without input handlers. The selected excerpt now accepts pointer and keyboard input. Scrubbing holds audio while the pointer moves, redraws at the indicated time, then resumes from the new offset if playback was active. The right edge stops at the excerpt end.

RPM alone did not stop playback in Chromium. Suspending Web Audio after a speed edit on the original build froze the clock with Pause still visible. The next tap only cleared the stale state. The original code announced playback before the clock advanced and ignored subsequent context interruptions. Pivot mode and trim changes also explicitly reset playback. The revised player tracks the actual audio clock, requests resume in the gesture, discards stale callbacks, handles closed contexts and allows a retry after a stalled clock. Visual edits keep the source. A valid trim change reschedules within the new bounds. This explains a reproducible failure mode, but the exact iOS trigger still needs a device retest.

### Automated results

Node 24, Linux Chromium 156, Playwright, FFprobe and FFmpeg, with generated media only.

- All 13 unit tests passed. TypeScript and the production build passed with the existing optional AAC chunk size warning.
- The production browser suite passed. It checked the same live source through visual edits, repeated pause and restart, forced context suspension and closure, duration edits, mouse capture outside the waveform, keyboard endpoints, touch dragging without page scroll, preview rotation after seeking, cancellation and repeated export.
- All downloads contained H.264 at 30 fps and 48 kHz AAC starting at zero. The test checked the decoded first frame against the preview, the marker path around the offset spindle on every frame, channel tones and audio onset. The marker started at 0.250104 s in each file for a 0.250 s target with the selection starting at 1.125 s.

| Format | Dimensions | Frames | Video | Audio |
| --- | --- | --- | --- | --- |
| Portrait | 1080 × 1350 | 150 | 5 s | Stereo 5 s |
| Square | 1080 × 1080 | 150 | 5 s | Stereo 5 s |
| Reels and Stories | 1080 × 1920 | 39 | 1.300 s | Mono 1.275 s |

### Phase 1.1 iPhone retest

1. Open the updated Pages site in Safari. Confirm the format menu appears. Import a test image and WAV and set a nonzero start.
2. While playing and again while paused, edit Speed with both slider and keyboard. Toggle direction and loop, change scale, adjust the spindle and switch formats. Listen for interruptions, check the clock and repeat Play and Pause. Change duration above and below the playhead. After an interruption, check that Play resumes.
3. Tap and drag the waveform while paused and playing, including outside both edges. Check the timestamp, orientation, audio offset, page scroll and end stop.
4. Export all three formats. Compare framing, spindle, sound and timing with the preview. Use the FFprobe commands below to confirm dimensions and tracks. Record the browser and iOS versions if a problem recurs.

## Phase 1 verification

## Results

Verified from the production build of commit `1f7a4c6` on Linux with Node 24, Chromium 156, Playwright, FFprobe and FFmpeg. A clean archive of the commit also passed npm ci, unit tests, build and the browser suite. The browser suite uses synthetic images and WAVs.

| Check | Result |
| --- | --- |
| npm test | 12 passed. Rotation math from 5 through 60 seconds, fractional selections, direction, boundary, speed restoration, out-of-range loop speed, pivot, proportions and trim bounds. |
| npm run build | Passed TypeScript and Vite. The optional AAC worker bundle triggers a size warning, about 293 kB gzip. |
| npm run test:browser | Passed from a static subpath. Imported PNG, JPEG, stereo and mono WAV. Tested invalid WAV, overrun, play/pause, artwork dragging, centering, scaling, pivot, loop toggle, touch and unavailable encoder handling. Cancelled and restarted a render. Downloaded and independently decoded two exports. |
| Network observation | The browser suite observed static GETs and local blob URLs only. No test source filenames in network requests. |
| Layout | Checked widths from 320 to 1440 CSS pixels with portrait and landscape cases. Confirmed 4:5 canvas size and no page overflow. See [desktop](docs/desktop.png) and [phone-width](docs/mobile.png) Chromium captures. |
| Serving | Verified the production preview on port 3000 over a non-loopback interface. Verified the HTTPS helper on loopback with a temporary test certificate. |

### Decoded media

- Default 30-second Strata demo from a touch-emulated Chromium window. The download measured 53,408,714 bytes. FFprobe reported 900 H.264 frames at 1080 × 1350 and 30 fps, about 13.92 Mbps, and stereo AAC at about 314 kbps. Both tracks started at zero and ran exactly 30 seconds. FFmpeg decoded both streams without errors.
- Imported 44.1 kHz stereo WAV, start 1.125 s, duration 5 s. FFprobe found 150 frames and five seconds of AAC. Decoded channel peaks were 440 and 880 Hz. The first audible marker crossed the test threshold at 0.250104 s, expected 0.250 s.
- Imported mono WAV, same start, duration 1.275 s. Verified 39 frames over 1.300 s, 1.275 s of AAC and the same marker timing. Video covers the selection without cutting or retiming audio.
- On both fixture downloads the first decoded frame matched the preview within the RGB tolerance. The red marker followed its predicted circular path around the offset spindle on every decoded frame, including the last one. No duplicate endpoint was present.
- The environment supported native H.264 and lacked native AAC encoding. These exports exercised the local software AAC fallback. Native AAC, hardware acceleration and playback latency on Apple devices remain unverified.

### Issues found and resolved

The first mobile layout could collapse the preview to zero width. The stage now has explicit mobile sizing and a regression assertion. A font subpath that failed production resolution was replaced with the package entry point. Test assertions now allow floating-point layout tolerance and distinguish local blob reads from network requests. All final checks passed.

## Physical iPhone checklist

Use the [private HTTPS setup](README.md#test-on-an-iphone). A phone-sized browser window cannot validate iOS codecs, touch latency, Safari file access or memory pressure.

1. In Safari on the iPhone 16 Pro Max, verify the label is visible and the page cannot scroll sideways. Play and pause the demo. Try expanded preview and preview mute.
2. Choose a non-confidential PNG and a WAV longer than 31 seconds in Files. Try a JPEG from Photos as well. Check names and thumbnails. Enter a start of 1.125 seconds and duration of 25 seconds.
3. Drag and resize the artwork. Use **Rotation center** to mark a slightly offset spindle. Confirm it remains stationary through a turn. At 10 RPM requested, expect 9.6 RPM effective, four turns. Turn off Seamless Loop and check that speed returns to 10 RPM. Switch it back on.
4. Export with the screen unlocked and Safari in front. Record the encoder path and bitrate shown. Download and open in Files. Confirm the selected sound starts with the first picture. Review motion across a repeated playback boundary and listen for unintended cuts. Verify another export after cancellation.
5. Transfer the generated test MP4 locally to a Mac if available. Run the commands below. Expect H.264, 1080 × 1350, 30/1 fps, 750 decoded frames, 25 seconds and AAC. Check that the timestamps start at zero and both streams decode.
6. Repeat with a short WAV and verify that overrun blocks playback and export until corrected. Record iOS version, browser, test duration and any failures without attaching personal media.

```sh
ffprobe -v error -count_frames -show_entries stream=codec_name,width,height,r_frame_rate,nb_read_frames,start_time,duration,sample_rate,channels,bit_rate -of json clip.mp4
ffmpeg -v error -xerror -i clip.mp4 -f null -
```

## Remaining limits

No physical iPhone, Safari, Chrome on Apple platforms, Ecosia, Instagram upload or external deployment was tested. High-resolution inputs and long exports remain subject to browser memory limits. Native AAC delay and padding may differ from the tested encoder. No offline guarantee, persistence, batch queue or advanced timeline in this phase.
