# Recording a prototype walkthrough video

Turns a local HTML prototype into a sharp, portfolio-ready phone video (750×1624 = 375×812 @2x, MP4).
This is how `audiomack-discover-flow.mp4` was made (~15 s: loader → Discover → tap first deck → 6 story pages ending on the recap → cube-turn to the next artist).

## What you need
- macOS with Google Chrome installed (Playwright drives the real Chrome)
- Node.js
- `playwright-core` and `ffmpeg-static` (installed below; nothing is added to the project)

## One-time setup
Do this in a scratch folder, not the project:

```bash
mkdir ~/video-rec && cd ~/video-rec
npm init -y && npm i playwright-core ffmpeg-static
cp /Users/purenine/Developer/Audiomack/discover/recording/record.js .
```

## Each recording
1. Serve the project folder (any free port; match it to `URL` in `record.js`):
   ```bash
   cd /path/to/prototype && python3 -m http.server 8766
   ```
2. Edit the **THE SCRIPT** block in `record.js` for the new flow: `wait(ms)` for pacing, `tapEl('css selector')` to tap an element, `tap(x, y)` to tap coordinates in the 2x space (750×1624).
3. Record the frames:
   ```bash
   node record.js
   ```
4. Encode to MP4:
   ```bash
   ./node_modules/ffmpeg-static/ffmpeg -y -f concat -safe 0 -i list.txt \
     -vf "fps=30,format=yuv420p" -c:v libx264 -preset slow -crf 10 \
     -movflags +faststart flow.mp4
   ```
5. Trim if needed (e.g. to 15.4 s): add `-t 15.4` to the command above.
6. Stop the server when done.

## Why it works this way (lessons learned)
- **Don't use Playwright's `recordVideo`.** It doesn't scale the page: a 375×812 page lands in the corner of a larger canvas (cropped, grey borders), and its VP8 encode is grainy.
- **Don't use `deviceScaleFactor: 2` with the CDP screencast.** The screencast only returns 1x frames, so upscaling them looks soft and blocky.
- **What works:** a 750×1624 viewport at `deviceScaleFactor: 1`, plus `document.documentElement.style.zoom = 2` so the layout renders natively at 2x. Frames are captured as JPEG quality 100.
- The screencast is **variable frame rate** (it only emits when something changes), so `list.txt` stores real durations between frames and ffmpeg resamples to a constant 30 fps.
- Pacing: the loader takes 4.7 s (3.5 s hold, 0.5 s clip fade, 0.7 s fade into Discover; see `--loader-*` in `styles.css`). `record.js` waits 3.2 s + 1.5 s = 4.7 s before the first tap, so that tap lands just as Discover finishes fading in. Add to the second wait to rest longer on the home screen, and keep the total at 4.7 s or more. About 1.3 s per story page gave ~15 s.
- The tap ripple is injected only during recording; it never touches the project files.
- Story tap zones in this prototype, in the 2x space:
  - Right of the left 30% = next (x ≈ 640 is safely there), left 30% = previous.
  - Middle (30–70% across, between the header and the bottom actions) = pause / resume, only on video pages and the next-artist screen.
  - The progress bars at the top jump to that page.
- The story has 6 pages, so the script's 5 taps reach the recap and one more turns to the next artist.
- Only the first deck thumbnail (`[data-story-open]`) opens a story.

## Known limits
- **No audio.** The recorder doesn't capture sound. To add it, mix a track in afterwards with ffmpeg (`-i video.mp4 -i audio.mp3 -c:v copy -shortest`).
- Chrome `channel: 'chrome'` must be installed; headless Chrome autoplays muted/with-gesture video fine here.
- Playwright's own video recorder needs a bundled ffmpeg; it isn't used in this approach, so no extra download is needed.
