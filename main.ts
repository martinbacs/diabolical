// The game's own page: the start screen, then play. The rules are in game/Run.ts; this only shows and hears them.
import { DEFAULTS, type Look } from './engine/renderer/settings';
import type { Stage } from './engine/core/Stage';
import { Looks } from './game/ui/looks';
import { FILES } from './game/carvings';
import type { Level } from './game/combat';
import { Run } from './game/Run';
import { Colossus, SKIES as STORM } from './game/colossus/Colossus';
import { FILES as UNSEEN, Unseen } from './game/gaze/Unseen';
import { NAME, SKIES as CLOTH, Swarm } from './game/swarm/Swarm';
import { FILES as SPIDER } from './game/swarm/boss/body';
import { Ride, SOUND as SHAFT_SOUND } from './game/flight/Ride';
import { Chosen, SOUND as CHOSEN_SOUND } from './game/chosen/Chosen';
import { FILES as CLIMB } from './game/colossus/ascent/Ascent';
import { Hold, FILES as HAND, SOUND as HAND_SOUND } from './game/colossus/hold/Hold';
import { FILES as SHAFT } from './game/flight/draw';
import { NEXT_ZONE, SPOTS, ZONES, type Spot } from './game/admin/spots';
import { ARM } from './game/colossus/ascent/carvings';
import { COST } from './game/player/Hero';
import { CHECKPOINTS } from './game/zone/level';
import { Admin } from './game/admin/Admin';
import { Arms } from './game/ui/arms';
import { fullscreen } from './game/ui/fullscreen';
import { gate } from './game/ui/gate';
import { Front } from './game/ui/front';
import type { Place } from './game/ui/levels';
import { Controls } from './game/ui/controls';
import { bass } from './game/audio/bass';
import { GameAudio, TRACKS, type TrackName } from './game/audio/GameAudio';
/** What the third zone's events sound like where they share a sound with something else. */
const DEEP_SOUND: Record<string, string> = {
  bossRise: 'choirWake',
  stir: 'eyeOpen',
  watcherDie: 'choirDie',
  phase: 'worldTurn',
  manyWake: 'giantGroan',
  manySwell: 'warnWave',
  manyGather: 'wave',
  manyRise: 'heartRoar',
  manyBow: 'warnJaws',
  manyLand: 'handSlap',
  manyDie: 'heartDie',
};
/** How much of the song's drums there is in a beat, 0..1: from two digits for every beat, how loud it is. */
const LOUD = (TRACKS.gates as { shape?: string }).shape ?? '',
  kick = (bar: number) => {
    const i = Math.floor(bar * 4) * 2,
      v = Number(LOUD.slice(i, i + 2));
    return v ? Math.max(0, Math.min(1, (v - 42) / 30)) : 1;
  };
/** Under the cloth every event has a sound of its own name, but for what it shares with the other acts. */
const CLOTH_SOUND: Record<string, string> = {
  enemyDie: 'crawlDie',
  coil: 'crawlCoil',
  checkpoint: 'stilled',
  shadeGrip: 'crawlLeap',
  spiderProwl: 'spiderTurn',
  spiderCall: 'spiderRage',
  spiderHeave: 'spiderLock',
  spiderTears: 'webLock',
  spiderFeint: 'spiderDraw',
  eyeOpen: 'greatOpen',
  eyeStir: 'ramUnder',
  eyeCrack: 'stone',
  /* Borrowed until they have their own. */
  hunterDive: 'ramUnder',
  hunterSwell: 'hunterDraw',
  hunterBurst: 'ramWake',
  spitLand: 'ramCrash',
  heave: 'knotWake',
};
type Zone = Run | Colossus | Unseen | Swarm | Ride | Chosen | Hold;
/** Files each zone needs besides its own place's, so that they can load early. */
const SHAPES: Record<string, string>[] = [{}, CLIMB, UNSEEN, SPIDER, SHAFT, {}, HAND];
const NEXT = { places: ARM, meshes: CLIMB };
/** The sculptures each zone shows, and no others: act 1's alone are 15 MB. */
const CARVED = [Run.PLACES, NEXT.places, ['hide'], ['hide'], ['hide'], ['hide'], ['hide']];
const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T,
  view = $('view'),
  hud = $('hud'),
  cover = $('cover'),
  white = $('white'),
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
// The pointer aims the gun here, so it doesn't also carry a lamp.
const look: Look = { ...DEFAULTS, lamp: 0 };
if (calm)
  Object.assign(look, {
    breath: 0,
    flow: 0.2,
    flowSpeed: 0.3,
    warp: 0,
    distort: 0,
  });
