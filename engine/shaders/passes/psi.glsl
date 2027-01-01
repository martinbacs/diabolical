// How a thing looks while nobody has decided it: a cloud of single dots, thick where it is likelier to be and thin in its hollows, so its shape can still be guessed, with waves running through it. Material 0 tells the light to leave it alone.
uniform float uSolid, uCell, uTime, uFades, uHint;
uniform vec4 uCopy, uGaze;
/**
 * The waves of two sources a little apart. Where they cancel there is nothing at all. x: how likely, y: the phase.
 */
vec2 psi(vec3 w, float t) {
  vec2 q = w.xy + w.z * vec2(0.31, 0.17);
  float a = length(q - uModel[3].xy - vec2(-19.0, 46.0)) * 0.36 - t * 2.1,
    b = length(q - uModel[3].xy - vec2(23.0, -30.0)) * 0.36 - t * 2.1 + uCopy.w * 1.7;
  vec2 s = vec2(cos(a) + cos(b), sin(a) + sin(b)) * 0.5;
  return vec2(dot(s, s), atan(s.y, s.x) / 6.2832);
}
/**
 * How far each spot has become real: it starts where you look and spreads along a torn edge. Settled above .1.
 */
float torn() {
  return uSolid * 1.12 - 0.6 * clamp(length(vW.xy - uGaze.xy) / uGaze.w, 0.0, 1.0) - 0.4 * vn3(vW * 0.13);
}
/**
 * Draws what is not settled yet. No way out in the middle: the compiler that Windows browsers use fails on that.
 */
void ghost(float f) {
  vec2 cell = floor(gl_FragCoord.xy / uCell);
  vec3 n = normalize(vN),
    v = normalize(uEye - vW);
  float edge =
      smoothstep(0.045, 0.0, abs(f - 0.075)) *
      smoothstep(0.0, 0.12, uSolid) *
      smoothstep(1.0, 0.9, uSolid) *
      (1.0 - uFades),
    rim = pow(1.0 - abs(dot(n, v)), 1.7);
  vec2 w = psi(vW, uTime);
  float h = h21(cell + uCopy.w * 37.0),
    beat = h21(cell * 1.7 + floor(uTime * (2.5 + 3.0 * h) + h * 9.0)),
    like =
      (0.02 +
        (0.62 * pow(max(0.0, dot(n, normalize(vec3(-0.35, 0.75, 0.55)))), 1.6) + 0.16) * (0.3 + 0.7 * w.x) +
        0.9 * rim * (0.35 + 0.65 * w.x)) *
      vAO *
      (uCopy.w == 0.0
        ? 1.5
        : 0.45);
  // A hint: the passing crests of its wave light slices of it, nothing more.
  if (uHint > 0.0) like *= uHint * pow(0.5 + 0.5 * sin(vW.x * 0.419 - uTime * 5.0), 2.0) * 3.6;
  like = min(like, 0.58); // never so dense that it could pass for ground
  if (edge < 0.5 + 0.4 * h && beat > like) discard;
  // Its colour is the phase of the wave: violet, ash, a sick rose. Never fire, never the hero's cyan.
  vec3 c = mix(vec3(0.2, 0.1, 0.62), vec3(0.6, 0.55, 0.72), smoothstep(0.1, 0.9, w.x));
  c = mix(c, vec3(0.6, 0.2, 0.5), pow(0.5 + 0.5 * cos(6.2832 * w.y), 4.0) * 0.6);
  c = mix(
    c * (0.22 + 0.5 * rim + 0.3 * w.x * w.x),
    vec3(1.0, 0.96, 0.88),
    max(edge * 0.5, step(0.96, h) * step(beat, 0.1) * 0.6)
  );
  float far = (uFar + dot(vW - uEye, uCamera[2])) * uUnit;
  vec3 e = n * uCamera;
  o0 = vec4(e.xy * 0.9, far < 0.0 ? -170.0 * log(1.0 - far / 170.0) : min(far, 95.0), 1);
  o1 = vec4(sqrt(clamp(c, 0.0, 1.0)), 0.0);
  o2 = vec4(0.0, 1.0, 0.0, edge);
}
