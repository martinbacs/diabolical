// The game's own page: choose where to begin, press Start, play. The rules are in game/Run.ts; this only shows and hears them.
import { DEFAULTS, type Look } from './engine/renderer/settings';
import type { Stage } from './engine/core/Stage';
import { Looks } from './game/ui/looks';
import { FILES } from './game/carvings';
import type { Level } from './game/combat';
import { Run } from './game/Run';
import { Colossus, SKIES as STORM } from './game/colossus/Colossus';
import { FILES as MESHES } from './game/colossus/giant';
import { FILES as UNSEEN, Unseen } from './game/gaze/Unseen';
import { LAIR, NAME, SKIES as CLOTH, Swarm } from './game/swarm/Swarm';
import { FILES as SPIDER } from './game/swarm/boss/body';
import { Ride, SOUND as SHAFT_SOUND } from './game/flight/Ride';
import { Chosen, SOUND as CHOSEN_SOUND } from './game/chosen/Chosen';
import { Ascent, FILES as CLIMB, SOUND as CLIMB_SOUND } from './game/colossus/ascent/Ascent';
import { Hold, FILES as HAND, SOUND as HAND_SOUND } from './game/colossus/hold/Hold';
import { FILES as SHAFT } from './game/flight/draw';
import { NEXT_ZONE, ZONES } from './game/admin/spots';
import { BROOD } from './game/enemies/carvings';
import { COST } from './game/player/Hero';
import { CHECKPOINTS } from './game/zone/level';
import { Admin } from './game/admin/Admin';
import { Arms } from './game/ui/arms';
import { fullscreen } from './game/ui/fullscreen';
import { gate } from './game/ui/gate';
import { Controls } from './game/ui/controls';
import { playIdent } from './branding/marbac-games/ident';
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
  spiderFeint: 'spiderDraw',
  eyeOpen: 'greatOpen',
};
type Zone = Run | Colossus | Unseen | Swarm | Ride | Chosen | Ascent | Hold;
/** Files each zone needs besides its own place's, so that they can load while the intro plays. */
const SHAPES: Record<string, string>[] = [{}, MESHES, UNSEEN, SPIDER, SHAFT, {}, CLIMB, HAND];
const NEXT = { places: [...Object.keys(BROOD), 'hide'], meshes: MESHES };
/** The sculptures each zone shows, and no others: act 1's alone are 15 MB. */
const CARVED = [Run.PLACES, NEXT.places, ['hide'], ['hide'], ['hide'], ['hide'], ['hide'], ['hide']];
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
            : run instanceof Colossus || run instanceof Ascent || run instanceof Hold
              ? run.song
              : run.scene === 'road'
                ? 'zone'
                : run.scene === 'saint' && !run.last
                  ? 'boss'
                  : null;
  if (want !== song) {
    song = want;
    if (want) audio.music(want);
    else audio.rest((run instanceof Run && run.last) || (run instanceof Colossus && run.rising) ? 0.15 : 1.5);
  }
};
/** Straight to the spider, for now, so that it can be tried. */
let lair = false;
/** The only difficulty for now. The rules and their tests still know the harder ones (LEVELS in game/combat.ts). */
const level: Level = 'normal';
let stage: Stage | null = null,
  run: Zone,
  zone = 0,
  leaving = false,
  shown = '',
  said = 0,
  ended = false,
  introduced = false;