const audio = new GameAudio();
/** A run has just begun: its song grows out of silence. */
let starts = false;
let song: TrackName | null = null;
// The road has its track, the gate a breath of silence, the Saint its own. The unseen has one with a blurred and a sharp side, silent in the white. Under the cloth it is blurred until the first pack comes.
const arms = new Arms(hud);
const score = () => {
  const want =
    run instanceof Chosen
      ? run.apart >= 0 || run.scene === 'post'
        ? null
        : run.run > 1
          ? 'boss'
          : 'zone'
      : run instanceof Ride
        ? run.ending
          ? null
          : 'boss'
        : run instanceof Swarm
          ? run.ending
            ? null
            : 'gates'
          : run instanceof Unseen
            ? run.white <= 0.5 && run.ending <= 1.2
              ? 'gates'
              : null
            : run instanceof Colossus || run instanceof Hold
              ? run.song
              : run.scene === 'road'
                ? 'zone'
                : run.scene === 'saint' && !run.last
                  ? 'boss'
                  : null;
  if (want !== song) {
    song = want;
    if (want && starts) audio.rise(want);
    else if (want) audio.music(want);
    else audio.rest((run instanceof Run && run.last) || (run instanceof Colossus && run.rising) ? 0.15 : 1.5);
    if (want) starts = false;
  }
};
/** Where in the zone he begins, if not at its start. Playing again begins there too. */
let spot: Spot | null = null;
/** The only difficulty for now. The rules and their tests still know the harder ones (LEVELS in game/combat.ts). */
const level: Level = 'normal';
let stage: Stage | null = null,
  run: Zone,
  zone = 0,
  leaving = false,
  shown = '',
  said = 0,
  ended = false;
const fresh = (from?: Zone) => {
  run =
    from ??
    spot?.start(level) ??
    (zone === 6
      ? new Hold(level, { film: true, seed: Date.now() % 1e6 })
      : zone === 5
        ? new Chosen(level, (Date.now() % 1e6) + 1)
        : zone === 4
          ? new Ride(level, (Date.now() % 1e6) + 1)
          : zone === 3
            ? new Swarm(level, Date.now() % 1e6, 0)
            : zone === 2
              ? new Unseen(level, Date.now() % 1e6)
              : zone
                ? new Colossus(level, { seed: Date.now() % 1e6 })
                : new Run(level, { seed: Date.now() % 1e6 }));
  void audio.prepare(zone === 5 ? 'zone' : zone === 4 || zone === 6 ? 'boss' : zone >= 2 ? 'gates' : 'zone');
  if (run instanceof Swarm) {
    say('W, A, S and D: every direction now', 5);
  }
  white.hidden = true;
  run.cheats = admin.cheats;
  run.still = calm;
  ended = false;
  shown = '';
  if (import.meta.env.DEV) Object.assign(window, { run, audio });
  return run;
};
/** What Levels on the start screen offers, in the order it is played, each act's bosses among its places. at: the beginning of the name of one of admin mode's spots, where it doesn't start at the zone's own beginning. What is still being worked on stands apart, last. */
const ACT = ([0, 1, 3] as const).map((z, i): [string, string] => [`Act ${i + 1}`, ZONES[z]]),
  WIP = { act: ['In progress', 'Tests and sketches'] as [string, string], wip: true };
