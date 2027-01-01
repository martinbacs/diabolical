// Every look setting in one place. The laboratory builds its controls from this list; the game reads the same keys.
export interface Slider {
  key: string;
  tab: string;
  group: string;
  label: string;
  min: number;
  max: number;
  step: number;
  def: number;
  unit?: string;
  hint?: string;
}
export interface Choice {
  key: string;
  tab: string;
  group: string;
  label: string;
  options: Record<string, string>;
  def: string;
  hint?: string;
}
export interface Colour {
  key: string;
  tab: string;
  group: string;
  label: string;
  colour: true;
  def: string;
  hint?: string;
}
export type Setting = Slider | Choice | Colour;
export type Look = Record<string, any>;
const s = (
  key: string,
  tab: string,
  group: string,
  label: string,
  min: number,
  max: number,
  step: number,
  def: number,
  unit = '',
  hint = '',
): Slider => ({ key, tab, group, label, min, max, step, def, unit, hint });
const p = (key: string, tab: string, group: string, label: string, def: number, hint = '') =>
  s(key, tab, group, label, 0, 1, 0.01, def, '', hint);
const o = (
  key: string,
  tab: string,
  group: string,
  label: string,
  options: Record<string, string>,
  def: string,
): Choice => ({ key, tab, group, label, options, def });
const col = (key: string, tab: string, group: string, label: string, def: string): Colour => ({
  key,
  tab,
  group,
  label,
  colour: true,
  def,
});
export const TABS: Record<string, string> = {
  scene: 'Scene',
  pixels: 'Pixel',
  texture: 'Texture',
  light: 'Light',
  air: 'Atmosphere',
  distort: 'Distortion',
  corrupt: 'Corruption',
  finish: 'Finish',
};
export const SETTINGS: Setting[] = [
  o(
    'theme',
    'scene',
    'Place',
    'Place',
    { ossuary: 'The Ossuary Nave', ultraviolet: 'The Drowned Spires', womb: 'The Red Gestation' },
    'ossuary',
  ),
  p('breath', 'scene', 'Life', 'Breathing walls', 0.55),
  s('flow', 'scene', 'Life', 'Crawling veins', 0, 2, 0.01, 0.8),
  s('flowSpeed', 'scene', 'Life', 'Vein speed', 0, 4, 0.01, 1),
  s('animFps', 'scene', 'Life', 'Animation frames per second', 4, 60, 1, 15),
  s('speed', 'scene', 'Life', 'Time speed', 0, 2, 0.01, 1, '×'),
  p('frame', 'scene', 'Place', 'Foreground growth', 1),
  o(
    'attack',
    'scene',
    'Place',
    'Attack preview',
    {
      none: 'Off',
      coals: 'Coals out of the picture',
      spit: 'Aimed bolts',
      ring: 'Ring with a gap',
      stream: 'Stream of fire',
    },
    'none',
  ),
  p('calm', 'scene', 'Place', 'Quiet fighting space', 0.7, 'Dims the creature behind the space where you run and jump'),
  s('zoom', 'scene', 'Camera', 'Zoom', 1, 5, 0.01, 1, '×'),
  s('panX', 'scene', 'Camera', 'Move sideways', -1, 1, 0.01, 0, '', 'Works once you have zoomed in'),
  s('panY', 'scene', 'Camera', 'Move up or down', -1, 1, 0.01, 0, '', 'Works once you have zoomed in'),
  p('follow', 'scene', 'Camera', 'Follow the player', 0, 'Works once you have zoomed in'),
  s('spriteRes', 'pixels', 'Resolutions', 'Creature resolution', 90, 1080, 6, 360, ' lines'),
  s('playerRes', 'pixels', 'Resolutions', 'Player resolution', 90, 1080, 6, 360, ' lines'),
  s('worldRes', 'pixels', 'Resolutions', 'World resolution', 90, 1080, 6, 360, ' lines'),
  s('detailRes', 'pixels', 'Resolutions', 'Surface detail resolution', 180, 1080, 6, 720, ' lines'),
  p('inner', 'pixels', 'Resolutions', 'Detail inside pixels', 0.55),
  s('pixelSize', 'pixels', 'Screen grid', 'Pixel size', 1, 16, 1, 3, ' px'),
  p('pixelAmt', 'pixels', 'Screen grid', 'Pixelation strength', 0.7),
  p(
    'quant',
    'pixels',
    'Colour limits',
    'Colour quantisation',
    0.3,
    'How strictly colours snap to the colour depth below',
  ),
  s('bits', 'pixels', 'Colour limits', 'Colour depth', 1, 8, 1, 5, ' bits'),
  p('palLock', 'pixels', 'Colour limits', 'Palette lock', 0.22),
  p('dither', 'pixels', 'Colour limits', 'Dithering', 0.7),
  p('cel', 'pixels', 'Colour limits', 'Shading bands', 0.5),
  s(
    'texRes',
    'texture',
    'Surface',
    'Texture resolution',
    48,
    1080,
    12,
    1080,
    ' lines',
    'At 1080 the texture is not reduced',
  ),
  s('surf', 'texture', 'Surface', 'Surface detail', 0, 1.5, 0.01, 0.22),
  p('organic', 'texture', 'Surface', 'Organic texture', 0.2),
  p(
    'complex',
    'texture',
    'Surface',
    'Material complexity',
    0.5,
    'Layers of generated detail. Shows through surface detail and organic texture.',
  ),
  s('light', 'light', 'Light', 'Light intensity', 0, 3, 0.01, 1),
  s('ambient', 'light', 'Light', 'Ambient light', 0, 1.5, 0.01, 0.35),
  s('lightRes', 'light', 'Light', 'Lighting resolution', 24, 720, 4, 240, ' lines'),
  col('lightCol', 'light', 'Colour', 'Light colour', '#ff2a3c'),
  p('lightTint', 'light', 'Colour', 'Light colour amount', 0, 'At 0 each place keeps its own light'),
  s('shadow', 'light', 'Light', 'Shadow depth', 0, 1.5, 0.01, 1),
  s('relief', 'texture', 'Material', 'Relief', 0.2, 1.8, 0.01, 1.15),
  s('wet', 'texture', 'Material', 'Wetness', 0, 1.6, 0.01, 1),
  p('irid', 'texture', 'Material', 'Oil sheen', 0.3),
  s('rim', 'light', 'Light', 'Player outline light', 0, 2, 0.01, 0.8),
  s('heroLight', 'light', 'Light', 'Player key light', 0, 2, 0.01, 1),
  s('lamp', 'light', 'Light', 'Pointer lamp', 0, 3, 0.01, 1),
  s('haze', 'air', 'Air', 'Haze', 0, 3, 0.01, 0.75),
  col('fogCol', 'air', 'Colour', 'Fog colour', '#4b1cff'),
  p('fogTint', 'air', 'Colour', 'Fog colour amount', 0, 'At 0 each place keeps its own fog'),
  s('smoke', 'air', 'Air', 'Smoke', 0, 1.6, 0.01, 1.05),
  s('shafts', 'air', 'Air', 'Light shafts', 0, 2, 0.01, 0.5),
  s('scatter', 'air', 'Air', 'Light scattering', 0, 2, 0.01, 0.8),
  s('glow', 'air', 'Glow', 'Glow', 0, 2.5, 0.01, 0.6),
  s('glowSize', 'air', 'Glow', 'Glow spread', 0.3, 3, 0.01, 1.2),
  s('dust', 'air', 'Particles', 'Embers and ash', 0, 1600, 10, 320),
  s('dustSize', 'air', 'Particles', 'Particle size', 0.3, 4, 0.05, 1, '×'),
  s('dustRes', 'air', 'Particles', 'Particle resolution', 90, 1080, 6, 360, ' lines'),
  p(
    'shreds',
    'air',
    'Particles',
    'Pieces instead of sparks',
    1,
    'In act 1: what is hit loses pixels of its own picture',
  ),
  p(
    'living',
    'air',
    'Air',
    'Living light',
    1,
    "What burns lights the place and throws shadows. In the Saint's hall the smoke flows as well",
  ),
  p(
    'settle',
    'finish',
    'Rest for the eyes',
    'Settle fine clutter',
    0,
    'Grit becomes clean patches, most of all far away',
  ),
  p('settleNear', 'finish', 'Rest for the eyes', 'Settle it near him too', 0.3),
  p('back', 'finish', 'Rest for the eyes', 'The distance steps back', 0),
  p('hold', 'finish', 'Rest for the eyes', 'Keep strong colour for danger', 0),
  p('sparks', 'finish', 'Rest for the eyes', 'Sparks where shots land', 1),
  p('neat', 'finish', 'Style', 'Clean characters', 1),
  p('aim', 'finish', 'Style', 'Outline only what can be shot', 1),
  s(
    'ink',
    'finish',
    'Style',
    'Kind of outline',
    0,
    3,
    1,
    1,
    '',
    '0 plain, 1 ink, 2 ink with a pale edge, 3 restless ink',
  ),
  p('distort', 'distort', 'Space', 'Distortion strength', 0.05),
  s('distSpeed', 'distort', 'Space', 'Distortion speed', 0, 5, 0.01, 1, '×'),
  p('distNoise', 'distort', 'Space', 'Noise amount', 0.5, 'Low is even waves, high is turbulent'),
  s('warp', 'distort', 'Flesh', 'Organic warping', 0, 1.5, 0.01, 0.16),
  p('displace', 'distort', 'Flesh', 'Pixel displacement', 0),
  p('trails', 'distort', 'Memory', 'Afterimage', 0),
  o(
    'fx',
    'distort',
    'Shader effect',
    'Effect',
    { none: 'None', halftone: 'Halftone', contour: 'Contours', mirror: 'Mirror' },
    'none',
  ),
  p('fxAmt', 'distort', 'Shader effect', 'Effect amount', 0.8),
  p('corrupt', 'corrupt', 'Signal', 'Glitch', 0),
  p('tear', 'corrupt', 'Signal', 'Screen tearing', 0),
  p('noise', 'corrupt', 'Signal', 'Noise', 0),
  p('rot', 'corrupt', 'Flesh', 'Organic rot', 0),
  s('aberr', 'corrupt', 'Signal', 'Chromatic aberration', 0, 2, 0.01, 0.14),
  p('guard', 'corrupt', 'Combat', 'Keep the player clean', 1, 'Holds glitches off the player so fights stay readable'),
  p('grain', 'finish', 'Lens', 'Film grain', 0.12),
  p('vignette', 'finish', 'Lens', 'Vignette', 0.8),
  s('expo', 'finish', 'Grade', 'Exposure', 0.3, 2.5, 0.01, 1),
  s('contrast', 'finish', 'Grade', 'Contrast', 0.6, 1.6, 0.01, 1.08),
  s('sat', 'finish', 'Grade', 'Saturation', 0, 1.8, 0.01, 1.1),
  p('crt', 'finish', 'Screen', 'CRT', 0),
  s('dispRes', 'finish', 'Screen', 'Display resolution', 0.25, 1.5, 0.05, 1, '×'),
];
export const DEFAULTS: Look = Object.fromEntries(SETTINGS.map(x => [x.key, x.def]));
