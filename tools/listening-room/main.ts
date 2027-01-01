// The listening room: every track and sound on a button, through the same mixer the game uses.
import { GameAudio, TRACKS, type SoundName, type TrackName } from '../../game/audio/GameAudio';
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T,
  audio = new GameAudio(),
  note = $('note');
const make = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', cls = '') => {
  const e = document.createElement(tag);
  e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
const button = (text: string, run: () => void, cls = '') => {
  const b = make('button', text, cls);
  b.type = 'button';
  b.onclick = run;
  return b;
};

const ABOUT: Record<TrackName, string> = { zone: 'The road', boss: 'The bosses', gates: 'Act 3' };
const PLACES: [number, string][] = [
  [0, 'Intro'],
  [4, 'Drums'],
  [20, 'Second verse'],
  [44, 'Bare'],
  [52, 'Full'],
];
let current: TrackName | null = null,
  near = false;
const rows = {} as Record<
  TrackName,
  { go: HTMLButtonElement; canvas: HTMLCanvasElement; shape: number[]; bars: number }
>;

async function play(name: TrackName, bar = 0) {
  void audio.unlock();
  const row = rows[name],
    other = current !== name;
  if (other) {
    current = name;
    row.go.textContent = 'Loading';
    for (const k in rows) if (k !== name) rows[k as TrackName].go.textContent = 'Play';
    audio.music(name, 0.3);
  }
  const buffer = await audio.prepare(name);
  if (current !== name) return;
  if (!buffer) {
    row.go.textContent = 'Play';
    current = null;
    note.textContent = 'The track did not load. Check your connection and press Play again.';
    audio.music(null);
    return;
  }
  note.textContent = '';
  row.go.textContent = 'Stop';
  if (bar || !other) setTimeout(() => audio.engine?.jump(bar), other ? 60 : 0);
}
const stop = () => {
  if (current) rows[current].go.textContent = 'Play';
  current = null;
  audio.music(null, 0.4);
};
function outline(b: AudioBuffer) {
  const d = b.getChannelData(0),
    from = 0.26 * b.sampleRate,
    n = Math.floor(((b.duration - 1.75) * b.sampleRate) / 480),
    o: number[] = [];
  for (let i = 0; i < 480; i++) {
    let m = 0;
    for (let j = 0; j < n; j += 7) m += d[(from + i * n + j) | 0] ** 2;
    o.push(Math.sqrt((m / n) * 7));
  }
  const top = Math.max(...o);
  return o.map(v => (v / top) ** 1.5);
}

