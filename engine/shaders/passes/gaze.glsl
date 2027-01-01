// The black sun is a shut eye. It opens as one wide almond with a tall slit in it, like the giant's own three, and burns when it has seen him.
// e: where we look, 1 at the sun's rim. look: x how far open (over 1 only the pupil keeps growing), y how much it burns. hot: the colour of the fire's edge. Needs noise.glsl.
vec3 gaze(vec2 e, vec2 look, vec3 hot, float t) {
  float rr = length(e),
    gap = look.x * 0.86 * sqrt(max(0.0, 1.0 - e.x * e.x)),
    lid = abs(e.y) - gap,
    w = fwidth(rr) + 0.004,
    an = atan(e.y, e.x),
    fib = vn(vec2(an * 13.0, rr * 4.0 - t * 0.5)) * 0.6 + vn(vec2(an * 37.0, rr * 9.0 + t * 0.3)) * 0.5;
  float slit = abs(e.x) / (0.05 + 0.13 * look.x * sqrt(max(0.0, 1.0 - e.y * e.y * 1.8))),
    iris = smoothstep(1.0, 1.35, slit) * smoothstep(0.98, 0.7, rr);
  vec3 k = mix(vec3(1.0, 0.13, 0.02), hot, fib * fib) * (0.25 + 1.7 * fib) * iris * (1.0 + 2.4 * look.y);
  k += vec3(1.0, 0.8, 0.5) * smoothstep(1.7, 1.15, slit) * smoothstep(1.0, 1.12, slit) * (1.2 + 3.0 * look.y);
  k *= smoothstep(w, -w * 2.0, lid);
  k += vec3(1.0, 0.3, 0.08) * exp(-abs(lid) * 60.0) * (0.6 + look.y);
  float ribs = pow(0.5 + 0.5 * sin((abs(e.y) - gap) * 46.0 + 3.0 * vn(e * 6.0)), 6.0);
  return k + step(0.0, lid) * vec3(0.11, 0.025, 0.03) * ribs * exp(-lid * 3.0) * min(1.0, look.x);
}
