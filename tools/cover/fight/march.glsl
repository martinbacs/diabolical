// Looks at one figure through a real lens, so that what reaches out of the picture grows. uTurn: its own space seen by the viewer, x right, y up, z away.
in vec2 uv;
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
uniform mat3 uTurn;
uniform vec3 uMid;
// where its middle lies in the picture (heights from the middle), units in a picture's height, distance of the lens, layer
uniform vec4 uPut;
uniform vec2 uOff;
uniform float uAspect, uEps, uScale;
vec2 smap(vec3 p) {
  vec2 r = map(p * uScale);
  return vec2(r.x / uScale, r.y);
}
vec3 nrm(vec3 p, float e) {
  vec2 k = vec2(1, -1);
  return normalize(
    k.xyy * smap(p + k.xyy * e).x +
      k.yyx * smap(p + k.yyx * e).x +
      k.yxy * smap(p + k.yxy * e).x +
      k.xxx * smap(p + k.xxx * e).x
  );
}
void main() {
  vec2 s = (uv - 0.5) * vec2(uAspect, 1.0) - uPut.xy;
  float D = uPut.w,
    HH = uPut.z;
  vec3 rv = normalize(vec3(s * HH / D, 1.0)),
    ro = transpose(uTurn) * vec3(0, 0, -D) + uMid,
    rd = transpose(uTurn) * rv;
  // only the ball that holds it
  vec3 c = ro - uMid;
  float R = uOff.x,
    b = dot(c, rd),
    q = b * b - dot(c, c) + R * R;
  if (q < 0.0) discard;
  float t = max(0.05, -b - sqrt(q)),
    far = -b + sqrt(q);
  bool hit = false;
  vec2 h = vec2(1);
  for (int i = 0; i < 170; i++) {
    h = smap(ro + rd * t);
    if (h.x < uEps * t) {
      hit = true;
      break;
    }
    t += h.x * 0.82;
    if (t > far) break;
  }
  if (!hit) discard;
  vec3 p = ro + rd * t,
    n = nrm(p, uEps * t * 1.5);
  float ao = 0.0,
    w = 1.0,
    u = 0.05;
  for (int i = 1; i <= 5; i++) {
    float d = u * float(i * i);
    ao += w * max(0.0, d - smap(p + n * d).x) / d;
    w *= 0.75;
  }
  ao = clamp(1.0 - ao / 3.0, 0.0, 1.0);
  float ce = 0.09,
    cav = clamp((smap(p + n * ce).x + smap(p - n * ce).x) / ce, -1.0, 1.0);
  smap(p);
  float g, e;
  vec3 a = colour(p * uScale, n, h.y, cav, g, e);
  a *= 1.0 - 0.45 * max(cav, 0.0);
  o0 = vec4(uTurn * n, uOff.y + (rv.z * t - D) / HH);
  o1 = vec4(sqrt(clamp(a, 0.0, 1.0)), g);
  o2 = vec4(e, ao, h.y / 8.0, 1.0);
}
