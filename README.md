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

### Milestone 6: Brutalist space observatory

A panoramic observation window overlooks a procedurally shaded ringed planet and deep space. The 12 × 12 meter personal research studio has a 5.4-meter coffered ceiling and mirrored concrete V supports with recessed magenta neon. A pink Yellowtail `Donaldbough.com` tube sign hangs above the window. Donald's life-sized, full-body cyan hologram stands on a small projection platform, with an open floor around it. The espresso station and Oscar frame the entrance view on the left. On the right, framed album covers hang above the guitar, and a charcoal console holds the turntable, GoldenEye CRT, and N64. Displays line the perimeter, and a compact terminal workbench occupies the rear wall.

#### How the observatory was built

- **Architecture and surfaces.** Procedural geometry forms the window, concrete supports, coffers, and projection platform. Concrete and metal retain their normal and roughness maps, bevels, and contact occlusion. Desktop floor reflections use a roughness-filtered planar reflection with Fresnel weighting. Touch devices estimate architectural neon reflections in the surface shader.
- **Window light and atmosphere.** A cool directional light casts long shadows through the window frame. The raymarched haze projects through the full window opening and samples the directional shadow map so the mullions and supports break up the light. It also samples the flashlight's shadow map. Marching stops at the room boundary, and dust drifts through the projected window light.
- **Neon and projection.** Yellowtail lettering is converted into curved tube centerlines by `tools/neon_sign.py` using Pillow and NumPy. Round tubes sit in the architectural recesses, with white-hot centers, magenta edges, brightness hum, and selective bloom. The depth-mapped hologram retains scanlines, proximity glitches, and camera-facing rotation. Within interaction range, a floating bubble shows three pulsing dots. Browser-local LLM integration is deferred.
- **Space view.** A procedural star texture, banded sphere shader, and concentric ring shader create the view beyond the window. The scene uses no GLB assets.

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
  core/volumetricFog.js  Depth-clipped haze, window shafts and shadowed flashlight beam
  input/touchControls.js  Touch drag zones, gestures and buttons
  player/
    player.js         Pointer-lock / touch look, WASD / joystick movement, collisions, head bob
    flashlight.js     Handheld model, spotlight and volume uniforms
  interaction/
    interactions.js   Raycast from the crosshair and show keyboard or touch interaction hints
  ui/hud.js           Small wrapper around the HTML HUD elements
  world/
    lab.js            Assembles the room, lighting and props
    layout.js         Room dimensions, palette and window light positions
    room.js           Concrete architecture, service fixtures and neon
    observatory.js    Panoramic window, cursive neon tubes and procedural space view
    concrete.js       Concrete material and floor reflections
    lighting.js       Directional window light, local accents and environment lighting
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