for (const name of Object.keys(TRACKS) as TrackName[]) {
  const t = TRACKS[name],
    bars = t.sections.at(-1)!.to,
    box = make('section', '', 'track'),
    top = make('div', '', 'top'),
    jumps = make('div', '', 'jumps'),
    marks = make('div', '', 'marks'),
    canvas = make('canvas'),
    go = button('Play', () => (current === name ? stop() : void play(name)), 'go');
  go.setAttribute('aria-label', `Play or stop ${t.name}`);
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', `Loudness of ${t.name} from start to end. Click to jump.`);
  canvas.onclick = e => {
    const r = canvas.getBoundingClientRect();
    void play(name, Math.floor(((e.clientX - r.left) / r.width) * bars));
  };
  top.append(go, make('h2', t.name), make('p', `${ABOUT[name]}, ${t.bpm} beats a minute`), jumps);
  box.append(top, canvas, marks);
  $('tracks').append(box);
  rows[name] = { go, canvas, shape: t.shape.match(/../g)!.map(v => Number(v) / 99), bars };
  for (const [bar, label] of PLACES) {
    const m = make('span', label);
    m.style.left = `${(bar / bars) * 100}%`;
    if (bar) marks.append(m);
  }
  if (name === 'zone') {
    const mobs = button('Mobs', () => {
      const on = mobs.getAttribute('aria-pressed') !== 'true';
      mobs.setAttribute('aria-pressed', String(on));
      near = on;
    });
    mobs.setAttribute('aria-pressed', 'false');
    jumps.append(mobs);
  }
  if (name === 'gates') {
    const look = button('Look', () => {
      const on = look.getAttribute('aria-pressed') !== 'true';
      look.setAttribute('aria-pressed', String(on));
      audio.gaze(on ? 1 : 0);
    });
    look.setAttribute('aria-pressed', 'false');
    jumps.append(look);
  }
}
function draw() {
  requestAnimationFrame(draw);
  audio.heat(near);
  const w = audio.engine?.where();
  for (const k in rows) {
    const { canvas, shape, bars } = rows[k as TrackName],
      d = Math.min(devicePixelRatio || 1, 2),
      W = (canvas.clientWidth * d) | 0,
      H = (canvas.clientHeight * d) | 0,
      on = current === k && w?.id === k,
      at = on ? w!.bar / bars : -1,
      key = `${W},${H},${at < 0 ? -1 : (at * W) | 0}`;
    if (canvas.dataset.key === key || !W) continue;
    canvas.dataset.key = key;
    canvas.width = W;
    canvas.height = H;
    const g = canvas.getContext('2d')!,
      n = Math.min(240, (W / (3 * d)) | 0),
      s = W / n;
    for (let i = 0; i < n; i++) {
      const v = shape[((i * 240) / n) | 0],
        h = Math.max(2 * d, v * H * 0.94);
      g.fillStyle = at >= 0 && i / n <= at ? '#efe2cf' : k === 'boss' ? '#d8414c' : '#8f3140';
      g.fillRect(i * s, (H - h) / 2, s - d, h);
    }
    if (at >= 0) {
      g.fillStyle = '#59e6ff';
      g.fillRect(at * W, 0, 2 * d, H);
    }
  }
}
draw();

