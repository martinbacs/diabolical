// The laboratory page: builds its controls from the engine's settings list and drives a live Stage.
import type { Stage } from '../../engine/core/Stage';
import { fullscreen } from '../../game/ui/fullscreen';
import { gate } from '../../game/ui/gate';
import { LAYERS, type Layer } from '../../engine/renderer/Renderer';
import { DEFAULTS, SETTINGS, TABS, type Look, type Setting } from '../../engine/renderer/settings';
import { PLAIN, PRESETS } from './presets';
import { LabState, difference, fromText, toText } from './state';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const el = <
  K extends 'div' | 'span' | 'label' | 'button' | 'input' | 'select' | 'option' | 'optgroup' | 'small' | 'h2',
>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  ...kids: (Node | string)[]
): HTMLElementTagNameMap[K] => {
  const e = Object.assign(document.createElement(tag) as HTMLElement, props) as HTMLElementTagNameMap[K];
  e.append(...kids);
  return e;
};
// Private windows and embedded pages can refuse storage; the laboratory still works, it just forgets.
const store = {
  get(k: string): any {
    try {
      return JSON.parse(localStorage.getItem(k) ?? 'null');
    } catch {
      return null;
    }
  },
  set(k: string, v: unknown) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch {
      return false;
    }
  },
};
const LAST = 'diabolical-lab-last',
  MINE = 'diabolical-lab-looks';

const calm: Look = matchMedia('(prefers-reduced-motion: reduce)').matches
  ? { breath: 0, flow: 0.2, flowSpeed: 0.3, warp: 0, distort: 0 }
  : {};
const state = new LabState(store.get(LAST) ?? calm);
const saved = store.get(MINE);
const mine: Record<string, Look> = saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {};

// ---- controls
let tab = 'scene';
const refreshers = new Map<string, () => void>();
function control(s: Setting) {
  const id = `s-${s.key}`,
    box = el('div', { className: 'ctl' }),
    back = el('button', { className: 'back', textContent: 'Reset', type: 'button' });
  back.setAttribute('aria-label', `Reset ${s.label}`);
  back.onclick = () => state.set(s.key, s.def);
  box.append(el('label', { htmlFor: id, textContent: s.label }));
  let show: () => void;
  if ('options' in s) {
    const sel = el(
      'select',
      { id },
      ...Object.entries(s.options).map(([value, textContent]) => el('option', { value, textContent })),
    );
    sel.onchange = () => state.set(s.key, sel.value);
    show = () => {
      sel.value = state.look[s.key];
    };
    box.append(el('span', { className: 'val' }, back), sel);
  } else if ('colour' in s) {
    const c = el('input', { id, type: 'color' });
    c.oninput = () => state.set(s.key, c.value);
    show = () => {
      c.value = state.look[s.key];
    };
    box.append(el('span', { className: 'val' }, back, c));
  } else {
    const lim = { min: String(s.min), max: String(s.max), step: String(s.step) },
      r = el('input', { id, type: 'range', ...lim }),
      n = el('input', { type: 'number', ...lim });
    n.setAttribute('aria-label', `${s.label}, exact value`);
    r.oninput = () => state.set(s.key, +r.value);
    r.onpointerup = () => r.blur();
    n.onchange = () => {
      if (n.value !== '') state.set(s.key, +n.value);
      show();
    };
    show = () => {
      const v = state.look[s.key];
      r.value = v;
      if (document.activeElement !== n) n.value = String(v);
      r.style.setProperty('--p', `${((v - s.min) / (s.max - s.min)) * 100}%`);
    };
    n.onblur = () => {
      n.value = String(state.look[s.key]);
    };
    box.append(el('span', { className: 'val' }, back, n, s.unit?.trim() ?? ''), r);
  }
  if (s.hint) box.append(el('small', { textContent: s.hint }));
  refreshers.set(s.key, () => {
    show();
    box.classList.toggle('mod', state.look[s.key] !== s.def);
  });
  return box;
}
function openTab(id: string, focus = false) {
  tab = id;
  refreshers.clear();
  const list = SETTINGS.filter(s => s.tab === id),
    out: Node[] = [];
  const reset = el('button', { textContent: 'Reset category', type: 'button' }),
    lock = el('input', { type: 'checkbox', id: 'lock', checked: state.locks.has(id) });
  reset.onclick = () => state.resetTab(id);
  lock.onchange = () => {
    lock.checked ? state.locks.add(id) : state.locks.delete(id);
  };
  out.push(
    el(
      'div',
      { className: 'top' },
      id === 'scene' ? 'Mutate never touches these' : el('label', {}, lock, 'Lock against Mutate'),
      reset,
    ),
  );
  for (const g of new Set(list.map(s => s.group)))
    out.push(el('h2', { textContent: g }), ...list.filter(s => s.group === g).map(control));
  $('controls').replaceChildren(...out);
  $('controls').scrollTop = 0;
  $('controls').setAttribute('aria-labelledby', `t-${id}`);
  for (const b of tabs) {
    const on = b.id === `t-${id}`;
    b.setAttribute('aria-selected', String(on));
    b.tabIndex = on ? 0 : -1;
    if (on && focus) b.focus();
  }
  refresh();
}
const tabs = Object.entries(TABS).map(([id, name]) => {
  const b = el('button', { id: `t-${id}`, textContent: name, type: 'button' });
  b.setAttribute('role', 'tab');
  b.setAttribute('aria-controls', 'controls');
  b.onclick = () => openTab(id);
  return b;
});
$('tabs').append(...tabs);
$('tabs').onkeydown = e => {
  const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
  if (!d) return;
  e.preventDefault();
  const k = Object.keys(TABS);
  openTab(k[(k.indexOf(tab) + d + k.length) % k.length], true);
};