const fresh = (from?: Zone) => {
  run =
    from ??
    (zone === 7
      ? new Hold(level, { film: true, seed: Date.now() % 1e6 })
      : zone === 6
        ? new Ascent(level, { film: true, seed: Date.now() % 1e6 })
        : zone === 5
          ? new Chosen(level, (Date.now() % 1e6) + 1)
          : zone === 4
            ? new Ride(level, (Date.now() % 1e6) + 1)
            : zone === 3
              ? new Swarm(level, Date.now() % 1e6, lair ? LAIR : 0)
              : zone === 2
                ? new Unseen(level, Date.now() % 1e6)
                : zone
                  ? new Colossus(level, { seed: Date.now() % 1e6 })
                  : new Run(level, { seed: Date.now() % 1e6 }));
  void audio.prepare(
    zone === 5 || zone === 6 ? 'zone' : zone === 4 || zone === 7 ? 'boss' : zone >= 2 ? 'gates' : 'zone',
  );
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
/** The start screen's places. Each of the acts is normally reached by beating the one before; what is still being worked on stands apart under WIP. */
const PLACES: {
  name: string;
  says: string;
  zone: number;
  lair?: boolean;
  wip?: boolean;
}[] = [
  { name: ZONES[0], says: 'Act 1', zone: 0 },
  { name: ZONES[1], says: 'Act 2', zone: 1 },
  { name: ZONES[3], says: 'Act 3, seen from above', zone: 3 },
  {
    name: ZONES[2],
    says: 'The first rooms of a zone that needs more work',
    zone: 2,
    wip: true,
  },
  {
    name: 'The spider',
    says: 'Straight to what waits at the end of Under the Cloth',
    zone: 3,
    lair: true,
    wip: true,
  },
  {
    name: 'The shaft',
    says: 'A sketch of zone 4: how it could play',
    zone: 4,
    wip: true,
  },
  {
    name: 'The chosen',
    says: 'A first look at act 4: what comes after the spider',
    zone: 5,
    wip: true,
  },
  {
    name: 'The ascent',
    says: 'Act 2, a trial: climbing the arm instead of running on it',
    zone: 6,
    wip: true,
  },
  {
    name: 'The hand',
    says: 'Act 2, a trial: the first part of a new battle with the head',
    zone: 7,
    wip: true,
  },
];
const group = (name: string) => {
  const d = document.createElement('div');
  d.className = 'levels';
  d.setAttribute('role', 'group');
  d.setAttribute('aria-label', name);
  return d;
};
const button = (name: string, act: () => void) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = name;
  b.onclick = act;
  return b;
};
const where = group('Zone'),
  tabs = group('Show'),
  marks: (() => void)[] = [];
