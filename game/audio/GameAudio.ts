// Everything DIABOLICAL can be heard doing, by name. The simulation only emits { kind, x }; the page passes it here.
import { AudioEngine, type Bus, type Effect } from '../../engine/audio/AudioEngine';
import sheet from './tracks.json';
const files = import.meta.glob<string>('../../assets/audio/**/*.{mp3,wav}', {
  eager: true,
  query: '?url',
  import: 'default',
});
const file = (name: string) => {
  const k = Object.keys(files).find(f => f.endsWith(`/audio/${name}.mp3`));
  if (!k) throw new Error(`No audio file for ${name}`);
  return files[k];
};

/** Everything that pours until it is told to stop. */
const POURS = ['warnSpew', 'jet'];
/** Rules for each sound. The balance between them is already in the files (tools/audio/sounds.ts). */
export const EFFECTS = {
  shot: { voices: 5, gap: 0.05 },
  jump: { voices: 2 },
  land: { voices: 2 },
  step: { voices: 3, gap: 0.09 },
  hurt: { voices: 1, duck: 0.5 },
  death: { voices: 1, duck: 0.65 },
  last: { voices: 1 },
  blind: { voices: 1, duck: 0.75, hold: 1.2 },
  stands: { voices: 1, duck: 1, hold: 4.6 },
  standUp: { voices: 1, duck: 1, hold: 4.6 },
  standKindle: { voices: 1, duck: 1, hold: 3 },
  standLook: { voices: 1, duck: 1, hold: 2.4, stops: ['stands', 'standUp', 'standKindle'] },
  drink: { voices: 1, duck: 0.75, hold: 1.3, stops: POURS },
  giantFall: { voices: 1, stops: POURS },
  giantCrash: { voices: 1 },
  kindle: { voices: 1, duck: 0.4 },
  tearing: { voices: 1, duck: 0.7, hold: 3.9 },
  split: { voices: 1, duck: 0.75, hold: 1.2 },
  respawn: { voices: 1, stops: POURS },
  pickup: { voices: 2 },
  dash: { voices: 1 },
  winded: { voices: 1 },
  clawThrow: { voices: 1 },
  clawBite: { voices: 1, stops: ['clawThrow'] },
  clawMiss: { voices: 1, stops: ['clawThrow'] },
  clawLeave: { voices: 1 },
  hit: { voices: 4, gap: 0.07 },
  bone: { voices: 4, gap: 0.07 },
  blocked: { voices: 3, gap: 0.06 },
  enemyWake: { voices: 3, gap: 0.08 },
  scrabble: { voices: 2, gap: 0.2 },
  enemyDive: { voices: 3 },
  enemyOpen: { voices: 3 },
  enemyShot: { voices: 4 },
  enemyDie: { voices: 4, gap: 0.05 },
  cocoon: { voices: 2 },
  vent: { voices: 3, gap: 0.06 },
  lung: { voices: 2, gap: 0.06 },
  lungThrow: { voices: 2, gap: 0.06 },
  lungHurt: { voices: 2, gap: 0.1 },
  lungCough: { voices: 2, gap: 0.08 },
  lungCrushed: { voices: 2, gap: 0.06 },
  checkpoint: { voices: 1 },
  gate: { voices: 1, duck: 0.4 },
  warn: { voices: 2, gap: 0.12 },
  warnSpit: { voices: 2, gap: 0.12 },
  warnAlms: { voices: 2, gap: 0.12 },
  warnHand: { voices: 2, gap: 0.12 },
  warnSweep: { voices: 1 },
  warnLitany: { voices: 1 },
  warnBite: { voices: 1, duck: 0.35 },
  warnToll: { voices: 1 },
  warnTide: { voices: 1 },
  tide: { voices: 1, duck: 0.35 },
  warnOffering: { voices: 1 },
  weight: { voices: 2, duck: 0.65 },
  spit: { voices: 4 },
  spark: { voices: 4 },
  coal: { voices: 4 },
  coalLand: { voices: 4 },
  slam: { voices: 2, duck: 0.4 },
  ring: { voices: 2, duck: 0.25 },
  bite: { voices: 1, duck: 0.5 },
  skullFire: { voices: 1, duck: 0.45 },
  break: { voices: 1, duck: 0.6 },
  bossDie: { voices: 1, duck: 0.8 },
  slump: { voices: 1, duck: 0.6, hold: 0.5 },
  grab: { voices: 2, gap: 0.05 },
  climb: { voices: 2, gap: 0.09 },
  slip: { voices: 1 },
  giantWake: { voices: 1, duck: 0.7 },
  giantHeart: { voices: 2 },
  giantGroan: { voices: 2, gap: 0.2 },
  giantRoar: { voices: 1, duck: 0.6 },
  giantDie: { voices: 1, duck: 0.8 },
  climbHold: { voices: 2, gap: 0.08 },
  climbCatch: { voices: 1 },
  armFlex: { voices: 1, duck: 0.2 },
  boneChip: { voices: 2, gap: 0.05 },
  boneOut: { voices: 3, gap: 0.05 },
  palmRise: { voices: 1, duck: 0.3 },
  palmShut: { voices: 1, duck: 0.5 },
  palmTear: { voices: 1 },
  handRise: { voices: 2, gap: 0.12 },
  handSlap: { voices: 2, duck: 0.5 },
  rubble: { voices: 3, gap: 0.1 },
  worldTurn: { voices: 1, duck: 0.4 },
  halo: { voices: 2, gap: 0.12 },
  throatFall: { voices: 2 },
  swallow: { voices: 1, duck: 0.5 },
  handScrape: { voices: 3 },
  throw: { voices: 1, duck: 0.4 },
  landHalo: { voices: 1 },
  eyeOpen: { voices: 3 },
  eyeBurst: { voices: 1, duck: 0.6 },
  warnGaze: { voices: 2, gap: 0.12 },
  gaze: { voices: 2, gap: 0.12 },
  weepLand: { voices: 3, gap: 0.06 },
  warnSlap: { voices: 1 },
  warnBreath: { voices: 1, duck: 0.35 },
  warnSpew: { voices: 1, duck: 0.35 },
  warnRetch: { voices: 1 },
  retch: { voices: 1, duck: 0.25 },
  clotHit: { voices: 3, gap: 0.045 },
  clotPop: { voices: 4, gap: 0.05 },
  pump: { voices: 2, gap: 0.1, duck: 0.2 },
  vesselSpit: { voices: 3, gap: 0.05 },
  vesselCut: { voices: 2, duck: 0.4 },
  vesselGrow: { voices: 2, gap: 0.1 },
  close: { voices: 2, gap: 0.12 },
  fingerStab: { voices: 4, gap: 0.05, duck: 0.25 },
  fingerCut: { voices: 2, duck: 0.4 },
  biteDown: { voices: 1, duck: 0.5, stops: ['warnSpew'] },
  biteOff: { voices: 1, duck: 0.4 },
  demonSnarl: { voices: 1 },
  demonLand: { voices: 2 },
  demonRake: { voices: 1 },
  demonDie: { voices: 1, duck: 0.5 },
  haloBreak: { voices: 1, duck: 0.7 },
  gullet: { voices: 2, gap: 0.08 },
  tickDig: { voices: 3, gap: 0.08 },
  tickStop: { voices: 2, stops: ['tickDig'] },
  tickBurst: { voices: 2 },
  styOpen: { voices: 2, gap: 0.08 },
  styBeam: { voices: 2, gap: 0.08 },
  lashHigh: { voices: 2, gap: 0.08 },
  lashLow: { voices: 2, gap: 0.08 },
  lashCrack: { voices: 2, gap: 0.05 },
  molarCrouch: { voices: 2, gap: 0.08 },
  molarLand: { voices: 3, gap: 0.05 },
  blisterDrip: { voices: 3, gap: 0.08 },
  blisterPop: { voices: 2, gap: 0.05 },
  moonDraw: { voices: 2, gap: 0.08 },
  moonThrow: { voices: 3, gap: 0.05 },
  moonPop: { voices: 3, gap: 0.05 },
  moonFill: { voices: 2, gap: 0.08 },
  ropeSwing: { voices: 2, gap: 0.08 },
  gluttonGape: { voices: 2, gap: 0.08 },
  gluttonPull: { voices: 1 },
  gluttonFull: { voices: 2, stops: ['gluttonPull'] },
  gluttonSpit: { voices: 2, gap: 0.08 },
  implode: { voices: 1, duck: 0.5, stops: ['gluttonPull'] },
  wellSwell: { voices: 2, gap: 0.1 },
  wellUp: { voices: 3, gap: 0.08 },
  knotBurst: { voices: 3, gap: 0.06 },
  caulTear: { voices: 1, duck: 0.4 },
  fangBreak: { voices: 1, duck: 0.4 },
  warnWave: { voices: 1 },
  wave: { voices: 2, gap: 0.12 },
  warnJet: { voices: 1 },
  jet: { voices: 1, loop: [1.5, 4.5, 12] },
  jetEnd: { voices: 1, stops: ['jet', 'warnJet'] },
  warnClench: { voices: 1 },
  clench: { voices: 2, gap: 0.1 },
  warnSpear: { voices: 1 },
  spear: { voices: 2 },
  heartDie: { voices: 1, duck: 0.8, stops: POURS },
  blastCrack: { voices: 4, duck: 0.4 },
  blast: { voices: 1, duck: 0.9 },
  sunPull: { voices: 1, duck: 0.6, stops: POURS },
  sunOut: { voices: 1 },
  heartRoar: { voices: 1, duck: 0.5, hold: 0.7 },
  warnSouls: { voices: 1 },
  souls: { voices: 2, duck: 0.35, hold: 0.4, stops: ['warnSouls'] },
  soulLand: { voices: 4, gap: 0.05 },
  warnJaws: { voices: 1 },
  jaws: { voices: 1, duck: 0.5, stops: ['warnJaws'] },
  spent: { voices: 1, duck: 0.5, hold: 0.5 },
  flame: { voices: 6, gap: 0.08 },
  rocket: { voices: 2 },
  scatter: { voices: 2 },
  rocketBoom: { voices: 3, gap: 0.05, duck: 0.25, hold: 0.15 },
  seeker: { voices: 3 },
  seekerHit: { voices: 4, gap: 0.045 },
  nukeDraw: { voices: 1, duck: 0.85, hold: 0.5, stops: ['flame'] },
  nuke: { voices: 1, duck: 0.9, hold: 1.1 },
  weaponDrop: { voices: 2 },
  weaponTake: { voices: 1 },
  nukeTake: { voices: 1, duck: 0.4, hold: 0.4 },
  dry: { voices: 1, gap: 0.15 },
  collapse: { voices: 3, gap: 0.05, duck: 0.2 },
  smear: { voices: 3, gap: 0.08 },
  solid: { voices: 3, gap: 0.05 },
  tunnel: { voices: 1, duck: 0.4 },
  lock: { voices: 1, duck: 0.4 },
  clear: { voices: 1 },
  boneLand: { voices: 3, gap: 0.05 },
  choirWake: { voices: 1, duck: 0.6 },
  choirCall: { voices: 1 },
  choirFire: { voices: 1, duck: 0.4, stops: ['choirCall'] },
  choirEnd: { voices: 1, stops: ['choirFire'] },
  choirDie: { voices: 1, duck: 0.7, stops: ['choirCall', 'choirFire'] },
  vigilTick: { voices: 3, gap: 0.05 },
  tear: { voices: 3, gap: 0.06 },
  coil: { voices: 3, gap: 0.1 },
  leap: { voices: 3, gap: 0.08 },
  gnawDie: { voices: 5, gap: 0.05 },
  flood: { voices: 1, gap: 1 },
  ramUnder: { voices: 2, gap: 0.3 },
  ramWake: { voices: 2 },
  ramDraw: { voices: 2 },
  ramCharge: { voices: 2 },
  ramCrash: { voices: 2, duck: 0.35, stops: ['ramCharge'] },
  ramDie: { voices: 2, duck: 0.35 },
  stiltWake: { voices: 2, gap: 0.1 },
  stiltDraw: { voices: 2, gap: 0.12 },
  stiltSpit: { voices: 3, gap: 0.05 },
  stone: { voices: 3, gap: 0.08 },
  crest: { voices: 2, duck: 0.35 },
  hushed: { voices: 1, duck: 0.5 },
  rush: { voices: 2, gap: 0.06 },
  knotWake: { voices: 2, gap: 0.2 },
  knotDie: { voices: 2, duck: 0.45 },
  pour: { voices: 2, gap: 0.12 },
  stilled: { voices: 1 },
  spiderCome: { voices: 1 },
  spiderWake: { voices: 1, duck: 0.6, stops: ['spiderCome'] },
  spiderDraw: { voices: 1, again: ['spiderFuture', 'spiderDart'] },
  spiderDart: { voices: 2, steady: true, duck: 0.2, stops: ['spiderDraw'] },
  spiderLift: { voices: 3 },
  spiderStab: { voices: 3, duck: 0.25 },
  spiderSink: { voices: 1 },
  spiderSwim: { voices: 1 },
  spiderRise: { voices: 1, duck: 0.4, stops: ['spiderSwim'] },
  spiderLand: { voices: 1, duck: 0.3 },
  spiderTurn: { voices: 1, duck: 0.5 },
  spiderStir: { voices: 4, gap: 0.04 },
  spiderSpike: { voices: 4, gap: 0.04 },
  spiderRear: { voices: 1, duck: 0.25 },
  spiderShut: { voices: 1, duck: 0.35 },
  spiderStomp: { voices: 3, duck: 0.15 },
  spiderCross: { voices: 3, gap: 0.12 },
  spiderOpen: { voices: 1 },
  spiderTorn: { voices: 1, duck: 0.55 },
  spiderFuture: { voices: 3, steady: true },
  spiderTwin: { voices: 2 },
  spiderBoth: { voices: 2, duck: 0.3 },
  spiderPant: { voices: 1 },
  spiderFall: { voices: 1, duck: 0.75, hold: 1 },
  spiderForm: {
    voices: 1,
    duck: 0.7,
    hold: 1.4,
    stops: ['spiderFall', 'spiderLock'],
    again: ['spiderGather', 'spiderSnap'],
  },
  youngRise: { voices: 3, gap: 0.05 },
  youngCoil: { voices: 2, gap: 0.1 },
  youngLeap: { voices: 3, gap: 0.06 },
  youngBite: { voices: 2 },
  youngDie: { voices: 4, gap: 0.04, stops: ['harpTying'] },
  spiderDie: { voices: 1, duck: 0.7, stops: ['spiderTurn', 'spiderDraw', 'webStill'] },
  spiderCrack: { voices: 2, duck: 0.4 },
  spiderGone: { voices: 1, duck: 0.8, hold: 2 },
  spiderStrand: { voices: 3 },
  spiderRip: { voices: 3, duck: 0.25 },
  spiderFeel: { voices: 1 },
  spiderLunge: { voices: 1, duck: 0.8, hold: 0.7, stops: ['spiderFeel', 'spiderStrand'] },
  spiderClimb: { voices: 1, duck: 0.3 },
  harpTighten: { voices: 1 },
  harpSnap: { voices: 2, duck: 0.15, stops: ['harpTighten'] },
  harpNet: { voices: 1, duck: 0.25 },
  harpBlaze: { voices: 1, duck: 0.45, hold: 0.4, stops: ['harpNet'] },
  harpCut: { voices: 3, gap: 0.05, duck: 0.2 },
  harpTying: { voices: 2, gap: 0.2 },
  harpTied: { voices: 2, duck: 0.2, stops: ['harpTying'] },
  spiderGather: { voices: 3, steady: true },
  spiderLock: { voices: 1, duck: 0.85, hold: 1.3, steady: true },
  spiderSnap: { voices: 2, duck: 0.9, hold: 0.6 },
  spiderRage: { voices: 1, duck: 0.6, hold: 1.3 },
  holeTake: { voices: 4, gap: 0.05 },
  holeFall: { voices: 1, duck: 0.97, hold: 1.5, stops: ['death', 'holeTake'] },
  holeHum: { voices: 1, loop: [1.5, 4.5, 60] },
  wail: { voices: 1, duck: 0.75, hold: 2.8 },
  jesters: { voices: 1, duck: 0.6, hold: 2.8 },
  hurled: { voices: 1, duck: 0.85, hold: 0.6, stops: ['wail', 'jesters'] },
  dimensions: { voices: 1, duck: 0.6, hold: 6 },
  herd: { voices: 2, gap: 0.5 },
  cowDraw: { voices: 3, gap: 0.09 },
  cowChop: { voices: 3, gap: 0.05 },
  cowDie: { voices: 4, gap: 0.06 },
  kingCome: { voices: 1, duck: 0.5, hold: 0.8 },
  kingDraw: { voices: 2, gap: 0.1 },
  kingChop: { voices: 2, duck: 0.3 },
  kingDie: { voices: 1, duck: 0.5, hold: 0.6 },
  greatOpen: { voices: 1, duck: 0.45, hold: 0.9 },
  greatRage: { voices: 1 },
  greatHurt: { voices: 1, duck: 0.4 },
  eyeShut: { voices: 1 },
  eyeLast: { voices: 1, duck: 0.6, hold: 0.7 },
  eyeCrawler: { voices: 1, duck: 0.3 },
  eyeSkull: { voices: 1, duck: 0.3 },
  eyeTeeth: { voices: 1, duck: 0.3 },
  eyeSplit: { voices: 1, duck: 0.3 },
  eyeAll: { voices: 1, duck: 0.4 },
  eyeHer: { voices: 1, duck: 0.6, hold: 1 },
  spiderGrip: { voices: 4, gap: 0.04, duck: 0.35 },
  spiderBurst: { voices: 1, duck: 0.8, hold: 1.1 },
  webStorm: { voices: 1, duck: 0.7, hold: 1.5 },
  webStill: { voices: 1, steady: true, stops: ['webStorm'] },
  webLock: { voices: 1, duck: 0.85, hold: 0.9, stops: ['webStorm', 'webStill'] },
  crawlCoil: { voices: 3, gap: 0.1 },
  crawlLeap: { voices: 3, gap: 0.08 },
  crawlDie: { voices: 5, gap: 0.05 },
  reaperCome: { voices: 1, duck: 0.5, hold: 0.7 },
  reaperDraw: { voices: 1 },
  reaperCut: { voices: 1, duck: 0.3, stops: ['reaperDraw'] },
  reaperLeap: { voices: 1, duck: 0.25, stops: ['reaperDraw'] },
  reaperCall: { voices: 1 },
  reaperCry: { voices: 1, duck: 0.45, stops: ['reaperCall'] },
  reaperDie: { voices: 1, duck: 0.5, hold: 0.7, stops: ['reaperDraw', 'reaperCall', 'reaperLeap'] },
  hunterWake: { voices: 2, gap: 0.12 },
  hunterDraw: { voices: 3, gap: 0.08 },
  hunterLeap: { voices: 3, gap: 0.06 },
  hunterDie: { voices: 3, gap: 0.06 },
  select: { voices: 2, centre: true },
  confirm: { voices: 1, centre: true },
  won: { voices: 1, centre: true, bus: 'music' },
  lost: { voices: 1, centre: true, bus: 'music' },
} satisfies Record<string, Omit<Effect, 'urls'>>;
export type SoundName = keyof typeof EFFECTS;
export type TrackName = keyof typeof sheet.tracks;
export const TRACKS = sheet.tracks;
export const takes = (name: string) =>
  Object.keys(files)
    .filter(f => new RegExp(`/sfx/${name}\\d+\\.\\w+$`).test(f))
    .sort()
    .map(f => files[f]);

