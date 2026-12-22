# XYZ Labs · Happy Dongzhi: "团团圆圆 · Together, in full" (11s)

Grains of light fill the hourglass, gather into one glowing tang yuan, which splits into four equal ones
that drop into a porcelain bowl and drift together. Copy: "Wishing you a full table and a full year ahead." /
"Happy Dongzhi" / 冬至快乐 · 团团圆圆, signed XYZ Labs, "Time, engineered."

- `film.html` opens in Chrome. Click "Roll it" (turns on sound). R = replay, F = fullscreen. `?record=reel` / `?record=landscape`, `?loop`.
- `export.mjs` exports a frame-perfect MP4 with sound: `node export.mjs reel` or `node export.mjs landscape` (needs Playwright and ffmpeg).
- GIFs (15 fps, 540px Reel / 960px landscape, no sound) were made from the MP4s:
  `ffmpeg -i in.mp4 -vf "fps=15,scale=540:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=192[p];[b][p]paletteuse=dither=sierra2_4a" out.gif`