// ---- presets and saved looks
const preset = $<HTMLSelectElement>('preset'),
  same = (a: Look, b: Look) =>
    JSON.stringify(difference({ ...DEFAULTS, ...a })) === JSON.stringify(difference({ ...DEFAULTS, ...b }));
function listLooks() {
  const group = (label: string, prefix: string, o: Record<string, Look>) => {
    const g = el('optgroup', { label });
    g.append(...Object.keys(o).map(k => el('option', { value: prefix + k, textContent: k })));
    return g;
  };
  preset.replaceChildren(
    el('option', { value: '', textContent: 'Your changes' }),
    group('Built in', 'p:', PRESETS),
    ...(Object.keys(mine).length ? [group('Saved by you', 'm:', mine)] : []),
  );
}
preset.onchange = () => {
  const v = preset.value,
    l = v.startsWith('p:') ? PRESETS[v.slice(2)] : mine[v.slice(2)];
  if (l) state.apply(l);
  preset.blur();
};
let saveSoon = 0;
function refresh() {
  refreshers.forEach(f => f());
  $<HTMLButtonElement>('undo').disabled = !state.canUndo;
  $<HTMLButtonElement>('redo').disabled = !state.canRedo;
  for (const b of tabs)
    b.classList.toggle(
      'mod',
      SETTINGS.some(s => `t-${s.tab}` === b.id && state.look[s.key] !== s.def),
    );
  const m = Object.keys(mine).find(k => same(mine[k], state.look)),
    p = Object.keys(PRESETS).find(k => same(PRESETS[k], state.look));
  preset.value = m ? `m:${m}` : p ? `p:${p}` : '';
  $('forget').hidden = !m;
  clearTimeout(saveSoon);
  saveSoon = window.setTimeout(() => store.set(LAST, difference(state.look)), 300);
}
state.onChange = refresh;

// ---- dialog, shared by Save, Text and Delete
const dlg = $<HTMLDialogElement>('dlg'),
  name = $<HTMLInputElement>('dn'),
  area = $<HTMLTextAreaElement>('da');
let accept: () => void = () => {};
function ask(o: { title: string; note: string; ok: string; name?: string; text?: string; go: () => void }) {
  $('dt').textContent = o.title;
  $('dp').textContent = o.note;
  $('dk').textContent = o.ok;
  $('de').textContent = '';
  $('dc').textContent = 'Copy';
  name.hidden = o.name === undefined;
  area.hidden = $('dc').hidden = o.text === undefined;
  name.value = o.name ?? '';
  area.value = o.text ?? '';
  accept = o.go;
  dlg.showModal();
}
dlg.querySelector('form')!.onsubmit = e => {
  e.preventDefault();
  try {
    accept();
    dlg.close();
  } catch (x) {
    $('de').textContent = (x as Error).message;
  }
};
$('dx').onclick = () => dlg.close();
$('dc').onclick = async () => {
  try {
    await navigator.clipboard.writeText(area.value);
    $('dc').textContent = 'Copied';
  } catch {
    area.select();
    $('de').textContent = 'The browser blocked copying. The text is selected, so press Ctrl+C.';
  }
};
$('save').onclick = () =>
  ask({
    title: 'Save this look',
    note: 'It stays in this browser. Use Text to move it elsewhere.',
    ok: 'Save',
    name: '',
    go: () => {
      const n = name.value.trim();
      if (!n) throw new Error('Give the look a name.');
      if (Object.hasOwn(PRESETS, n)) throw new Error('A built-in look has that name.');
      if (Object.hasOwn(mine, n) && !$('de').textContent)
        throw new Error(`"${n}" exists. Press Save again to replace it.`);
      mine[n] = difference(state.look);
      if (!store.set(MINE, mine)) {
        delete mine[n];
        throw new Error('This page cannot store looks here. Use Text to keep it.');
      }
      listLooks();
      refresh();
    },
  });