const BOARD: [string, [SoundName, string][]][] = [
  [
    'Hero',
    [
      ['shot', 'Shot'],
      ['jump', 'Jump'],
      ['land', 'Land'],
      ['dash', 'Dash'],
      ['winded', 'Out of breath'],
      ['clawThrow', 'Throws the claw'],
      ['clawBite', 'Claw bites'],
      ['clawMiss', 'Claw misses'],
      ['clawLeave', 'Lets go'],
      ['step', 'Step'],
      ['hurt', 'Hurt'],
      ['death', 'Death'],
      ['respawn', 'Return'],
      ['pickup', 'Pickup'],
    ],
  ],
  [
    'Weapons',
    [
      ['flame', 'Flame, one breath'],
      ['rocket', 'Big missile leaves'],
      ['rocketBoom', 'Big missile bursts'],
      ['seeker', 'Tracking missile leaves'],
      ['seekerHit', 'Tracking missile lands'],
      ['nukeDraw', 'Nuke draws in'],
      ['nuke', 'Nuke'],
      ['weaponDrop', 'Weapon falls'],
      ['weaponTake', 'Weapon taken'],
      ['nukeTake', 'Nuke taken'],
      ['dry', 'Nothing left'],
    ],
  ],
  [
    'What shots hit',
    [
      ['hit', 'Flesh'],
      ['bone', 'Bone'],
      ['blocked', 'Blocked'],
    ],
  ],
  [
    'Zone enemies',
    [
      ['enemyWake', 'Wakes'],
      ['scrabble', 'Scrabbles'],
      ['enemyOpen', 'Opens'],
      ['enemyShot', 'Shoots'],
      ['enemyDive', 'Dives'],
      ['enemyDie', 'Dies'],
      ['warn', 'Ambush stirs'],
      ['cocoon', 'Cocoon tears'],
    ],
  ],
  [
    'The place',
    [
      ['vent', 'Fire vent'],
      ['lung', 'Lung bounces'],
      ['lungThrow', 'Lung throws'],
      ['lungHurt', 'Lung is shot'],
      ['lungCough', 'Lung coughs ash'],
      ['lungCrushed', 'Lung is crushed'],
      ['checkpoint', 'Checkpoint'],
      ['gate', 'Bone gate'],
    ],
  ],
  [
    'The Pelvic Saint',
    [
      ['warnSpit', 'About to spit'],
      ['spit', 'Spit'],
      ['spark', 'Spark'],
      ['warnAlms', 'About to throw coals'],
      ['coal', 'Coal thrown'],
      ['coalLand', 'Coal lands'],
      ['warnHand', 'Hand about to fall'],
      ['slam', 'Hand slams'],
      ['warnSweep', 'About to sweep'],
      ['warnLitany', 'Litany begins'],
      ['ring', 'Ring of fire'],
      ['warnBite', 'About to bite'],
      ['bite', 'Bite'],
      ['skullFire', 'Skull breathes fire'],
      ['warnToll', 'Hand about to toll'],
      ['warnTide', 'Rakes the wall'],
      ['tide', 'Wall of ash'],
      ['warnOffering', 'Hauls himself up'],
      ['weight', 'All his weight'],
      ['slump', 'Sinks, spent'],
      ['break', 'Phase ends'],
      ['bossDie', 'Dies'],
    ],
  ],
  [
    'The One Who Kneels',
    [
      ['grab', 'Grab'],
      ['climb', 'Climb'],
      ['slip', 'Slip'],
      ['giantWake', 'It wakes'],
      ['giantHeart', 'Heartbeat'],
      ['giantGroan', 'Groans'],
      ['handRise', 'Hand rises'],
      ['handSlap', 'Hand slaps'],
      ['rubble', 'Rubble'],
      ['handScrape', 'Hand scrapes'],
      ['worldTurn', 'World turns over'],
      ['throw', 'Throws him'],
      ['landHalo', 'Lands on the halo'],
      ['halo', 'Halo turns'],
      ['eyeOpen', 'Eye opens'],
      ['close', 'A near miss'],
      ['fingerStab', 'Finger stabs'],
      ['fingerCut', 'Finger shot off'],
      ['biteDown', 'Teeth into the halo'],
      ['biteOff', 'A piece torn off'],
      ['demonSnarl', 'Demon gathers itself'],
      ['demonLand', 'Demon lands'],
      ['demonRake', 'Demon rakes'],
      ['demonDie', 'Demon dies'],
      ['warnGaze', 'Eye fills'],
      ['gaze', 'Jet from its eye'],
      ['weepLand', 'Tear lands'],
      ['warnSlap', 'Arm goes up'],
      ['warnBreath', 'Breathes in'],
      ['warnSpew', 'Its stomach turns'],
      ['warnRetch', 'About to cough'],
      ['retch', 'Coughs up lumps'],
      ['clotHit', 'Lump is shot'],
      ['clotPop', 'Lump shot apart'],
      ['eyeBurst', 'Eye bursts'],
      ['haloBreak', 'Halo breaks'],
      ['giantRoar', 'Roars'],
      ['throatFall', 'Falling down the throat'],
      ['gullet', 'Teeth snap'],
      ['swallow', 'Swallowed'],
      ['giantDie', 'Dies'],
    ],
  ],
  [
    'Its heart',
    [
      ['heartRoar', 'Heart roars'],
      ['warnSouls', 'Draws breath'],
      ['souls', 'Screams skulls'],
      ['soulLand', 'Skull lands'],
      ['warnJaws', 'Rears up'],
      ['jaws', 'Jaws hit the floor'],
      ['spent', 'Lies open, spent'],
      ['pump', 'Squeezes'],
      ['vesselSpit', 'Vessel spits'],
      ['vesselCut', 'Vessel shot through'],
      ['vesselGrow', 'Vessel grows back'],
      ['knotBurst', 'Knot bursts'],
      ['caulTear', 'Skin tears'],
      ['fangBreak', 'Tooth snaps'],
      ['warnWave', 'Lump in a vessel'],
      ['wave', 'Wave of blood'],
      ['warnJet', 'Valve strains'],
      ['jet', 'Jet'],
      ['jetEnd', 'Jet ends'],
      ['warnClench', 'Ribs creak'],
      ['clench', 'Spikes'],
      ['warnSpear', 'Rib draws back'],
      ['spear', 'Rib stabs'],
      ['drink', 'Drinks the room dark, throws him'],
      ['throb', 'Only its beat is left'],
      ['heartDie', 'Heart dies'],
    ],
  ],
  [
    'The black sun',
    [
      ['blastCrack', 'Light breaks out'],
      ['blast', 'It explodes'],
      ['sunPull', 'Dragged in'],
      ['sunOut', 'The last light goes'],
    ],
  ],
  [
    'Its vermin',
    [
      ['tickDig', 'Tick digs'],
      ['tickStop', 'Tick stops below'],
      ['tickBurst', 'Tick bursts up'],
      ['styOpen', 'Small eye opens'],
      ['styBeam', 'Small beam'],
      ['lashHigh', 'Whip goes up high'],
      ['lashLow', 'Whip drags low'],
      ['lashCrack', 'Whip cracks'],
      ['molarCrouch', 'Molar crouches'],
      ['molarLand', 'Molar lands'],
      ['blisterDrip', 'Blister drips'],
      ['blisterPop', 'Blister pops'],
    ],
  ],
  [
    'Where nothing is settled',
    [
      ['collapse', 'Becomes one body'],
      ['smear', 'Comes apart'],
      ['solid', 'Ground turns solid'],
      ['tunnel', 'Slips through a wall'],
      ['lock', 'Hall locks'],
      ['clear', 'Hall lets go'],
      ['boneLand', 'Lands on bone'],
      ['choirWake', 'The Choir wakes'],
      ['choirCall', 'About to sing'],
      ['choirFire', 'Sings fire'],
      ['choirEnd', 'Its fire goes out'],
      ['choirDie', 'The Choir dies'],
      ['vigilTick', 'The Vigil ticks'],
    ],
  ],
  [
    'Under the cloth',
    [
      ['tear', 'Shot finds a wave'],
      ['coil', 'Small one coils'],
      ['leap', 'Small one leaps'],
      ['gnawDie', 'Small one dies'],
      ['flood', 'Many, underneath'],
      ['ramUnder', 'Ram underneath'],
      ['ramWake', 'Ram comes through'],
      ['ramDraw', 'Ram lowers its head'],
      ['ramCharge', 'Ram charges'],
      ['ramCrash', 'Ram breaks on a rim'],
      ['ramDie', 'Ram dies'],
      ['stiltWake', 'Stilt unfolds'],
      ['stiltDraw', 'Stilt strains'],
      ['stiltSpit', 'Stilt shoots'],
      ['stone', 'Shot is lost'],
      ['crest', 'The ridge goes by'],
      ['rush', 'Dash through a pack'],
      ['knotWake', 'Knot rises'],
      ['pour', 'Knot pours'],
      ['knotDie', 'Knot breaks'],
      ['stilled', 'A part is over'],
      ['hushed', 'All waves lie down'],
    ],
  ],
  [
    'The great eye',
    [
      ['greatOpen', 'Opens'],
      ['greatRage', 'Angry, over it'],
      ['eyeShut', 'Blinks'],
      ['eyeCrawler', 'Crawler looks out'],
      ['eyeSkull', 'Skull looks out'],
      ['eyeTeeth', 'Teeth'],
      ['eyeSplit', 'Head splits'],
      ['eyeAll', 'All of them'],
      ['greatHurt', 'Burned by the nuke'],
      ['eyeLast', 'The last blink'],
      ['eyeHer', 'She looks out'],
      ['spiderGrip', 'Leg on the rim'],
      ['spiderBurst', 'She breaks out'],
      ['webStorm', 'The field tears loose'],
      ['webLock', 'Her web snaps tight'],
    ],
  ],
  [
    'What the eye sends',
    [
      ['crawlCoil', 'Crawler coils'],
      ['crawlLeap', 'Crawler leaps'],
      ['crawlDie', 'Crawler dies'],
      ['reaperCome', 'Their leader comes'],
      ['reaperDraw', 'Draws its blades'],
      ['reaperCut', 'Cuts'],
      ['reaperLeap', 'Pounces'],
      ['reaperCall', 'Calls the others'],
      ['reaperCry', 'Strikes the field'],
      ['reaperDie', 'Dies'],
      ['hunterWake', 'Hunter stands up'],
      ['hunterDraw', 'Chest splits open'],
      ['hunterLeap', 'Hunter leaps'],
      ['hunterDie', 'Hunter breaks'],
    ],
  ],
  [
    'Her dance',
    [
      ['spiderClimb', 'Climbs into her web'],
      ['harpTighten', 'Strands heat up'],
      ['harpSnap', 'Strands fire'],
      ['harpNet', 'Draws a whole fan'],
      ['harpBlaze', 'The whole fan fires'],
      ['harpCut', 'Knot shot through'],
      ['harpTying', 'Young ties a strand'],
      ['harpTied', 'Strand is whole again'],
    ],
  ],
  [
    'The Weaver of Hours',
    [
      ['spiderCome', 'It comes'],
      ['spiderWake', 'It stands'],
      ['spiderDraw', 'Crouches'],
      ['spiderDart', 'Darts'],
      ['spiderLift', 'Lifts a leg'],
      ['spiderStab', 'Stabs'],
      ['spiderSink', 'Sinks'],
      ['spiderSwim', 'Ripple runs'],
      ['spiderRise', 'Rises'],
      ['spiderLand', 'Lands, fold runs out'],
      ['spiderTurn', 'Time turns, fold comes home'],
      ['spiderStir', 'Hole stirs'],
      ['spiderSpike', 'Hole strikes'],
      ['spiderRear', 'Folds its plates'],
      ['spiderShut', 'Shut'],
      ['spiderStomp', 'Stamps'],
      ['spiderCross', 'Two waves cross'],
      ['spiderOpen', 'Opens by itself'],
      ['spiderTorn', 'Torn open'],
      ['spiderFuture', 'A future runs ahead'],
      ['spiderTwin', 'A future splits'],
      ['spiderBoth', 'Both come true'],
      ['spiderPant', 'Gasps for breath'],
      ['spiderFall', 'Falls, all runs back'],
      ['spiderForm', 'New form'],
      ['youngRise', 'Young is born'],
      ['youngCoil', 'Young coils'],
      ['youngLeap', 'Young leaps'],
      ['youngBite', 'Young bites'],
      ['youngDie', 'Young dies'],
      ['spiderDie', 'Last shot'],
      ['spiderCrack', 'Cracks'],
      ['spiderGone', 'Falls apart'],
    ],
  ],
  [
    'The spider hunts',
    [
      ['spiderStrand', 'A strand is pulled tight'],
      ['spiderRip', 'It tears'],
      ['spiderFeel', 'A thread trembles'],
      ['spiderLunge', 'Out of the dark'],
    ],
  ],
  [
    'The spider changes',
    [
      ['spiderGather', 'A past self returns'],
      ['spiderLock', 'Shuts in iron'],
      ['spiderSnap', 'The iron cracks'],
      ['spiderRage', 'Goes berserk'],
    ],
  ],
  [
    'The holes',
    [
      ['holeTake', 'Swallows a creature'],
      ['holeFall', 'Swallows him'],
      ['holeHum', 'Near one'],
    ],
  ],
  [
    'The end of act 3',
    [
      ['wail', 'Its scream'],
      ['jesters', 'The jesters laugh'],
      ['hurled', 'The throw'],
      ['dimensions', 'The flight'],
    ],
  ],
  [
    'Menus and endings',
    [
      ['select', 'Select'],
      ['confirm', 'Confirm'],
      ['won', 'Won'],
      ['lost', 'Lost'],
    ],
  ],
];
const lit = new Map<string, HTMLButtonElement>();
function sound(n: SoundName, x = 0) {
  if (audio.play(n, x)) {
    const b = lit.get(n)!;
    b.classList.add('lit');
    setTimeout(() => b.classList.remove('lit'), 140);
  }
}
for (const [head, list] of BOARD) {
  const box = make('div'),
    row = make('div');
  for (const [n, label] of list) {
    const b = button(label, () => {
      void audio.unlock().then(() => sound(n));
    });
    b.dataset.sound = n;
    lit.set(n, b);
    row.append(b);
  }
  box.append(make('h3', head), row);
  $('board').append(box);
}
const bed = button('Air of the nave', () => {
  void audio.unlock();
  const on = bed.getAttribute('aria-pressed') !== 'true';
  bed.setAttribute('aria-pressed', String(on));
  audio.ambience(on);
});
bed.setAttribute('aria-pressed', 'false');
$('board').children[3].lastElementChild!.append(bed);

