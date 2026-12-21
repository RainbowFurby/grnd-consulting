# XYZ mode — XYZ Labs brand preset for animate-it

Source: XYZ Labs Brand Guidelines v1.0 (June 2026), as captured in the `xyzdesign` skill.
If the `xyzdesign` skill is available, its `references/brand-guidelines.md` is the
master copy: read it and prefer it where the two disagree.

## Identity

- Product studio: SaaS · Apps · Workflow. Est. 2026. Audience: SME owners and ops managers in Malaysia.
- Tagline: **"Time, engineered."** Alt line: "We build the apps that give time back."
- Voice for any on-screen copy: short, confident, technical-but-warm. No em dashes, no corporate filler.

## Colour (pick ONE accent per film; default Indigo)

| Token | Hex | Role in a film |
|---|---|---|
| Ink 900 | `#0B0B0F` | Default background / void. Hero and title moments live here |
| Ink 800 / 700 / 600 | `#141419` `#1E1E25` `#2A2A33` | Surfaces, floors, secondary geometry |
| Gray 400 | `#9A9AA3` | Captions and labels on dark |
| Gray 300 (Mist) | `#C3C3CA` | Lines, dividers, rim light tint |
| Paper | `#FAFAFB` | Light scenes, top triangle of the mark on ink |
| White | `#FFFFFF` | Sparingly: highlights, key-light glints |
| **Indigo** (default accent) | `#545FEC` | The ONE thing the eye should land on |
| Cobalt (alt) | `#0073E8` | Only if asked |
| Violet (alt) | `#9147D6` | Only if asked |

Rules:
- Ink and Paper do the heavy lifting. Accent covers ≲15% of any frame: the lower triangle,
  one highlight, the key-light glow, the "X" of the wordmark. Never mix accents.
- Lighting maps cleanly onto the Director rules: the key light / brightest point should
  sit on (or be tinted by) the accent element. Everything else stays in Ink.
- Use a colour-preserving tone mapper (`THREE.NeutralToneMapping`) so the final frame
  reads as the true brand hex, not an ACES-shifted version.

## Typography

- **Sora** (300–800): headlines, taglines, display text. Display: weight 700, letter-spacing -0.03em.
- **JetBrains Mono** (400–600): eyebrows, labels, data, timestamps, "LABS". Uppercase, +0.14–0.42em tracking.
- Load both from Google Fonts with a `<link>` (this is the one allowed exception to
  "no external assets"; say so in the Director Notes). Fallbacks: `Sora, "Century Gothic", system-ui, sans-serif`
  and `"JetBrains Mono", Consolas, ui-monospace, monospace`. Wait for `document.fonts.ready` before the first text reveal.
- Render text as a DOM overlay (or CanvasTexture) driven by the master clock, so it stays crisp and in sync.

## The logo mark — never redraw, rotate at rest, or skew

SVG geometry (viewBox 100 × 120):
- top triangle `8,14 92,14 50,60`
- bottom triangle `8,106 92,106 50,60`

In Three.js world units (pinch point at the origin, 1 unit = 50 SVG units):
- top: `(-0.84, 0.92) (0.84, 0.92) (0, 0)`
- bottom: `(-0.84, -0.92) (0.84, -0.92) (0, 0)`

Build each as a `THREE.Shape` and use `ShapeGeometry` or a shallow `ExtrudeGeometry`
with **no bevel** (a bevel blunts the pinch point). The mark can move, tumble and
assemble during motion, but its **resting** frame must be the exact geometry,
upright, unskewed, with the triangles touching at one point.

Approved colourways:
1. On ink (default): top Paper/White, bottom accent, on Ink 900.
2. On light: top Ink 900, bottom accent, on Paper.
3. On accent: top White, bottom White @ 50%, on the accent colour.

Wordmark lockup: "XYZ" in Sora Bold with the X in the accent, YZ in the text colour;
"LABS" in JetBrains Mono, uppercase, +0.42em tracking. Gap between mark and word = mark width ÷ 2.
Keep clear space around the mark of at least one bar height.

## Motion vocabulary (how XYZ moves)

- **The pinch** is the brand moment: things converge to a single point, then resolve.
  Use it for reveals, transitions and the end beat.
- Motion is precise and engineered: expo/cubic ease-outs, a crisp snap, then a short,
  well-damped settle. Not bouncy or cartoonish.
- "Time" motifs: a grain or stream of light falling through the pinch, ticks, counters.
- Optional texture: a faint dot grid on Ink 900 (4–5% opacity, radially masked).

## Sound palette

- Low, clean drone (sine/triangle ~55 Hz plus a fifth), lowpassed: calm and technical.
- The snap/pinch: a short sub thump + a tight high click + a soft glassy shimmer with reverb.
- Time motifs: very quiet high ticks; type-on text gets soft key clicks.
- Resolve on a consonant pad or chime. Nothing harsh, no stock "whoosh" overload.

## Content guardrails (from the XYZ content rules)

- No client names, figures, pricing or contract details unless Clement has approved them.
  Use clear placeholders like `[real stat needed]` instead of inventing numbers.
- Never invent testimonials or opinions and present them as Clement's.
- Do not mention AI-assisted building in any on-screen copy.

## Output defaults in XYZ mode

- Default format: 9:16 for Reels (1080×1920) with a 16:9 (1920×1080) variant via the same file.
- Keep the final 1.5–2 s a clean, still-ish hold so the film can be cut or looped.