$('text').onclick = () =>
  ask({
    title: 'This look as text',
    note: 'Copy it to share or keep it, or paste another look over it and load that.',
    ok: 'Load',
    text: toText(state.look, preset.selectedOptions[0]?.textContent ?? undefined),
    go: () => state.apply(fromText(area.value).look),
  });
$('forget').onclick = () => {
  const k = preset.value.slice(2);
  ask({
    title: `Delete "${k}"?`,
    note: 'The picture stays as it is, but the saved look is gone for good.',
    ok: 'Delete',
    go: () => {
      delete mine[k];
      store.set(MINE, mine);
      listLooks();
      refresh();
    },
  });
};

// ---- the living scene
listLooks();
openTab('scene');
{
  let stage: Stage | null = null;
  const view = $('view'),
    layer = $<HTMLSelectElement>('layer');
  fullscreen(view, $<HTMLButtonElement>('fullscreen'));
  gate(view, state.look, s => {
    stage = s;
    s.shiftMoves = true;
    (window as any).stage = s;
    s.renderer.layer = layer.value as Layer;
  });
  const compare = (on: boolean) => {
    if (stage) stage.look = on ? { ...state.look, ...PLAIN } : state.look;
    $('compare').classList.toggle('on', on);
    $('tag').hidden = !on;
  };
  const cb = $('compare');
  cb.onpointerdown = e => {
    cb.setPointerCapture(e.pointerId);
    compare(true);
  };
  cb.onpointerup = cb.onpointercancel = () => compare(false);
  cb.onkeydown = e => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      compare(true);
    }
  };
  cb.onkeyup = cb.onblur = () => compare(false);
  const mutate = () => state.mutate(+$<HTMLInputElement>('wild').value),
    bare = (on: boolean) => {
      document.body.classList.toggle('bare', on);
      $('show').hidden = !on;
    };
  const wild = $<HTMLInputElement>('wild'),
    fill = () => wild.style.setProperty('--p', `${((+wild.value - 0.05) / 0.95) * 100}%`);
  wild.oninput = fill;
  fill();
  $('undo').onclick = () => state.undo();
  $('redo').onclick = () => state.redo();
  $('mutate').onclick = mutate;
  $('hide').onclick = () => bare(true);
  $('show').onclick = () => bare(false);
  addEventListener('blur', () => compare(false));
  addEventListener('keydown', e => {
    if (dlg.open || (e.target as HTMLElement).closest?.('input:not([type=range]):not([type=checkbox]),select,textarea'))
      return;
    const k = e.key.toLowerCase();
    if (e.ctrlKey || e.metaKey) {
      if (k === 'z') {
        e.preventDefault();
        e.shiftKey ? state.redo() : state.undo();
      } else if (k === 'y') {
        e.preventDefault();
        state.redo();
      }
      return;
    }
    if (e.altKey || e.repeat) return;
    if (k === 'b') compare(true);
    else if (k === 'm') mutate();
    else if (k === 'h') bare(!document.body.classList.contains('bare'));
  });
  addEventListener('keyup', e => {
    if (e.key.toLowerCase() === 'b') compare(false);
  });
  view.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      state.set('zoom', state.look.zoom * Math.exp(-e.deltaY * 0.0012));
    },
    { passive: false },
  );
  view.addEventListener('pointermove', e => {
    if (!e.shiftKey || !e.buttons) return;
    const z = state.look.zoom,
      k = z > 1 ? 2 / (z - 1) : 0,
      r = view.querySelector('canvas')!.getBoundingClientRect();
    state.set('panX', state.look.panX - (e.movementX / r.width) * k);
    state.set('panY', state.look.panY + (e.movementY / r.height) * k);
  });
  layer.append(...Object.entries(LAYERS).map(([value, textContent]) => el('option', { value, textContent })));
  layer.onchange = () => {
    if (stage) stage.renderer.layer = layer.value as Layer;
    layer.blur();
  };
  $('full').onclick = () => stage?.restoreQuality();
  const perf = $<HTMLDetailsElement>('perf');
  setInterval(() => {
    if (!stage) {
      $('stats').textContent = 'Not started';
      return;
    }
    const r = stage.renderer,
      t = r.timer!;
    t.on = perf.open;
    $('stats').textContent =
      `${Math.round(1000 / stage.ms)} frames per second, ${stage.ms.toFixed(1)} ms, detail at ${Math.round(stage.quality * 100)}%, ${r.canvas.width}×${r.canvas.height}`;
    $('full').hidden = stage.quality === 1;
    if (perf.open)
      $('times').replaceChildren(
        ...(!t.available
          ? ['This browser does not share graphics card timings.']
          : Object.keys(t.ms).length
            ? Object.entries(t.ms).map(([k, v]) => el('div', {}, k, el('span', { textContent: `${v.toFixed(2)} ms` })))
            : ['Waiting for the first timings.']),
      );
  }, 500);
}