// A made-up fight, so the balance can be judged: steady fire in bursts, movement, and attacks that depend on the track.
let fight = 0,
  beat = 0;
const SCRIPT: Record<TrackName, [number, SoundName, number][]> = {
  zone: [
    [4, 'enemyWake', 150],
    [22, 'jump', -40],
    [28, 'land', -10],
    [34, 'enemyDie', 120],
    [40, 'enemyOpen', 170],
    [47, 'enemyShot', 170],
    [49, 'enemyShot', 170],
    [51, 'enemyShot', 170],
    [58, 'enemyDie', 160],
    [66, 'enemyDive', -160],
    [72, 'jump', 0],
    [78, 'land', 20],
    [84, 'vent', 60],
    [92, 'cocoon', 100],
    [104, 'enemyDie', 90],
    [112, 'hurt', 0],
    [124, 'checkpoint', 0],
  ],
  boss: [
    [2, 'warnSpit', 0],
    [9, 'spit', 0],
    [11, 'spit', 0],
    [13, 'spit', 0],
    [18, 'jump', -30],
    [24, 'land', -10],
    [28, 'warnHand', 0],
    [36, 'slam', -60],
    [44, 'coal', 0],
    [49, 'coal', 0],
    [54, 'coalLand', -40],
    [59, 'coalLand', 10],
    [66, 'warnLitany', 0],
    [74, 'ring', 0],
    [82, 'jump', 60],
    [88, 'land', 80],
    [94, 'hurt', 70],
    [104, 'warnBite', 0],
    [114, 'bite', 0],
    [126, 'break', 0],
  ],
  gates: [
    [4, 'collapse', 120],
    [16, 'enemyOpen', 120],
    [24, 'enemyDive', 60],
    [30, 'boneLand', 0],
    [40, 'enemyDie', 0],
    [48, 'solid', 60],
    [56, 'jump', 0],
    [62, 'land', 30],
    [70, 'smear', -60],
    [80, 'choirCall', 0],
    [90, 'choirFire', 0],
    [122, 'tunnel', 0],
  ],
};
$('fight').onclick = () => {
  void audio.unlock();
  const on = !fight;
  $('fight').setAttribute('aria-pressed', String(on));
  $('fight').textContent = on ? 'Stop the fight' : 'Add the sounds of a fight';
  clearInterval(fight);
  fight = 0;
  beat = 0;
  if (on)
    fight = window.setInterval(() => {
      const k = beat % 132;
      if (k % 30 < 22) {
        if (k % 2 === 0) sound('shot', -60);
        if (k % 4 === 1) sound(k % 3 ? 'hit' : 'bone', 70);
      } else if (k % 3 === 0) sound('step', -60);
      for (const [t, n, x] of SCRIPT[current ?? 'zone']) if (t === k) sound(n, x);
      beat++;
    }, 83);
};

for (const k of ['music', 'effects'] as const) {
  const i = $<HTMLInputElement>(k);
  i.value = String(audio.volumes[k]);
  i.oninput = () => audio.set({ [k]: Number(i.value) });
}
if (location.hash === '#test') (window as any).audio = audio;
