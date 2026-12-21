# XYZ Labs · Hourglass sting (8s)

- `film.html` opens in Chrome. Click "Roll it" (turns on sound). R = replay, F = fullscreen.
  - `?record=reel` shows a fixed 1080×1920 canvas, `?record=landscape` shows 1920×1080, `?loop` plays it on repeat.
  - If Chrome blocks module imports from `file://`, run `npx serve .` and open the localhost URL instead.
- `export.mjs` exports a frame-perfect MP4 with sound, with no screen recording:
  `npm i -D playwright && npx playwright install chromium`, then `node export.mjs reel 30` (or `landscape`, or `60` fps). Needs ffmpeg.
- `xyz-hourglass-sting-reel.mp4` / `-landscape.mp4` are the 30 fps exports, ready to post.
