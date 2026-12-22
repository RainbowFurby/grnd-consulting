# XYZ Labs · Happy Dongzhi: "The Bowl" (11.5s)

An empty Chinese porcelain bowl (blue-and-white bands in XYZ Indigo) with the XYZ mark at its base. A first drop,
then warm ginger soup pours in and four tang yuan drop in one by one. Steam rises as the camera pulls back and the greeting appears:
"Wishing you a full table and a full year ahead." / "Happy Dongzhi" / 冬至快乐 · 团团圆圆, signed XYZ Labs, "Time, engineered."

- `film.html` opens in Chrome. Click "Roll it" (turns on sound). R = replay, F = fullscreen. `?record=reel` / `?record=landscape`, `?loop`.
- `export.mjs` exports a frame-perfect MP4 with sound: `node export.mjs reel` or `node export.mjs landscape` (needs Playwright and ffmpeg).
- GIFs (15 fps, 540px Reel / 960px landscape, no sound) were made from the MP4s:
  `ffmpeg -i in.mp4 -vf "fps=15,scale=540:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=192[p];[b][p]paletteuse=dither=sierra2_4a" out.gif`
