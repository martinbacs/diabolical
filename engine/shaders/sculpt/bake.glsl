// Renders one sculpture into surface buffers: normal+depth, albedo+gloss, glow+occlusion.
in vec2 uv;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
uniform vec4 uBox;
uniform vec2 uRange;
uniform float uPersp, uZScale;
vec3 nrm(vec3 p, float e) {
  vec2 k = vec2(1, -1);
  return normalize(
    k.xyy * map(p + k.xyy * e).x +
      k.yyx * map(p + k.yyx * e).x +
      k.yxy * map(p + k.yxy * e).x +
      k.xxx * map(p + k.xxx * e).x
  );
}
void main() {
  vec2 q = uBox.xy + (uv * 2.0 - 1.0) * uBox.zw;
  vec3 ro, rd;
  if (uPersp > 0.0) {
    ro = vec3(uBox.xy, -uPersp);
    rd = normalize(vec3(q, 0.0) - ro);
  } else {
    ro = vec3(q, uRange.x);
    rd = vec3(0, 0, 1);
  }
  float t = uPersp > 0.0 ? uRange.x : 0.0,
    far = uPersp > 0.0 ? uRange.y : uRange.y - uRange.x;
  vec2 h = vec2(1);
  bool hit = false;
  float px = uBox.w / 500.0;
  for (int i = 0; i < 170; i++) {
    h = map(ro + rd * t);
    float eps = uPersp > 0.0 ? px * t / uPersp * 0.7 : px * 0.6;
    if (h.x < eps) {
      hit = true;
      break;
    }
    t += h.x * 0.82;
    if (t > far) break;
  }
  if (!hit) {
    o0 = vec4(0);
    o1 = vec4(0);
    o2 = vec4(0);
    return;
  }
  vec3 p = ro + rd * t;
  float e = max(px * 0.9, uPersp > 0.0 ? px * t / uPersp : 0.0);
  vec3 n = nrm(p, e);
  float ao = 0.0,
    s = 1.0;
  for (int i = 1; i <= 6; i++) {
    float d = 0.035 * float(i * i) * 0.6;
    ao += s * max(0.0, d - map(p + n * d).x) / d;
    s *= 0.78;
  }
  ao = clamp(1.0 - ao / 3.2, 0.0, 1.0);
  float cav = clamp((map(p + n * 0.03).x + map(p - n * 0.03).x) / 0.03, -1.0, 1.0);
  vec3 alb;
  float gl, em;
  skin(p, n, h.y, ao, cav, alb, gl, em);
  o0 = vec4(n.x, n.y, (uPersp > 0.0 ? -(t * rd.z - uPersp) : -p.z) * uZScale, 1);
  o1 = vec4(sqrt(clamp(alb, 0.0, 1.0)), gl);
  o2 = vec4(em, ao * ao, h.y / 8.0, fbm3(p * vec3(0.9, 0.55, 0.9) + 3.0));
}
