# XYZ Labs · Happy Dongzhi v2: "The last one home" (12s)

Top-down still life on a walnut table in warm window light. Four Chinese bowls of tang yuan slide in from the four
edges; the last one arrives late and nudges the others with a clink. A hush, then the greeting.

- `film.html` (built, self-contained, sounds embedded). Open in Chrome, click "Roll it". `?record=reel|landscape`, `?loop`.
- `src/film.template.html` + `src/build.py`: edit the template, then `python3 src/build.py` to rebuild film.html.
- `export.mjs`: `node export.mjs reel` / `node export.mjs landscape` gives a frame-perfect MP4 with sound (Playwright + ffmpeg).

## Sound credits (all CC0, Freesound previews, trimmed)
- Ceramic clank and sliding over wooden table: freesound.org/s/264757 (slide1–4, clank)
- ceramicCups7: freesound.org/s/214193 (clink)
- Room tone, small room, quiet, distant kitchen activity: freesound.org/s/451104 (room)
- Large crowd far away (low-passed, very low): freesound.org/s/360702 (voices)