/** Loudness of each bus before the player's own settings. */
const DESK: Record<Bus, number> = { music: 0.49, effects: 1, ambience: 0.4 };
/** How loud each layer of the song is: on the empty road, with something to fight there, and everywhere else. */
export const MIX = {
  calm: { bass: 1, tune: 0.45, drums: 0, menu: 0.5 },
  fight: { bass: 1, tune: 0.6, drums: 0.9, menu: 0.5 },
  all: { bass: 1, tune: 1, drums: 1, menu: 0.5 },
};
/** Milliseconds the drums stay after the last creature. */
const LINGERS = 5000;
/** And how long they wait when a run begins. */
const STRIDE = 9000;
/** Seconds until the song has opened up by itself when nothing comes near. */
const RISES = 18;
const KEY = 'diabolical-sound';
export interface Volumes {
  master: number;
  music: number;
  effects: number;
  mute: boolean;
}

export class GameAudio {
  engine: AudioEngine | null = null;
  volumes: Volumes = { master: 0.9, music: 1, effects: 1, mute: false };
  private song: TrackName | null = null;
  private ready: Promise<void> | null = null;
  private paused = false;
  constructor() {
    try {
      Object.assign(this.volumes, JSON.parse(localStorage.getItem(KEY) ?? '{}'));
    } catch {
      /* storage is optional */
    }
  }

