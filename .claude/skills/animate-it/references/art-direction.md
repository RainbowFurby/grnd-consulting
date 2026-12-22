# Art direction: the full checklist

Why code-made films look "AI": everything is perfect, centred, evenly timed and generic, it floats in
a void, and it beeps. Real things are imperfect, specific, set somewhere, and they sound real.
Use this file in Phase 1.5 to write the art direction brief, and again in the Phase 3.5 storyboard review.

## 1. Essence: the one human truth
Write one sentence: *what does this moment mean to the people watching?* Not what happens, what it means.
- Product demo: "it moves" → essence: "it saves me the Sunday-night dread".
- Dongzhi: "tang yuan in a bowl" → essence: "everyone comes home to one table".
Then pick the **single image** that carries it (four bowls meeting, a hand passing a bowl, an empty chair being filled).
An object turning in a void has no essence. A gesture, a relationship or a before/after does.
Research the audience's culture for the occasion (what they actually do, eat, say, colours that mean luck vs
mourning) and use one specific, authentic detail rather than a generic symbol.

## 2. Visual language: commit to one
Half-realistic is the worst outcome (uncanny). Choose and name one:
| Language | Feels | Use when |
|---|---|---|
| Photoreal still life | premium, tactile | food, product, material; needs HDRI, real textures, lens pass |
| Soft 3D / clay | warm, playful | characters, explainers; matte materials, rounded forms, bright key |
| Graphic / flat motion | confident, brand-led | type-led pieces, data, logos; 2D shapes, bold colour, crisp easing |
| Ink-wash / paper-cut / risograph | crafted, cultural | festivals, heritage, emotion; paper grain, misregistration, brush edges |
| Abstract light / particles | futuristic, conceptual | tech, AI, "the idea of" something; restraint, one colour, darkness |
If true photorealism is required (food pouring, people, fabric), say honestly that code-rendered 3D has a ceiling and
offer the **hybrid** route: real footage (shot on a phone, or generated with a video model, e.g. via the
wan-video-director skill) plus this pipeline for the brand mark, type, sound and grade.

## 3. Reference board (3–5 refs, in words)
For each: what it is, and the one thing to borrow. E.g. "Wong Kar-wai *In the Mood for Love*: warm practical
light, steam, slow time"; "a Japanese ceramics catalogue: one window light, generous negative space";
"Hermès holiday films: one handmade, imperfect object". Borrow a quality, never copy a frame or a brand look.

## 4. Imperfection: the "made by a person" pass (pick at least 3)
- Shape: no perfect spheres or circles; add noise displacement, slight asymmetry, size variation.
- Surface: texture and wear (glaze pooling, flour dusting, fingerprints, paper grain, fabric weave), roughness variation.
- Hand-made marks: brush bands with wobble, hand-lettered or calligraphic accents, a seal stamp.
- Timing: uneven beats (things land at 0.17, 0.23, 0.15s apart, not a metronome), one late arrival.
- Placement: off-centre composition with intent (rule of thirds, leading lines), not everything centred.
- Camera: subtle handheld drift (low-frequency noise on position/rotation), a focus pull, a slight overshoot.

## 5. Set and props: put it somewhere
No subject floats in a void unless the void IS the idea. Choose a surface (wood grain, linen, stone, paper) and
1–3 props that tell the story (spoon and ginger slices; a second cup hinting at a guest). Ground everything with a
contact shadow or ambient occlusion.

## 6. Light: motivated, one source
Name the light's source in the world (window at 4pm, a pendant lamp, a phone screen, candle). Warm key and
cool fill (or the reverse), real soft shadows, and rim light on steam, hair or edges. Use an HDRI or
RoomEnvironment for reflections: reflections on glossy surfaces are the strongest realism cue.

## 7. Sound plan: real beats synthetic
List each key action and its sound. Prefer **real recorded foley** (CC0 from Freesound or similar, or the user's own
recordings): porcelain clink, pour, cloth, footsteps, room tone, distant voices. Keep synthesis for musical stings
and abstract pieces. Always include room tone; plan one moment of near-silence before the payoff.
Credit any non-CC0 sound and record its licence in the README.

## 8. Grade and lens finish
- Colour: pick a grade in words ("warm tungsten highlights, teal-leaning shadows, lifted blacks") and stay brand-true on logo colours.
- Lens: shallow depth of field, gentle vignette, fine film grain (animated, ~3–5% strength), slight halation on highlights,
  optional 0.5px chromatic aberration at the edges. Subtle: if anyone notices the effect, it is too strong.

## 9. Restraint
Cut one element that isn't serving the essence. Hold one beat longer than feels comfortable. Let the final
frame breathe with negative space around the copy.

## Brief template (send this to the user in Phase 1.5)
```
ART DIRECTION
Essence: <one sentence>
Key image: <the single image that carries it>
Visual language: <one, from the table> (+ hybrid route if photoreal is needed)
References: <3–5, each with the quality borrowed>
Set & props: <surface + 1–3 props>
Light: <source, warm/cool, time of day>
Imperfections: <at least 3 specific ones>
Sound: <key real sounds + room tone + the silent beat>
Grade & lens: <grade in words; DoF, grain, vignette>
Cut for restraint: <what we are leaving out>
```
