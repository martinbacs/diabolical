// Outside the shaft: one dull light high up in the dark, and slow cloud. It stands still on the screen while the shaft tips over
// in front of it, so the eye always has something to hold on to. All light in the shaft comes from there too, so its walls
// change as they turn, and nothing else does.
vec3 abyss(vec2 p) {
  vec2 q = (p - uView.xy) / uView.w;
  float f = fbm(q * 1.3 + vec2(uT * 0.012, 0.0)),
    g = fbm(vec2(q.x * 2.6 + f * 1.5, q.y * 1.2 - uT * 0.01)),
    up = smoothstep(-1.1, 1.2, q.y);
  vec3 c = mix(uHazeOut * 0.5, uHazeIn * 0.42, up * up * (0.35 + 0.9 * f));
  c += uHazeIn * 0.55 * exp(-3.2 * length((q - vec2(0.25, 0.62)) * vec2(0.8, 1.25))) * (0.5 + g);
  return c * (0.5 + 0.75 * smoothstep(0.3, 0.75, g));
}
vec3 gloom(vec2 p) {
  vec2 q = (p - uView.xy) / uView.w;
  return mix(uHazeOut * 0.35, uHazeIn * 0.13, smoothstep(-1.0, 1.2, q.y));
}
vec3 burn(vec4 g0, vec3 al, vec4 g2, float gloss, float open, vec2 p) {
  vec3 n = vec3(g0.xy, sqrt(max(0.0, 1.0 - dot(g0.xy, g0.xy)))),
    l = normalize(vec3(0.28, 0.86, 0.42));
  float near = exp(min(0.0, g0.z) * 0.012),
    d = max(0.0, dot(n, l)),
    s = pow(max(0.0, dot(n, normalize(l + vec3(0, 0, 1)))), mix(10.0, 46.0, gloss)),
    e = pow(1.0 - n.z, 2.0) * smoothstep(-0.2, 0.9, n.y);
  return uHazeIn * (al * d * 1.5 + s * gloss * 0.16 + e * 0.2) * g2.y * (0.35 + 0.65 * near) * (1.0 - step(0.25, g2.x));
}