const ALL: (Place & { zone: number; at?: string })[] = [
  { act: ACT[0], name: 'The road', says: 'Where it all begins', zone: 0 },
  { act: ACT[0], name: 'The flock pit', says: 'What flies here comes in flocks', zone: 0, at: 'The flock pit' },
  { act: ACT[0], name: 'The furnace', says: 'The floor burns. The gate is near', zone: 0, at: 'The furnace' },
  { act: ACT[0], name: 'The Saint', says: 'Boss of act 1', zone: 0, at: 'Saint 1', boss: true },
  { act: ACT[1], name: 'The palm', says: 'The road is a hand', zone: 1 },
  { act: ACT[1], name: 'The climb', says: 'Up its raised arm', zone: 1, at: 'The climb: first hold' },
  { act: ACT[1], name: 'The head', says: 'Boss of act 2, face to face', zone: 1, at: 'Head 1', boss: true },
  { act: ACT[1], name: 'The throat', says: 'Swallowed', zone: 1, at: 'Down the throat' },
  { act: ACT[1], name: 'The heart', says: 'Boss of act 2, from the inside', zone: 1, at: 'Heart 1', boss: true },
  { act: ACT[2], name: 'The eye', says: 'Seen from above. It sends them', zone: 3 },
  { act: ACT[2], name: 'The pasture', says: 'The herd', zone: 3, at: 'The pasture' },
  { act: ACT[2], name: 'The mouth', says: 'The last hour before she comes', zone: 3, at: 'The mouth' },
  { act: ACT[2], name: 'The spider', says: 'Boss of act 3', zone: 3, at: 'Spider 1', boss: true },
  { ...WIP, name: 'The Unseen', says: 'The first rooms of a zone that needs more work', zone: 2 },
  { ...WIP, name: 'The shaft', says: 'A sketch of zone 4: how it could play', zone: 4 },
  { ...WIP, name: 'The chosen', says: 'A first look at act 4: what comes after the spider', zone: 5 },
  {
    ...WIP,
    name: 'The hand',
    says: 'Act 2, a trial: the first part of a new battle with the head',
    zone: 6,
  },
  {
    ...WIP,
    name: 'The raised arm',
    says: 'Act 2 as it was before the climb, kept in store',
    zone: 1,
    at: 'In store: the arm rises',
  },
];
const find = (at?: string) => SPOTS.find(s => at && s.name.startsWith(at)) ?? null,
  PLACES = ALL.filter(p => !p.at || find(p.at));
const button = (name: string, act: () => void) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = name;
  b.onclick = act;
  return b;
};
/** Straight on to what comes next. */
const onward = () => {
  const keep = run.kit.save();
  const out = run instanceof Run && run.grasp;
  zone = NEXT_ZONE[zone] ?? zone;
  spot = null;
  leaving = false;
  $('boss').hidden = true;
  stage!.run(
    fresh(
      out
        ? new Colossus(level, {
            seed: Date.now() % 1e6,
            cast: out.skipped ? 'skip' : 'whole',
          })
        : undefined,
    ),
  );
  run.kit.load(keep);
  /* Act 2 ends in white. */ if (run instanceof Swarm) run.white = 1;
};
/** Admin mode, F2: for testing. */
const admin = new Admin({
  view,
  stage: () => stage,
  world: () => run,
  jump: to => {
    if (!stage) return;
    zone = to.zone;
    spot = null;
    leaving = false;
    cover.hidden = true;
    $('pause').textContent = 'Pause';
    stage.run(fresh(to.start(level)));
    audio.pause(false);
    stage.paused = false;
  },
});
let called: string | null = null,
  calledAt = 0;
