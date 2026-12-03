# donaldbough-personal-website

Fun personal website where I'm experimenting working with GPUs through shaders, WebGL, and ThreeJS on a video game like experience in your browser.

Lab 07 is an explorable, first-person research lab and personal portfolio. It is built with vanilla JavaScript and [Three.js](https://threejs.org/) using the `WebGPURenderer`, with a WebGL2 fallback.

## Progress

### Milestone 1: Cyberpunk lab

The first explorable room: a magenta-and-cyan cyberpunk lab built with standard Three.js materials, lights and canvas textures (no custom shaders or post-processing yet), playable with a mouse and keyboard or touch controls on a phone. Captured on the WebGL2 fallback renderer.

#### Walkthrough

![Desktop walkthrough of the lab](docs/milestones/01-cyberpunk-lab/walkthrough.webp)

Higher quality: [walkthrough.mp4](docs/milestones/01-cyberpunk-lab/walkthrough.mp4)

#### Phone: look, move and tap to strum the guitar

![Phone touch controls: drag to look, joystick to move, tap to interact with the guitar](docs/milestones/01-cyberpunk-lab/mobile-tap-to-strum.webp)

Higher quality: [mobile-tap-to-strum.mp4](docs/milestones/01-cyberpunk-lab/mobile-tap-to-strum.mp4)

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

Arnold, an animated glTF barista, stands behind the espresso bar. He alternates between drinking and making espresso, and visitors can order a latte, matcha or chai. After a short preparation wait, the visitor's handheld mug gradually fills with the drink.

![Arnold the barista behind the espresso bar](docs/milestones/04-arnold-barista/arnold-barista.webp)

Higher quality: [arnold-barista.mp4](docs/milestones/04-arnold-barista/arnold-barista.mp4)

![Arnold preparing a drink behind the espresso bar](docs/milestones/04-arnold-barista/arnold-barista.jpg)

### Milestone 5: Warm Midwestern coffee studio

The cyberpunk lab is now a coffee studio and general store. Three tall west windows look out over a sunset sky, a swaying cornfield, a red barn, a grain silo and a "Welcome to Jasper, Indiana" sign. Edison pendants hang over a reclaimed-wood espresso bar with the Profitec Go, Option-O Lagom Casa and a soft-serve stand, under an amber Yellowtail `DonaldBough.com` neon sign. The hologram is amber, a single wood-cased terminal replaces the three cyberpunk terminals, and a handheld mug carries Arnold's drinks with movement-driven sloshing liquid.

The room includes cross-country and Java trophies, a Purdue corner, Purdue Hackers and health-tech displays, weight plates, and a Martin acoustic beside a Fender Hot Rod tube amp.

| | |
| --- | --- |
| ![Spawn view](docs/milestones/05-coffee-studio/01-spawn.jpg) Spawn view | ![Espresso bar and neon sign](docs/milestones/05-coffee-studio/02-espresso-bar.jpg) Espresso bar |
| ![Sunbeams through the west windows](docs/milestones/05-coffee-studio/03-sunbeams.jpg) Sunbeams through the west windows | ![Barn and silo in the cornfield](docs/milestones/05-coffee-studio/04-barn-and-silo.jpg) Barn and silo |
| ![Welcome to Jasper, Indiana sign](docs/milestones/05-coffee-studio/05-jasper-sign.jpg) Jasper sign | ![Wood-cased amber terminal](docs/milestones/05-coffee-studio/06-terminal.jpg) Terminal |
| ![Martin acoustic and Fender Hot Rod tube amp](docs/milestones/05-coffee-studio/07-guitar-and-amp.jpg) Guitar and amp | ![Oscar on his bed with the rug flat on the floor](docs/milestones/05-coffee-studio/08-oscar.jpg) Oscar's corner |
| ![Cross-country and Java trophies](docs/milestones/05-coffee-studio/09-trophies.jpg) Trophy shelves | ![Purdue memorabilia in the corner](docs/milestones/05-coffee-studio/10-purdue.jpg) Purdue corner |

#### How the studio was built

- **Rendering:** Three.js with native WebGPU when available and a WebGL2 fallback.
- **Procedural scene:** The room, window openings, props, and Indiana landscape are constructed in JavaScript. Canvas textures add wood grain, brick, signs, and text.
- **GPU effects:** TSL shaders animate thousands of instanced corn plants and give the neon beneath the counter a gentle hum with occasional flicker at one worn end.
- **Lighting:** The volumetric pass samples the sun’s shadow map so shafts of light only enter through the windows. Edison pendants warm the bar and seating areas.

### Milestone 6: Brutalist research lab

A 40-meter-wide concrete hall with an 18-meter ceiling frames Donald's 7.2-meter chest-up cyan hologram behind an angular optics desk on a stepped dais. Recessed red-orange neon, cobalt light from three overhead apertures and a handheld flashlight light the room. The perimeter holds Oscar, the Martin and Fender amp, records, the GoldenEye CRT, Purdue keepsakes, and the Hometown Hiring board.

#### How the lab was built

- **Architecture and surfaces.** Two mirrored concrete V supports with recessed neon channels frame the walkable dais beneath a coffered ceiling. Procedural normal and roughness maps define pinholes in cast concrete and tool marks in metal. The floor and dais use baked contact occlusion. On desktop, floor roughness, Fresnel reflectance, and grout control the planar reflection. Touch devices estimate the wall reflections in the surface shader.
- **Volumetric light.** A TSL pass raymarches haze up to the scene's depth. Shafts from three deep rectangular wells use penumbra and view-dependent scattering to separate their light in the haze. Instanced dust drifts through the beams, and the handheld beam samples the flashlight's shadow map.
- **Neon and projection.** The wall fixtures use the earlier flicker and surface-spill shaders. Selective bloom picks out their emissive cores, the animated CRT and the depth-mapped point-cloud hologram.

## Roadmap

### Continuing technical goals

- **Graphics:** real models (glTF), better materials, post-processing (bloom, film grain, vignette).
- **GPU programming:** compute-shader dust particles in TSL / WGSL.
- **On-device AI:** an in-browser LLM via WebLLM to answer questions at the terminal and drive Oscar's behavior with tool calling.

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

### Controls

| Key | Action |
| --- | --- |
| Mouse | Look around |
| W A S D | Move |
| Shift | Sprint |
| E | Interact / close |
| F | Toggle flashlight |
| Esc | Release the mouse; click Resume to return |

On phones and tablets, drag on the left to move and on the right to look. The MOVE and LOOK hints fade after 2.5 seconds of movement. Tap the scene to interact or use the on-screen buttons to interact and toggle the flashlight. Phones render at a lower resolution with smaller shadow maps.

### Project structure

```
index.html            Page shell, HUD markup and the Three.js import map
css/style.css         HUD, overlay and inspect panel styles
src/
  main.js             Entry point: creates everything and runs the frame loop
  content.js          Personal text shown in the lab
  core/renderer.js    WebGPURenderer setup and resizing
  core/device.js      Touch-device detection and per-device quality settings
  core/post.js        Surface pass, bloom and fog composition
  core/volumetricFog.js  Depth-clipped haze, cobalt shafts and shadowed flashlight beam
  input/touchControls.js  Touch drag zones, gestures and buttons
  player/
    player.js         Pointer-lock / touch look, WASD / joystick movement, collisions, head bob
    flashlight.js     Handheld model, spotlight and volume uniforms
  interaction/
    interactions.js   Raycast from the crosshair and show keyboard or touch interaction hints
  ui/hud.js           Small wrapper around the HTML HUD elements
  world/
    lab.js            Assembles the room, lighting and props
    layout.js         Room dimensions, palette and overhead light positions
    room.js           Concrete architecture, service fixtures and neon
    concrete.js       Concrete material and floor reflections
    lighting.js       Cobalt overhead lights, local accents and environment lighting
    neon.js           Architectural strips with procedural flicker and light spill
    textures.js       Procedural canvas textures for concrete, wood, signs and screens
    materials.js      Shared materials and a small mesh helper
    props/            Desk, projection stand, terminal, personal keepsakes, Oscar and side coffee station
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
