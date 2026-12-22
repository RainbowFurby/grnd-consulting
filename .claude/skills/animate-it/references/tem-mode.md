# TEM mode: The Everyday Matcha brand preset for animate-it

The Everyday Matcha (TEM) is the user's own brand: a matcha brand from Petaling Jaya, Malaysia.
Site: theeverydaymatcha.com · Instagram @theeverydaymatcha · prices in RM · ships within Malaysia.
Brand details below were taken from the live site in Dec 2026; re-check the site if something looks out of date.

## Identity and voice
- Tagline: **"The Everyday Matcha, your daily comfort."** Sub-line: "Cafe-style matcha lattes at home, without the fuss."
- Feeling: "We want our brand to feel like a warm hug." Cosy, reassuring, gently funny, never preachy.
- Products: **Monday** ("The kickstarter", nutty, earthy, RM39), **Saturday** ("The slow morning", creamy, umami, ceremonial, RM59),
  **Discovery Pack** (both, RM89). Each 50g pack is about 12 cups at 4g.
- Copy cues: "Make it the proper way, or make it your way." "Can't decide between surviving the week or slipping into the weekend?"
- Only use claims the site makes (origin, no bitterness, caffeine 30-40mg). Don't invent health claims, awards or reviews.

## Mascot and logo: the sleeping fox
- A white fox asleep against a chawan of bright matcha with a cream swirl, hand-drawn in dark green crayon line,
  with pink inner ears and cheek. It stands for "finding your perfect comforting space".
- The logo is a **raster illustration**, not vector. Use the real artwork as a texture and animate around it
  (light, steam, snow, props). Do **not** redraw, rig or re-colour the fox unless the user approves it for that film.
- Source: `https://pub-e54bdcbe84874cc0ac33ed3a2b487dc0.r2.dev/The%20Everyday%20Matcha%20Logo%20with%20Tail%20(Transparent%20BG).png`
  (1758×1533, transparent). Download, downscale to ~1100px WebP, and **embed as base64** (the CDN sends no CORS headers).
- Matcha surface inside the logo (normalised image coords, u left→right, v top→bottom): centre (0.585, 0.2975),
  radii (0.28, 0.1015). Fox head about (0.47, 0.71). Use these to place things *in* the bowl or *near* the fox.
- Anything added to the art (tang yuan, props, steam) should match its style: flat fills, wobbly dark-green
  `#184824` crayon outline, small cream highlight.

## Colour
| Role | Hex |
|---|---|
| Cream (site background) | `#FFFBF7` |
| Brand green (headings, accents) | `#256639` |
| Deep forest (footer, logo line) | `#143820` / `#184824` |
| Matcha (liquid in the logo) | `#90C030` |
| Soft matcha tints | `#D4E7B0` `#C6DF98` `#E2EFC8` |
| Warm neutrals | `#F5F4F1` `#E8E6E1` |
| Text, near-black | `#1C1917` / `#292524` |
| Fox blush pink (estimated by eye) | `#F6BFCB` |

Night or festive scenes: use a **deep blue night** (sky about `#1B2E55` at the horizon to near-black navy
`#060B1A`, hills in slate blues). The TEM team's feedback: an all-green background "looks Christmassy", and the
blue makes the matcha green and the fox stand out. Keep the brand greens and cream for the artwork, text and accents.
Ground the fox: place it ON a surface with a contact shadow, never perched on a skyline (team feedback: "looks like it's floating").

## Typography
- **Antio**: the hand-lettered, uneven capitals used for headings and the wordmark. `.../Antio%20Regular.woff2`
- **Futura** (Futura Cyrillic Book): body copy. `.../FuturaCyrillicBook.woff2` (same CDN as the logo)
- Embed both as base64 `@font-face` (no CORS on the CDN). Remind the user once that the font licence should cover video use.
- Chinese text: Antio has no CJK glyphs. Use **ZCOOL KuaiLe** (Google Fonts, playful and rounded), subset with `&text=`.

## Look and motion
- Imagery: soft, painterly storybook landscapes (rolling green hills, a cottage, a stream), plus matcha powder close-ups.
- Motion is gentle and cosy: soft eases, small bobs, slow camera, nothing snappy. Warm lamp light as the key light.
- Sound: music box or soft keys in a pentatonic key, light ambience, little foley (pours, plips, whisking). Calm, never loud.

## Reference film
`films/tem-winter-solstice/film.html` (Dec 2026 Dongzhi greeting): deep-blue night, storybook hills, the real fox logo sitting in a snow bank,
tang yuan dropping into the bowl, steam that becomes the greeting. Reuse its patterns.