const say = (text: string, seconds = 2.6) => {
  $('say').textContent = text;
  $('say').classList.add('on');
  clearTimeout(said);
  said = window.setTimeout(() => $('say').classList.remove('on'), seconds * 1000);
};
function open(head: string, line: string, go: string, act: () => void) {
  if (!stage) return;
  stage.paused = true;
  audio.pause(true);
  stage.keys = {};
  $('cover-head').textContent = head;
  $('cover-line').textContent = line;
  $('cover-go').textContent = go;
  $('cover-go').onclick = () => {
    cover.hidden = true;
    $('pause').textContent = 'Pause';
    act();
    audio.play('confirm');
    audio.pause(false);
    stage!.paused = false;
  };
  cover.hidden = false;
  $('cover-go').focus();
}
const pause = () => {
  if (stage && !ended && cover.hidden && !hud.hidden) {
    $('pause').textContent = 'Paused';
    open(
      'Paused',
      run instanceof Hold
        ? 'What carries a weight can be cut.'
        : run instanceof Colossus && run.ascent
          ? 'Your claws hold in flesh. Its claws go through anything.'
          : run instanceof Chosen
            ? 'Everything here wants you to have more.'
            : run instanceof Ride
              ? 'Crushed, you are tiny, heavy, and what is thrown at you is caught. Let go, and it flies where you aim.'
              : run instanceof Unseen
                ? 'Nothing is settled until you look at it.'
                : run instanceof Swarm
                  ? 'As waves they multiply. As flesh they can die. A dash through them leaves them helpless.'
                  : run instanceof Colossus && run.heart
                    ? 'Its veins hold it up.'
                    : run.fight
                      ? run instanceof Colossus
                        ? 'Only what burns can be hurt.'
                        : 'Let a whole pattern miss you, and he lies open.'
                      : 'Three hits, then back to the last checkpoint.',
      'Continue',
      () => {},
    );
  }
};
$('pause').onclick = pause;
$('cover-again').onclick = () => {
  cover.hidden = true;
  $('pause').textContent = 'Pause';
  stage!.run(fresh());
  audio.pause(false);
  stage!.paused = false;
};
addEventListener('keydown', e => {
  if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey) {
    if (controls.open) controls.close();
    else if (cover.hidden) pause();
    else if (!ended) $('cover-go').click();
  }
});
addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
const time = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function each() {
  const hidden = run instanceof Swarm && run.spider?.act === 'hide';
  audio.hush(hidden || (run instanceof Swarm && (run.slowed || !!run.spider?.dawns)));
  audio.heat((run.hero.prey ?? []).some(p => Math.hypot(p[0] - run!.hero.x, p[1] - run!.hero.y) < 260));
  audio.near(
    'holeHum',
    run instanceof Swarm && run.health > 0 && !hidden
      ? Math.sqrt(Math.min(1, Math.hypot(...run.horde.pull(run.x, run.z)) / 105))
      : 0,
  );
  if (run instanceof Chosen) {
    audio.view(run.ear, 192);
    if (run.line) {
      say(run.line, 3.2);
      run.line = null;
    }
  } else if (run instanceof Ride) {
    audio.view(run.ear, 213);
    if (run.time < 0.2) say('Hold Space to be tiny. It takes your breath.', 7);
  } else if (run instanceof Swarm) {
    audio.view(run.ear, 230);
    audio.gaze(run.loud ? 1 : 0);
    const tune = audio.engine?.where();
    if (tune?.id.startsWith('gates')) run.hear(tune.bar, kick(tune.bar), bass(tune.bar));
  } else if (run instanceof Unseen) {
    audio.view(run.ear, 260);
    audio.gaze(run.room.held);
    white.hidden = run.white <= 0;
    white.style.opacity = String(run.white);
  } else if (run instanceof Hold) {
    audio.view(run.ear, 320);
  } else if (run instanceof Colossus) {
    audio.view(run.ear, 320);
    const up = run.ascent;
    if (up) up.rules.pulse = song === 'zone' && !admin.slowed ? audio.beat() : null;
    if (up?.scene === 'climb' && up.since < 0.2 && !up.deaths && !up.hero.y)
      say('W, A, S and D climb, Shift climbs faster. Space leaps, C dashes to the side', 6);
    if (run.scene === 'blast' || run.scene === 'won') stage!.renderer.ahead(['hide'], SPIDER, CLOTH);
  } else {
    audio.view(run.scene === 'saint' || run.scene === 'won' ? 0 : run.cam, 192);
    if (run.scene === 'won' && run.fight?.won) run.ready = stage!.renderer.ahead(NEXT.places, NEXT.meshes, STORM) >= 1;
  }
  score();
  const fight =
    run instanceof Unseen || run instanceof Swarm || run instanceof Ride || run instanceof Chosen || run instanceof Hold
      ? null
      : run instanceof Colossus
        ? (run.heart ?? run.fight)
        : run.fight;
  if (fight) fight.pulse = song === 'boss' && !admin.slowed ? audio.beat() : null;
  for (const e of run.heard) {
    if (run instanceof Chosen) {
      audio.play((CHOSEN_SOUND[e.kind] ?? e.kind) as never, e.x, e.level);
      if (e.kind === 'lap') void audio.prepare('boss');
      continue;
    }
    if (run instanceof Hold) {
      audio.play((HAND_SOUND[e.kind] ?? e.kind) as never, e.x, e.level);
      continue;
    }
    if (run instanceof Ride) {
      audio.play((SHAFT_SOUND[e.kind] ?? e.kind) as never, e.x, e.level);
      continue;
    }
    if (run instanceof Swarm) {
      if (e.kind === 'death' && run.heard.some(q => q.kind === 'holeFall')) continue;
      audio.play(CLOTH_SOUND[e.kind] ?? e.kind, e.x, e.level);
      if (e.kind === 'spiderWake') say(NAME, 3);
      if (e.kind === 'spiderForm') say(run.boss!.phase, 3);
      continue;
    }
    if (run instanceof Unseen) {
      audio.play(DEEP_SOUND[e.kind] ?? e.kind, e.x);
      if (e.kind === 'bossRise') say('The Choir', 3);
      if (e.kind === 'choirWake') say('The Watcher', 3);
      if (e.kind === 'manyWake') say('The Many', 3);
      continue;
    }
    audio.play(e.kind, e.x, e.level);
    if (e.kind === 'phase') audio.phase(e.x);
    if (e.kind === 'bossRise') audio.phase(run.fight?.phase ?? 0);
    if (run instanceof Colossus) {
      if (e.kind === 'giantRoar' && run.climb.part === 'reveal') say('The One Who Kneels', 3.6);
      if (e.kind === 'crown') {
        audio.phase(e.x);
        say(run.boss!.phase);
      }
      if (e.kind === 'phase') say(run.boss!.phase);
      if (e.kind === 'worldTurn') void audio.prepare('boss');
      continue;
    }
    if (e.kind === 'checkpoint' && run.checkpoint === CHECKPOINTS.length - 1) void audio.prepare('boss');
    if (e.kind === 'checkpoint') say('The candle takes your name');
    if (e.kind === 'phase') say(run.boss!.phase);
    if (e.kind === 'bossRise') say(run.boss!.name, 3.4);
    if (e.kind === 'clear') say('The road opens');
  }
  run.heard.length = 0;
  hud.classList.toggle(
    'away',
    (run instanceof Run && (!!run.last || !!run.grasp)) ||
      (run instanceof Colossus &&
        (run.scene === 'cast' || run.rising || (!!run.ascent && run.ascent.scene !== 'climb'))) ||
      (run instanceof Swarm && run.slowed) ||
      (run instanceof Chosen && run.ending) ||
      (run instanceof Hold && run.scene !== 'fight'),
  );
  arms.show(run.kit, run.hero);
  run.kit.endless = admin.on && admin.nukes;
  const call = run instanceof Swarm ? run.call : null;
  if (call !== called || (call && performance.now() - calledAt > 1500)) {
    if (call) say(call, 2.2);
    else if (called) $('say').classList.remove('on');
    called = call;
    calledAt = performance.now();
    $('arms').classList.toggle('call', !!call && run.kit.nukes > 0);
  }
  const b = run.boss ?? (run instanceof Swarm ? run.progress : null),
    k = `${run.health}/${run.max}/${b?.share}/${b?.phase}`;
  if (k !== shown) {
    shown = k;
    const life = $('life');
    while (life.children.length < run.max) life.append(document.createElement('i'));
    while (life.children.length > run.max) life.lastChild!.remove();
    [...life.children].forEach((c, i) => {
      c.classList.toggle('back', i < run.health && (c.classList.contains('gone') || c.classList.contains('back')));
      c.classList.toggle('gone', i >= run.health);
    });
    life.classList.toggle('last', run.health === 1 && run.max > 1);
    life.setAttribute('aria-label', `${Math.max(0, run.health)} of ${run.max} hits left`);
    $('boss').hidden = !b;
    if (b) {
      $('boss-name').textContent = `${b.name}: ${b.phase}`;
      ($('boss-bar').firstElementChild as HTMLElement).style.width = `${b.share * 100}%`;
    }
  }
  const { stamina, winded, refused } = run.hero,
    breath = $('breath');
  (breath.firstElementChild as HTMLElement).style.transform = `scaleX(${stamina})`;
  breath.classList.toggle('full', stamina >= 1);
  breath.classList.toggle('winded', winded);
  breath.classList.toggle('refused', refused > 0);
  breath.classList.toggle('short', stamina < COST);
  if (
    !(
      run instanceof Unseen ||
      run instanceof Swarm ||
      run instanceof Ride ||
      run instanceof Chosen ||
      run instanceof Hold
    ) &&
    run.finished
  ) {
    if (!leaving) {
      leaving = true;
      setTimeout(onward);
    }
    return;
  }
  if (run.finished && !ended) {
    ended = true;
    audio.play('won');
    const d = run.deaths;
    open(
      run instanceof Hold
        ? 'It lost its hold'
        : run instanceof Chosen
          ? 'Somebody was playing'
          : run instanceof Ride
            ? 'Out of the shaft'
            : run instanceof Swarm
              ? 'Its hours are yours'
              : 'It has seen you',
      `${run instanceof Hold ? 'The first of three parts. Next it stands up.' : run instanceof Chosen ? 'This is as far as the idea goes, for now.' : run instanceof Ride ? 'Only a sketch of how it could play.' : run instanceof Swarm ? `${run.horde.kills} torn apart, ${run.horde.best} in one chain. This is as far as the road goes, for now.` : 'The rest of this place is not settled yet.'} ${time(run.seconds)}, ${d === 0 ? 'without dying' : d === 1 ? 'one death' : `${d} deaths`}.`,
      'Play again',
      () => stage!.run(fresh()),
    );
  }
}
/** Softer pictures to compare, a test: O while playing, or the pause screen. */
const looks = new Looks(
  () => stage?.look,
  t => say(t, 2),
);
$('cover-line').after(looks.box);
/** Kinds of outline to compare, a test: N while playing. */
const LINES: [string, number, number][] = [
  ['Ink, thick and uneven', 1, 1],
  ['Ink with a pale edge', 2, 1],
  ['Restless ink', 3, 1],
  ['The same line on everything', 0, 0],
];
let lineAt = 0;
addEventListener('keydown', e => {
  if (e.code === 'KeyN' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && stage && cover.hidden && !hud.hidden) {
    lineAt = (lineAt + 1) % LINES.length;
    const [name, ink, aim] = LINES[lineAt];
    Object.assign(stage.look, { ink, aim });
    say(`Outline ${lineAt + 1} of ${LINES.length}: ${name}`, 2);
  }
});
addEventListener('keydown', e => {
  if (e.code === 'KeyO' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && stage && cover.hidden && !hud.hidden)
    looks.next();
});
/** The light of what burns and the smoke of the Saint's hall: T switches them. They are on, and off at once where the machine can't keep up. That is remembered, and so is what the player chose. */
const TASTES = {
    KeyT: ['living', 'The new light and smoke', 'The old light and smoke'],
  } as const,
  TASTE = 'diabolical-light';
