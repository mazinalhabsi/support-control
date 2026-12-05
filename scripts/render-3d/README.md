# Talaqa 3D object set

Every 3D icon in the app (`src/assets/3d/*.webp`) is modelled in code here and rendered offline
with three.js: no stock art, no icon packs.

- `icons.js` holds the objects and `icons-ui.js` the interface set (audio, slow playback,
  listening, tips, warnings, right/wrong, retry, the seven exercise types, settings, backup,
  speaker cameos). `icons.js` holds the models: the six level medallions (engine-turned enamel in the level's
  colour under a clear coat, rose bronze for A, platinum for B, gold for C, the code in polished metal and
  one pip per level), the gold Talaqa coin for XP (the logo in polished relief on a matt sunburst field), the section objects (astrolabe, books,
  flashcards, metronome, microphone, open book, arch, letter tiles, wax seal, compass, headphones),
  the studio modes and the goal objects. Letters on the tiles and the seal are extruded from the
  real Bodoni Moda and Kufam outlines, the level codes from Instrument Sans.
- `lib.js` is the studio: one material palette (lacquer, brass, rose bronze, platinum, porcelain, paper, guilloché enamel drawn on a canvas) with
  micro-surface roughness (brushed for brass), a room environment for lacquer and a jeweller's
  light box for metals so brass reads gold on every face, a soft key light, a warm bounce light,
  a contact shadow with occlusion, and framing from each object's projected silhouette so every
  icon fills the frame the same way.
- `render.mjs` drives headless Chromium (WebGL2 works on SwiftShader), renders each object at
  1024 px and writes a 512 px WebP and a 160 px one (`small/`, used for icons up to 80 px).

```bash
./scripts/render-3d/fetch-assets.sh              # HDRs, fonts, opentype.js into .cache/
node scripts/render-3d/render.mjs                 # all icons
node scripts/render-3d/render.mjs streak xp --sheet /tmp/sheet.png   # some icons + a contact sheet
```

To add an object, write a builder in `icons.js` or `icons-ui.js` that returns `{ obj, view }`,
add its name to `ICONS` / `UI_ICONS`, render it, and add the name to `IconName` in
`src/components/Icon3D.tsx`.
