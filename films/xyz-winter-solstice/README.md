# XYZ Labs · Winter Solstice: "The turning point" (10s)

- `film.html` opens in Chrome. Click "Roll it" (turns on sound). R = replay, F = fullscreen. `?record=reel` / `?record=landscape`, `?loop`.
- `export.mjs` exports a frame-perfect MP4 with sound: `node export.mjs reel` or `node export.mjs landscape` (needs Playwright and ffmpeg).
- GIFs were made from the MP4s (15 fps, 540px wide Reel / 960px wide landscape, no sound):
  `ffmpeg -i in.mp4 -vf "fps=15,scale=540:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=192[p];[b][p]paletteuse=dither=sierra2_4a" out.gif`