const taste = (key: 'living', on: number) => {
  look[key] = on;
  try {
    localStorage.setItem(TASTE, JSON.stringify({ living: look.living }));
  } catch {
    /* optional */
  }
};
try {
  const q = JSON.parse(localStorage.getItem(TASTE) ?? '{}');
  if (q.living === 0) look.living = 0;
} catch {
  /* optional */
}
addEventListener('keydown', e => {
  if (e.code !== 'KeyT' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !stage || !cover.hidden || hud.hidden)
    return;
  const [key, on, off] = TASTES[e.code];
  if (!(run instanceof Run || run instanceof Colossus)) {
    say('T: only in acts 1 and 2', 2);
    return;
  }
  taste(key, look[key] > 0 ? 0 : 1);
  say(look[key] ? on : off, 2);
});
/** What the keys do, in the place he is in or has chosen. Opened in the middle of a fight it pauses, and closing it plays on. */
const controls = new Controls(view, () => (zone === 4 ? 'shaft' : zone === 3 ? 'above' : 'road'));
$('controls-open').onclick = $('cover-controls').onclick = () => controls.show();
fullscreen(view, $('fullscreen'));
const hush = () => {
  $('sound').textContent = audio.volumes.mute ? 'Sound is off' : 'Sound is on';
  $('sound').setAttribute('aria-pressed', String(!audio.volumes.mute));
};
$('sound').onclick = () => {
  audio.set({ mute: !audio.volumes.mute });
  hush();
};
hush();
addEventListener('keydown', e => {
  if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey) $('sound').click();
});
/** The same two sliders stand in the pause screen and on the start screen, and always agree. */
const sliders: (() => void)[] = [];
const slide = (i: HTMLInputElement, k: 'music' | 'effects') => {
  const show = () => {
    i.value = String(audio.volumes[k]);
    i.style.setProperty('--at', `${audio.volumes[k] * 100}%`);
  };
  show();
  i.oninput = () => {
    audio.set({ [k]: +i.value });
    for (const f of sliders) f();
  };
  if (k === 'effects') i.onchange = () => audio.play('hit');
  return show;
};
for (const k of ['music', 'effects'] as const) sliders.push(slide($<HTMLInputElement>(`vol-${k}`), k));
const volume = (name: string, k: 'music' | 'effects') => {
  const l = document.createElement('label'),
    i = document.createElement('input');
  i.type = 'range';
  i.min = '0';
  i.max = '1';
  i.step = '.05';
  i.setAttribute('aria-label', name);
  l.append(name, i);
  sliders.push(slide(i, k));
  return l;
};
/** The buttons under the picture, as rows under Options. They say what the real ones say. */
const twin = (id: string) => {
  const real = $<HTMLButtonElement>(id),
    b = button('', () => real.click()),
    copy = () => {
      b.textContent = real.textContent;
      b.hidden = real.hidden;
    };
  copy();
  new MutationObserver(copy).observe(real, { childList: true, characterData: true, subtree: true, attributes: true });
  return b;
};
const lab = document.createElement('a');
lab.href = './lab.html';
lab.textContent = 'Visual Laboratory';
const front = new Front({
  places: PLACES,
  still: calm,
  choose: p => {
    zone = p.zone;
    spot = find(p.at);
  },
  // From here on sound is allowed. The start screen has a slow, quiet song of its own, so that the real one comes as a shock.
  wake: () => {
    void audio.unlock();
    audio.music('menu', 1.5);
    void audio.prepare('zone');
    for (const n of ['ledge', 'frame', ...CARVED[0]]) fetch(FILES[n], { priority: 'low' }).catch(() => {});
  },
  play: kind => audio.play(kind),
  controls: () => controls.show(),
  covered: () => controls.open,
  options: [volume('Music', 'music'), volume('Effects', 'effects'), twin('sound'), twin('fullscreen'), lab],
});
gate(
  view,
  look,
  s => {
    stage = s;
    s.onTired = why => {
      taste('living', 0);
      say(
        why === 'too slow'
          ? 'The new light was too slow here, so it is off. T turns it on again'
          : "This graphics card can't draw the new light",
        4,
      );
    };
    looks.recall();
    s.beforeDraw = () => {
      if (hud.hidden) {
        hud.hidden = false;
        $('pause').hidden = false;
      }
      if (controls.open && cover.hidden && !ended) {
        pause();
        controls.after = () => $('cover-go').click();
      }
      each();
      admin.draw();
    };
  },
  {
    world: () => fresh(),
    front,
    before: async () => {
      void audio.unlock();
      // The menu falls silent at once, and it stays silent until the game is there.
      audio.music(null, 0.45);
      song = null;
      starts = true;
      for (const n of ['ledge', 'frame', ...CARVED[zone]]) fetch(FILES[n], { priority: 'low' }).catch(() => {});
      for (const u of Object.values(SHAPES[zone])) fetch(u, { priority: 'low' }).catch(() => {});
    },
  },
);
// Which version this is, on the start screen and while paused. Word and number come from tools/publish/site.sh.
for (const at of [view.querySelector('.front-frame')!, cover]) {
  const v = document.createElement('div');
  v.className = 'version';
  v.textContent = import.meta.env.VITE_VERSION
    ? `${import.meta.env.VITE_CHANNEL ?? 'Version'} ${import.meta.env.VITE_VERSION}`
    : 'Unpublished version';
  at.append(v);
}
