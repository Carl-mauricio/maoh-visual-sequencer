# MAŌH Visual Sequencer

Phase 1 turns a single label image and a WAV excerpt into a local 1080 × 1350, 30 fps H.264/AAC MP4. Try the included Strata artwork and generated audio, or load your own. The editor runs in the browser. The static server serves code, fonts and demo assets only.

**Session only.** Download the video before closing the export dialog. Reloading clears all edits. No sign-in, processing service, analytics or media uploads. The app reads originals without writing back to them.

## Run locally

Use Node 24 and npm. From the repository root run

```sh
npm ci
npm run dev
```

Open the localhost address printed by Vite. WebCodecs needs a secure context such as localhost or trusted HTTPS. A plain HTTP LAN IP on a phone will usually disable export.

```sh
npm test
npm run build
npm run preview -- --port 3000 --strictPort
```

The build type-checks, writes the static application to `dist/` with relative URLs and includes dependency notices in `dist/THIRD_PARTY.txt`. Serve that directory over HTTP on localhost or HTTPS on another device. Opening index.html directly from disk is unsupported.

## Make a clip

1. Tap the image row to choose a PNG or JPEG and the audio row to choose a mono or stereo PCM WAV. On desktop you can drop either or both together. A transparent PNG preserves a circular outline. A rectangular source stays rectangular.
2. Enter **Start** and **Duration** in seconds, up to three decimals. The level display shows the selected excerpt in source time. The transport and exported clip start at zero. If the selection exceeds the source, shorten it, move it earlier or choose **Use full WAV**.
3. Drag the artwork on the preview and adjust **Scale**. **Center** recenters the image. Choose **Rotation center**, tap or drag the crosshair to the spindle, then **Done**. X and Y give the pivot as percentages of the original image. **Reset** restores the initial placement, scale and pivot.
4. Choose direction and speed. **Seamless Loop** sets the nearest positive whole number of turns over the encoded video. Try 10 RPM for 25 seconds to see four turns at 9.6 RPM. Switching it off restores the requested speed. Playback stops at the end. Mute affects preview only.
5. Press **Export**, review the selected settings, then **Export MP4**. Keep the tab visible and the screen awake. Use **Download MP4** when ready. Cancelling discards the current render.

The selected sound is never repeated or stretched. The video rounds up to the next frame when necessary, leaving less than 33.34 ms after the audio. The dialog displays this difference. The loop setting aligns the artwork only.

## Test on an iPhone

### Private Cloud preview

In the Cloud environment editor, open **Edit Environment → HTTP Previews**, add port **3000**, then select **Apply to this chat**. Use the authenticated preview link for that port on your iPhone in Safari, signed in to the same Codex account. If the runtime restarted or the server stopped, start it again in the repository with

```sh
npm ci
npm run build
npm run preview -- --host 0.0.0.0 --port 3000 --strictPort
```

If Vite rejects the preview host, set `__VITE_ADDITIONAL_SERVER_ALLOWED_HOSTS` to the exact preview hostname without the scheme or path before starting. Never use a wildcard. This project has no public deployment. Cloud localhost and the Cloud machine's LAN IP cannot be opened directly from an iPhone.

### Private HTTPS from a Mac

Use a trusted Wi-Fi network. With a trusted certificate for the Mac's LAN IP, skip the certificate creation steps and supply the matching files to the final command. Otherwise, to set up a temporary development certificate with Homebrew and mkcert, run the following in a local checkout on your Mac.

```sh
npm ci
npm run build
brew install mkcert
mkcert -install
LAN_IP="$(ipconfig getifaddr en0)"
echo "$LAN_IP"
CERT_DIR="$(mktemp -d)"
mkcert -cert-file "$CERT_DIR/lan.pem" -key-file "$CERT_DIR/lan-key.pem" "$LAN_IP"
open "$(mkcert -CAROOT)"
```

If en0 gives no IP, use the IP in System Settings → Wi-Fi → Details → TCP/IP for LAN_IP. AirDrop **only rootCA.pem** from that Finder folder to your iPhone. Never share rootCA-key.pem or lan-key.pem. A trusted root can authenticate other sites too. Use only a root you created and control. Install the profile in Settings → General → VPN & Device Management. Enable it under General → About → Certificate Trust Settings.

```sh
node scripts/iphone-preview.mjs "$LAN_IP" "$CERT_DIR/lan.pem" "$CERT_DIR/lan-key.pem"
```

Allow local connections if macOS asks. In Safari visit the printed HTTPS address on port 4173. Check there is no certificate warning. Follow the [device checklist](VERIFICATION.md#physical-iphone-checklist). Stop the preview with Control-C and remove the temporary profile from the phone after testing. If the Mac trust entry was only for this test, remove it with `mkcert -uninstall`.

For an optional bookmark, open Safari's Share menu and choose **Add to Home Screen**. Standalone installation, offline startup and service worker updates are scheduled for Phase 5.

## Browser support and troubleshooting

- Linux Chromium 156 was tested. Safari on iPhone and Mac, Chrome on Apple platforms and Ecosia still need testing. See [verification](VERIFICATION.md).
- Export checks H.264 support for the exact dimensions and bitrate. The browser chooses acceleration. If WebCodecs or H.264 is unavailable, try trusted HTTPS and a current browser. No real-time recording fallback is enabled.
- Web Audio decodes at 48 kHz. Native AAC-LC is preferred. The bundled local AAC encoder runs in a worker where native AAC is unavailable. Stereo targets 320 kbps and mono 160 kbps, with lower native rates displayed if needed. AAC is lossy and actual rates vary.
- Vite reports a large chunk for the optional AAC encoder. The encoder loads on demand. Keep a connection to the static server until export finishes. A restrictive host must permit same-origin scripts and assets, blob images and workers, and WebAssembly execution.
- A WAV is decoded in full. A stereo minute uses roughly 23 MB of PCM, plus source and rendering memory. The final MP4 is assembled in memory. For low-memory devices, start with a short source file and five seconds of video. Close other tabs if rendering fails. Avoid backgrounding Safari.
- There is no automatic color or audio treatment. Check file formats and try a standard RGB PNG or PCM WAV if decoding fails. Media replacement keeps the previous settings.

## Automated browser checks

Install Python 3, FFmpeg with ffprobe, and either system Chromium or Playwright's Chromium. Use an isolated environment if desired.

```sh
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install playwright numpy pillow
python3 -m playwright install chromium
npm run build
npm run test:browser
```

The test serves the production build on loopback under a subpath, generates temporary fixtures and independently decodes the downloads. No personal media is needed.

## Deployment proposal, pending approval

Cloudflare Pages is a candidate for a free static build from a private GitHub repository. Hosting the app can expose the built site to the public even if the repository stays private. Decide on access restrictions before enabling it. No workflow or hosting account has been activated.

After approval, connect only this repository in Workers & Pages, create a Pages project with Git integration, choose the approved production branch, set Node 24, use `npm run build` and output directory `dist`. Configure preview protection before sharing. Check the HTTPS URL with generated data and the device checklist. Other static hosts can serve the same directory at a path ending in a slash.

See [PROJECT_SPEC.md](PROJECT_SPEC.md), [ROADMAP.md](ROADMAP.md) and [AGENTS.md](AGENTS.md).