let place = PLACES[0];
tabs.classList.add('tabs');
const choose = (p: typeof place) => {
  place = p;
  zone = p.zone;
  lair = !!p.lair;
  for (const mark of marks) mark();
};
for (const p of PLACES) {
  const b = button(p.name, () => choose(p));
  b.title = p.says;
  marks.push(() => {
    b.hidden = !p.wip !== !place.wip;
    b.setAttribute('aria-pressed', String(p === place));
  });
  where.append(b);
}
for (const [name, wip] of [
  ['Play', false],
  ['WIP', true],
] as const) {
  const b = button(name, () => {
    if (!!place.wip !== wip) choose(PLACES.find(p => !!p.wip === wip)!);
  });
  b.title = wip ? 'Unfinished places, to try out' : 'The game';
  marks.push(() => b.setAttribute('aria-pressed', String(!!place.wip === wip)));
  tabs.append(b);
}
choose(place);
const choices = document.createElement('div');
choices.append(tabs, where);
/** Straight on to what comes next. */
const onward = () => {
  const keep = run.kit.save();
  const out = run instanceof Run && run.grasp;
  zone = NEXT_ZONE[zone] ?? zone;
  lair = false;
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
        : run instanceof Ascent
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
  audio.hush(hidden);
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
    if (tune?.id.startsWith('gates')) run.hear(tune.bar, kick(tune.bar));
  } else if (run instanceof Unseen) {
    audio.view(run.ear, 260);
    audio.gaze(run.room.held);
    white.hidden = run.white <= 0;
    white.style.opacity = String(run.white);
  } else if (run instanceof Hold) {
    audio.view(run.ear, 320);
  } else if (run instanceof Ascent) {
    audio.view(run.ear, 320);
    if (run.scene === 'climb' && run.since < 0.2 && !run.deaths && !run.hero.y)
      say('W, A, S and D climb, Shift climbs faster. Space leaps', 5);
  } else if (run instanceof Colossus) {
    audio.view(run.ear, 320);
    if (run.scene === 'blast' || run.scene === 'won') stage!.renderer.ahead(['hide'], SPIDER, CLOTH);
  } else {
    audio.view(run.scene === 'saint' || run.scene === 'won' ? 0 : run.cam, 192);
    if (run.scene === 'won' && run.fight?.won) run.ready = stage!.renderer.ahead(NEXT.places, NEXT.meshes, STORM) >= 1;
  }
  score();
  const fight =
    run instanceof Unseen ||
    run instanceof Swarm ||
    run instanceof Ride ||
    run instanceof Chosen ||
    run instanceof Ascent ||
    run instanceof Hold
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
    if (run instanceof Ascent) {
      audio.play((CLIMB_SOUND[e.kind] ?? e.kind) as never, e.x, e.level);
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
    if (e.kind === 'clawKey') say('E throws the claw', 4);
    if (e.kind === 'checkpoint') say('The candle takes your name');
    if (e.kind === 'phase') say(run.boss!.phase);
    if (e.kind === 'bossRise') say(run.boss!.name, 3.4);
    if (e.kind === 'clear') say('The road opens');
  }
  run.heard.length = 0;
  hud.classList.toggle(
    'away',
    (run instanceof Run && (!!run.last || !!run.grasp)) ||
      (run instanceof Colossus && (run.scene === 'cast' || run.rising)) ||
      (run instanceof Chosen && run.ending) ||
      (run instanceof Ascent && run.scene !== 'climb') ||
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
    [...life.children].forEach((c, i) => c.classList.toggle('gone', i >= run.health));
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
      run instanceof Ascent ||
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
        : run instanceof Ascent
          ? 'Over its elbow'
          : run instanceof Chosen
            ? 'Somebody was playing'
            : run instanceof Ride
              ? 'Out of the shaft'
              : run instanceof Swarm
                ? 'Its hours are yours'
                : 'It has seen you',
      `${run instanceof Hold ? 'The first of three parts. Next it stands up.' : run instanceof Ascent ? 'A trial of how the arm could play.' : run instanceof Chosen ? 'This is as far as the idea goes, for now.' : run instanceof Ride ? 'Only a sketch of how it could play.' : run instanceof Swarm ? `${run.horde.kills} torn apart, ${run.horde.best} in one chain. This is as far as the road goes, for now.` : 'The rest of this place is not settled yet.'} ${time(run.seconds)}, ${d === 0 ? 'without dying' : d === 1 ? 'one death' : `${d} deaths`}.`,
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
  ['The same line on everything', 0, 0],
  ['Ink, thick and uneven', 1, 1],
  ['Ink with a pale edge', 2, 1],
  ['Restless ink', 3, 1],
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
/** The light of what burns and the smoke of the Saint's hall: T switches them. Y switches between pieces and sparks where something is hit. Both are on, and off at once where the machine can't keep up. That is remembered, and so is what the player chose. */
const TASTES = {
    KeyT: ['living', 'The new light and smoke', 'The old light and smoke'],
    KeyY: ['shreds', 'They break into pieces', 'The old sparks'],
  } as const,
  TASTE = 'diabolical-light';
const taste = (key: 'living' | 'shreds', on: number) => {
  look[key] = on;
  try {
    localStorage.setItem(TASTE, JSON.stringify({ living: look.living, shreds: look.shreds }));
  } catch {
    /* optional */
  }
};
try {
  const q = JSON.parse(localStorage.getItem(TASTE) ?? '{}');
  for (const k of ['living', 'shreds'] as const) if (q[k] === 0) look[k] = 0;
} catch {
  /* optional */
}
addEventListener('keydown', e => {
  if (
    !(e.code === 'KeyT' || e.code === 'KeyY') ||
    e.repeat ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    !stage ||
    !cover.hidden ||
    hud.hidden
  )
    return;
  const [key, on, off] = TASTES[e.code];
  if (!(run instanceof Run) && !(key === 'living' && run instanceof Colossus)) {
    say(key === 'living' ? 'T: only in acts 1 and 2' : 'Y: only in act 1', 2);
    return;
  }
  taste(key, look[key] > 0 ? 0 : 1);
  say(look[key] ? on : off, 2);
});
/** What the keys do, in the place he is in or has chosen. Opened in the middle of a fight it pauses, and closing it plays on. */
const controls = new Controls(view, () => (zone === 4 ? 'shaft' : zone === 3 ? 'above' : 'road'));
const also = button('Controls', () => controls.show());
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
for (const k of ['music', 'effects'] as const) {
  const i = $<HTMLInputElement>(`vol-${k}`);
  i.value = String(audio.volumes[k]);
  i.oninput = () => audio.set({ [k]: +i.value });
  if (k === 'effects') i.onchange = () => audio.play('hit');
}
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
    extra: choices,
    also,
    intro: 'A road of bone, and what waits at the end of it.',
    // While the studio intro plays, files download. The graphics card gets the game afterwards.
    before: async () => {
      void audio.unlock();
      for (const n of ['ledge', 'frame', ...CARVED[zone]]) fetch(FILES[n], { priority: 'low' }).catch(() => {});
      if (introduced) return;
      introduced = true;
      for (const u of Object.values(SHAPES[zone])) fetch(u, { priority: 'low' }).catch(() => {});
      const ctx = audio.engine?.ctx;
      if (ctx && ctx.state !== 'running')
        await Promise.race([ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 400))]);
      await playIdent(view, audio.volumes.mute ? {} : { audio: ctx }).done;
    },
  },
);
// Which version this is, on the start screen and while paused. Word and number come from tools/publish/site.sh.
for (const at of [view.querySelector('.gate')!, cover]) {
  const v = document.createElement('div');
  v.className = 'version';
  v.textContent = import.meta.env.VITE_VERSION
    ? `${import.meta.env.VITE_CHANNEL ?? 'Version'} ${import.meta.env.VITE_VERSION}`
    : 'Unpublished version';
  at.append(v);
}