  /** Call inside the Start click. Sound begins as files arrive, so the game need not wait for the promise. Safe to call again. */
  unlock(): Promise<void> {
    if (this.ready) {
      void this.engine?.resume();
      return this.ready;
    }
    let e: AudioEngine;
    try {
      e = this.engine = new AudioEngine();
    } catch (err) {
      console.warn('No sound on this device', err);
      return (this.ready = Promise.resolve());
    }
    e.leadIn = sheet.leadIn - sheet.tick;
    void e.resume();
    this.apply();
    document.addEventListener('visibilitychange', () => {
      void (document.hidden ? e.sleep() : e.resume());
    });
    if (this.song) void this.start(this.song, 0);
    return (this.ready = Promise.all(
      (Object.keys(EFFECTS) as SoundName[]).map(n => e.define(n, { ...EFFECTS[n], urls: takes(n) })),
    ).then(() => {}));
  }
  /** Once per drawn frame: the middle of the picture and half its width, in world units. */
  view(x: number, half: number) {
    if (this.engine) {
      this.engine.view.x = x;
      this.engine.view.half = half;
    }
  }
  /** Unknown names are ignored, so the simulation may emit events that make no sound. */
  play(kind: string, x?: number, level = 1) {
    return this.engine?.play(kind, x, level) ?? false;
  }
  /** The road's track, the bosses', act 3's, or none. They are one song at three speeds, so it runs on when they change. */
  music(name: TrackName | null, fade = 0.6) {
    this.song = name;
    this.calmTill = 0;
    this.engine?.daybreak();
    if (name) void this.start(name, fade);
    else void this.engine?.music(null, null, fade);
  }
  /** When a run begins: low and dull out of silence, opening up while he gets moving. The drums wait, and with them the song stands at full strength. */
  rise(name: TrackName) {
    this.song = name;
    this.hot = false;
    this.cool = 0;
    this.calmTill = Infinity;
    void this.start(name, 0)?.then(() => {
      this.calmTill = performance.now() + STRIDE;
      if (this.song === name) this.engine?.dawn(name === 'zone' ? RISES : 6);
    });
  }
  /** A silence in the game. The music runs on unheard, and `music` brings it back. */
  rest(fade = 0.6) {
    this.song = null;
    this.engine?.rest(fade);
  }
  private start(name: TrackName, fade: number) {
    const t = TRACKS[name];
    this.mix();
    return this.engine?.music(
      name,
      {
        layers: Object.fromEntries(t.layers.map(l => [l, file(l)])),
        bpm: t.bpm,
        made: t.made,
        tune: t.name,
        sections: t.sections,
        veiled: name === 'gates',
      },
      fade,
    );
  }
  private hot = false;
  private cool = 0;
  private calmTill = 0;
  private blend = '';
  /** Once per drawn frame: is there something near that he can fight? On the road the drums come with it, and stay a while after it is gone. Elsewhere the whole song always plays. */
  heat(on: boolean) {
    const t = performance.now();
    if (on && t > this.calmTill) this.cool = t + LINGERS;
    const hot = t < this.cool;
    if (hot !== this.hot) {
      this.hot = hot;
      if (hot) this.engine?.daybreak();
      this.mix();
    }
  }
  private mix() {
    const m = this.song !== 'zone' ? 'all' : this.hot ? 'fight' : 'calm';
    if (m === this.blend || !this.song || !this.engine) return;
    this.blend = m;
    this.engine.blend(MIX[m]);
  }
  /** Once per drawn frame in act 3: how firmly something is being looked at, 0 to 1. The music snaps sharp and blurs again slowly. */
  gaze(v: number) {
    this.engine?.focus(v);
  }
  /** Fetches a track early so it can start at once. */
  prepare(name: TrackName) {
    return Promise.all(TRACKS[name].layers.map(l => this.engine?.load(file(l)))).then(b => b.find(Boolean));
  }
  /** Boss phase 0, 1 or 2. A track with a section for each gets there at the next bar line; one without plays on. */
  phase(n: number) {
    this.engine?.section(n + 1);
  }
  /** How far the music is into the beat being heard, 0 to 1. Null when none is playing. */
  beat() {
    const e = this.engine;
    return e?.ctx.state === 'running' ? e.beat() : null;
  }
  /** Something hides: music and air sink to almost nothing, and are back at once when it is over. May be called in every frame. */
  hush(on: boolean) {
    this.engine?.hush(on);
  }
  /** Once per drawn frame: how near something is that hums for as long as it is near, 0 to 1. */
  near(name: SoundName, v: number) {
    this.engine?.hold(name, this.paused ? 0 : v);
  }
  ambience(on: boolean) {
    void this.engine?.ambience(on ? file('ambience') : null, sheet.ambience);
  }
  pause(on: boolean) {
    this.paused = on;
    if (on) this.engine?.letGo();
    this.engine?.muffle(on);
    this.apply();
  }
  set(v: Partial<Volumes>) {
    Object.assign(this.volumes, v);
    this.apply();
    try {
      localStorage.setItem(KEY, JSON.stringify(this.volumes));
    } catch {
      /* storage is optional */
    }
  }
  private apply() {
    const e = this.engine,
      v = this.volumes;
    if (!e) return;
    e.volume('master', v.mute ? 0 : v.master ** 2);
    e.volume('music', DESK.music * v.music ** 2 * (this.paused ? 0.6 : 1));
    e.volume('ambience', DESK.ambience * v.music ** 2);
    e.volume('effects', DESK.effects * v.effects ** 2);
  }
}
