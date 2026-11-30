// All of the personal text shown in the lab lives here, so it is easy to edit
// (and, later on, easy to hand to an in-browser LLM as a knowledge base).

export const content = {
  terminal: {
    title: 'Lab Terminal',
    body: 'DONALD BOUGH — software engineer. This lab is my playground for 3D graphics, GPU programming and on-device AI. More terminals coming online soon.',
    screen: [
      'LAB 07 // RESEARCH TERMINAL',
      '',
      '> whoami',
      'donald bough',
      '> ls ./interests',
      'graphics  gpu  ai  guitar',
      '> status',
      'WebGPU ........ ONLINE',
      'WebLLM ........ PENDING',
    ],
  },
  terminalGpu: {
    title: 'GPU Diagnostics',
    body: 'Reserved for upcoming experiments: compute-shader dust particles and volumetric flashlight beams written in WGSL / TSL.',
    screen: [
      'GPU DIAGNOSTICS',
      '',
      '> compute.dust ...... TODO',
      '> volumetrics ....... TODO',
      '> shadows ........... OK',
      '> renderer .......... {backend}',
    ],
  },
  terminalAi: {
    title: 'AI Core',
    body: 'Soon this terminal will run a language model directly in your browser with WebLLM. Ask it about me, or ask it what Oscar is up to.',
    screen: [
      'AI CORE v0.0.1',
      '',
      '> load model',
      'ERR: model not installed',
      '> eta',
      'soon(tm)',
    ],
  },
  guitar: {
    title: 'Guitar',
    body: 'My guitar. It strums an E major chord every time you interact with it.',
  },
  oscar: {
    title: 'Oscar',
    body: 'Oscar, my miniature dachshund and Head of Lab Security. Very good boy. Will accept treats as payment.',
  },
  labBench: {
    title: 'Espresso Bar',
    body: 'The old lab bench is becoming an espresso bar, now with a Profitec Go espresso machine and an Option-O Lagom Casa grinder.',
  },
  coffeeMachine: {
    title: 'Profitec Go',
    body: 'A silver Profitec Go espresso machine, ready to pull a shot.',
  },
  coffeeGrinder: {
    title: 'Option-O Lagom Casa',
    body: 'An Option-O Lagom Casa grinder for single-dose espresso grinding.',
  },
  bookshelf: {
    title: 'Bookshelf',
    body: 'Books I have read, pulled from my Goodreads shelf.',
  },
  hologram: {
    title: 'Donald (Hologram)',
    body: 'I hope you enjoy the experience! I’m made of 6,000 dots rendered in real time. Interact with some other things in the room too.',
  },
  arnold: {
    title: 'Arnold the Barista',
    body: 'I took a break from acting to come here, being Donald’s favorite bodybuilder. And to make his espresso of course. Can I make you anything?',
  },
  door: {
    title: 'Sealed Door',
    body: 'ACCESS DENIED. More rooms are under construction.',
  },
  albums: [
    {
      title: 'Foo Fighters — The Colour and the Shape',
      body: 'I saw Foo Fighters for my 21st birthday, and later saw Dave Grohl\'s daughter Violet\'s band at a local show in NYC.',
      src: 'assets/albums/foo-fighters-the-colour-and-the-shape.jpg',
    },
    {
      title: 'Metallica — Kill \'Em All',
      body: 'I saw Metallica for free in Indianapolis while working at Salesforce because Metallica was a Salesforce customer.',
      src: 'assets/albums/metallica-kill-em-all.jpg',
    },
    {
      title: 'blink-182 — Dude Ranch',
      body: 'My cousin burned this CD for my 13th birthday, and I listened to it every summer driving to work.',
      src: 'assets/albums/blink-182-dude-ranch.jpg',
    },
  ],
  books: [
    ['The Reformatory', 'Tananarive Due'],
    ['The Only One Left', 'Riley Sager'],
    ['Hidden Pictures', 'Jason Rekulak'],
    ['Doctor Sleep', 'Stephen King'],
    ['The Waste Lands', 'Stephen King'],
    ['The Drawing of the Three', 'Stephen King'],
    ['The Gunslinger', 'Stephen King'],
    ['The Shining', 'Stephen King'],
    ['Science and Development of Muscle Hypertrophy', 'Brad Schoenfeld'],
    ['The River of Doubt', 'Candice Millard'],
    ['Never Finished', 'David Goggins'],
    ["Can't Hurt Me", 'David Goggins'],
    ['Elon Musk', 'Walter Isaacson'],
  ],
  photos: [
    { title: 'Hong Kong', body: 'Victoria Harbour, Hong Kong.', src: 'assets/photos/hong-kong.jpg' },
    { title: 'Oscar, Off Duty', body: 'Oscar on his blanket, surrounded by his toys.', src: 'assets/photos/oscar.jpg' },
    { title: 'Splash Mountain', body: 'Splash Mountain at Disneyland with friends.', src: 'assets/photos/splash-mountain.jpg' },
  ],
};
