import type { Look } from '../../engine/renderer/settings';
// Each preset lists only what it changes from the house look.
export const PRESETS: Record<string, Look> = {
  'Ossuary': {},
  'Ultraviolet': { theme: 'ultraviolet' },
  'Gestation': { theme: 'womb' },
  'Fever dream': { theme: 'ultraviolet', trails: .62, warp: .7, distort: .4, distSpeed: .7, flow: 1.8, flowSpeed: 2, irid: .9, breath: 1, organic: .7, smoke: 1.4, glow: 1.2 },
  'Blood mass': { theme: 'womb', fogCol: '#ff0a18', fogTint: .9, lightCol: '#ff2a2a', lightTint: .55, haze: 1.3, contrast: 1.22, sat: 1.25, flow: 1.3 },
  'Cold cell': { lightCol: '#6fb8ff', lightTint: .8, fogCol: '#0d3a66', fogTint: .8, sat: .7, shafts: 1.1, haze: 1.2, flow: .2 },
  'Cursed cartridge': { spriteRes: 216, playerRes: 216, worldRes: 216, detailRes: 432, inner: 0, pixelSize: 5, pixelAmt: 1, palLock: .85, quant: .5, bits: 4, dither: 1, cel: 1, animFps: 10, grain: 0, aberr: 0, glow: .45, surf: 0, organic: 0 },
  'Wet sculpture': { spriteRes: 1080, playerRes: 1080, worldRes: 1080, detailRes: 1080, pixelAmt: 0, pixelSize: 1, inner: 1, quant: 0, palLock: 0, cel: 0, wet: 1.6, irid: .6, surf: .7, organic: .5, complex: .9, animFps: 60 },
  'Broken transmission': { corrupt: .4, tear: .4, noise: .45, aberr: 1.1, crt: .6, sat: .8 },
  'Rot': { theme: 'womb', rot: .6, organic: 1, surf: .8, warp: .6, trails: .3 },
  'Woodcut': { fx: 'halftone', fxAmt: 1, sat: .15, contrast: 1.35, glow: .35, grain: 0, aberr: 0, pixelSize: 2, flow: .3 },
  'Nerve map': { theme: 'ultraviolet', fx: 'contour', fxAmt: .9, flow: 1.6, breath: .9 },
};
/** What Compare shows: the same scene as a plain 16-bit game would draw it. */
export const PLAIN: Look = { spriteRes: 216, playerRes: 216, worldRes: 216, detailRes: 216, inner: 0, pixelSize: 5, pixelAmt: 1, palLock: 1, quant: 0, dither: 0, cel: 1, breath: 0, flow: 0, warp: 0, irid: 0, wet: .2, surf: 0, organic: 0, smoke: 0, shafts: 0, scatter: 0, shadow: 0, glow: 0, dust: 0, aberr: 0, grain: 0, vignette: 0, distort: 0, corrupt: 0, tear: 0, noise: 0, rot: 0, trails: 0, crt: 0, fx: 'none', haze: .5, animFps: 8 };
