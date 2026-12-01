# donaldbough-personal-website

Fun personal website where I'm experimenting working with GPUs through shaders, WebGL, and ThreeJS on a video game like experience in your browser.

The site is a neon, magenta-and-cyan cyberpunk first-person laboratory ("Lab 07"), built with vanilla JavaScript and [Three.js](https://threejs.org/) using the `WebGPURenderer` (it falls back to WebGL2 automatically when WebGPU isn't available).

## Controls

| Key | Action |
| --- | --- |
| Mouse | Look around |
| W A S D | Move |
| Shift | Sprint |
| E | Interact / close |
| F | Toggle flashlight |
| Esc | Release the mouse; click Resume to return |

On phones and tablets: drag on the left to move and on the right to look. The MOVE and LOOK hints fade after 2.5 seconds of movement, but dragging still works. Tap anywhere in the scene to interact, or use the on-screen buttons to interact or toggle the flashlight. Phones render at a lower resolution with smaller shadow maps to keep the frame rate up.

## Progress

### Milestone 1: Cyberpunk lab

The first explorable room: a magenta-and-cyan cyberpunk lab built with standard Three.js materials, lights and canvas textures (no custom shaders or post-processing yet), playable with a mouse and keyboard or touch controls on a phone. Captured on the WebGL2 fallback renderer.

#### Walkthrough

![Desktop walkthrough of the lab](docs/milestones/01-cyberpunk-lab/walkthrough.webp)

Higher quality: [walkthrough.mp4](docs/milestones/01-cyberpunk-lab/walkthrough.mp4)

#### Phone: look, move and tap to strum the guitar

![Phone touch controls: drag to look, joystick to move, tap to interact with the guitar](docs/milestones/01-cyberpunk-lab/mobile-tap-to-strum.webp)

Higher quality: [mobile-tap-to-strum.mp4](docs/milestones/01-cyberpunk-lab/mobile-tap-to-strum.mp4)

#### Screenshots

| | |
|---|---|
| ![Title screen](docs/milestones/01-cyberpunk-lab/00-title.jpg) Title screen | ![Spawn view](docs/milestones/01-cyberpunk-lab/01-spawn.jpg) Spawn view |
| ![Neon DONALDBOUGH.COM sign over the door](docs/milestones/01-cyberpunk-lab/02-door-sign.jpg) Neon sign over the door | ![Terminals](docs/milestones/01-cyberpunk-lab/03-terminals.jpg) Terminals |
| ![Photo wall](docs/milestones/01-cyberpunk-lab/04-photo-wall.jpg) Photo wall | ![Oscar on his bed](docs/milestones/01-cyberpunk-lab/05-oscar.jpg) Oscar |
| ![Guitar inspect panel](docs/milestones/01-cyberpunk-lab/07-guitar-inspect.jpg) Guitar inspect panel | ![Phone title screen](docs/milestones/01-cyberpunk-lab/08-mobile-title.jpg) Phone title screen |
| ![Phone: aiming at the guitar lights up the hand button](docs/milestones/01-cyberpunk-lab/09-mobile-aim.jpg) Phone: hand button lights up on a target | ![Phone: guitar inspect panel](docs/milestones/01-cyberpunk-lab/10-mobile-inspect.jpg) Phone: guitar inspect panel |

### Milestone 2: Improved neon lighting

The neon lighting moved beyond static glow textures: selective HDR bloom, shader-driven neon tubes with flicker and a dying segment, and colored light spill across the floor, walls and ceiling. Captured on the WebGL2 fallback renderer.

![Neon lighting pan across the lab](docs/milestones/02-improved-neon-lighting/neon-lighting.webp)

Higher quality: [neon-lighting.mp4](docs/milestones/02-improved-neon-lighting/neon-lighting.mp4)

![Zoomed-in before-and-after comparison of the improved neon lighting](docs/milestones/02-improved-neon-lighting/neon-before-after.jpg)

### Milestone 3: Donald hologram

A life-size hologram of Donald stands beside the lab bench. It is rendered in TSL as roughly 6,000 camera-facing points displaced by a depth map, with scanlines, rim light, proximity glitches and selective bloom. The hologram rotates to face the visitor.

![Donald hologram point cloud](docs/milestones/03-donald-hologram/donald-hologram.webp)

Higher quality: [donald-hologram.mp4](docs/milestones/03-donald-hologram/donald-hologram.mp4)

![Close view of the Donald hologram](docs/milestones/03-donald-hologram/donald-hologram.jpg)

### Milestone 4: Arnold the barista

Arnold, an animated glTF barista, stands behind the espresso bar. He alternates between drinking and making espresso, and visitors can order a latte, matcha or chai. The finished drink appears in a cup on the bar.

![Arnold the barista behind the espresso bar](docs/milestones/04-arnold-barista/arnold-barista.webp)

Higher quality: [arnold-barista.mp4](docs/milestones/04-arnold-barista/arnold-barista.mp4)

![Arnold preparing a drink behind the espresso bar](docs/milestones/04-arnold-barista/arnold-barista.jpg)

## Roadmap

### Milestone 5: Warm Midwestern coffee studio

Replace the cyberpunk laboratory entirely with a warm Midwestern coffee studio / country-house general-store hybrid that reflects Donald being from Indiana.

- **Environment:** wood, brick, aged materials and soft cream surfaces; large windows overlooking an Indiana cornfield at sunset; warm amber, yellow and orange lighting. Keep neon as an accent, but shift away from magenta/cyan cyberpunk toward the warmth of a Buck Mason store. Avoid making the space feel too modern: retain a touch of country-house character through rustic wood, vintage details and a slightly lived-in feel. Outside the windows, include a "Welcome to Jasper, Indiana" sign and a barn and grain silo out in the cornfield.
- **Espresso bar:** transform the current lab bench into an espresso bar with a silver **Profitec Go** espresso machine and an **Option-O Lagom Casa** grinder. Use the real product branding.
- **Barista hologram:** place Donald’s hologram behind the espresso bar as a static order-taker. Interacting with it should let visitors order a latte, matcha or black coffee.
- **Sign:** move the neon `DONALDBOUGH.COM` sign from above the door to the wall behind the espresso bar. Restyle it in a warm amber/orange western or Ralph Lauren-inspired cursive typeface.
- **Carry-forward props:** keep Oscar, the guitar, the personal photo wall and the Donald hologram. Change the hologram from cyan to warm amber so it fits the new environment. Remove or restyle obviously laboratory-specific pieces such as glassware, industrial pipes and cyberpunk terminals.
- **Music wall:** add a vinyl display using the exact album art, without bundling or playing copyrighted audio. Inspecting each album can show its personal note:
  - Foo Fighters — *The Colour and the Shape*: I saw Foo Fighters for my 21st birthday, and later saw Dave Grohl's daughter Violet's band at a local show in NYC.
  - Metallica — *Kill 'Em All*: I saw Metallica for free in Indianapolis while working at Salesforce because Metallica was a Salesforce customer.
  - blink-182 — *Dude Ranch*: my cousin burned this CD for my 13th birthday, and I listened to it every summer driving to work.
- **Bookshelf:** model individual book spines for:
  - *The Reformatory* — Tananarive Due
  - *The Only One Left* — Riley Sager
  - *Hidden Pictures* — Jason Rekulak
  - *Doctor Sleep* — Stephen King
  - *The Waste Lands* — Stephen King
  - *The Drawing of the Three* — Stephen King
  - *The Gunslinger* — Stephen King
  - *The Shining* — Stephen King
  - *Science and Development of Muscle Hypertrophy* — Brad Schoenfeld
  - *The River of Doubt* — Candice Millard
  - *Never Finished* — David Goggins
  - *Can't Hurt Me* — David Goggins
  - *Elon Musk* — Walter Isaacson

### Continuing technical goals

- **Graphics:** real models (glTF), better materials, post-processing (bloom, film grain, vignette).
- **GPU programming:** compute-shader dust particles and volumetric flashlight beams in TSL / WGSL.
- **On-device AI:** an in-browser LLM via WebLLM to answer questions on the terminals and drive Oscar's behavior with tool calling.

## Technical details

No bundler, no build step, no backend: Three.js r187 is vendored unmodified in `vendor/three/` under the MIT license and loaded through an [import map](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/script/type/importmap) in `index.html`. To upgrade, download the `three` npm tarball and replace the files in `vendor/three/` that the import map and addons use.

### Running locally

ES modules need to be served over HTTP (opening `index.html` directly from disk won't work). Any static file server works, for example:

```sh
python3 -m http.server 8080
# or
npx serve .
```

Then open <http://localhost:8080>. Use a recent Chrome or Edge for WebGPU; the renderer backend in use is shown in the top-left corner.

### Project structure

```
index.html            Page shell, HUD markup and the Three.js import map
css/style.css         HUD, overlay and inspect panel styles
src/
  main.js             Entry point: creates everything and runs the frame loop
  content.js          All personal text shown in the lab (edit me!)
  core/renderer.js    WebGPURenderer setup and resizing
  core/device.js      Touch-device detection and per-device quality settings
  input/touchControls.js  Touch drag zones, gestures and buttons
  player/
    player.js         Pointer-lock / touch look, WASD / joystick movement, collisions, head bob
    flashlight.js     Camera-mounted, shadow-casting spotlight
  interaction/
    interactions.js   Raycast from the crosshair and show keyboard or touch interaction hints
  ui/hud.js           Small wrapper around the HTML HUD elements
  world/
    lab.js            Assembles the room, lighting and props (the layout lives here)
    room.js           Floor, walls, ceiling, pipes and the door
    lighting.js       Magenta and cyan ceiling panels (one flickers), door pulse light, fog, environment
    neon.js           Neon tubes and additive glow halos (a cheap stand-in for bloom)
    textures.js       Procedural canvas textures (tiles, paint, screens, signs, photo placeholders)
    materials.js      Shared materials and a small mesh helper
    props/            One file per object: terminals, guitar, photos, Oscar, lab bench, shelf
assets/               Photos, models and audio
```

#### Assets

- `photos/` contains the photos referenced by `src/content.js`.
- `albums/` contains the album covers referenced by `src/content.js`.
- `models/` is for future glTF models.
- `audio/` is for future sounds.
- `social/` holds the link-preview image (`og-image.jpg`, 1200×630), the Apple touch icon and the favicon. The Open Graph and `twitter:` tags in `index.html` use absolute `https://donaldbough.com/` URLs, because link-preview crawlers can't resolve relative ones.

### Adding a prop

Each prop module exports a function returning:

```js
{
  object,          // a THREE.Object3D to add to the scene
  interactables,   // [{ object, title, body, onInteract? }]
  update,          // optional (dt, elapsed, { playerPosition }) => void
  solid,           // optional: true to block the player with its bounding box
}
```

Then place it in `src/world/lab.js`.

### Adding photos

Put images in `assets/photos/` and set the `src` of an entry in `content.photos` in `src/content.js`, e.g. `src: 'assets/photos/oscar.jpg'`. Each frame resizes to its photo's aspect ratio. Before committing, shrink photos and strip their metadata (phone photos carry GPS location), e.g. `convert in.jpeg -auto-orient -resize 1024x1024\> -strip -quality 82 assets/photos/out.jpg`.
