// A carved mesh in a real 3D place. uBend.x: 0 stiff, 1 the bent arm (start, length, angle), 2 the ring (radius), 3 the winding throat (how far down), 5 a skin with muscle under it (where along y it swells, twice, and how high).
layout(location = 0) in vec3 aP;
layout(location = 1) in vec2 aN;
layout(location = 2) in vec2 aM;
uniform mat4 uModel, uPV;
uniform vec3 uLo, uSize, uEye;
uniform vec4 uBend, uVein, uVeinB;
uniform float uSway;
out vec3 vO, vW, vN, vON;
out float vAO, vTooth;
// A muscle tenses under the skin here: how far along it from the crest of each of the two, and how much of the skin takes part.
out vec3 vTense;
flat out int vM;
#ifdef GHOST
// Not settled: the shape breathes in slow standing waves, stands in several places at once, and on its way to being real it is first hewn in rough blocks.
uniform float uSolid, uTime, uHint;
uniform vec4 uCopy;
vec3 loose(vec3 w, vec3 m) {
  float o = 1.0 - uSolid,
    s = uHint > 0.0 ? 0.0 : sin(3.14159 * clamp(uSolid * 1.15, 0.0, 1.0)),
    a =
      sin(w.y * 0.11 + uTime * 1.3 + uCopy.w * 2.1) * sin(w.x * 0.09 - uTime * 0.9 + uCopy.w) +
      0.5 * sin(w.x * 0.23 + w.y * 0.19 + uTime * 2.1);
  w += m * a * (uCopy.w == 0.0 ? 1.1 : 2.4) * o * o;
  w = mix(w, (floor(w / 5.0) + 0.5) * 5.0, s * 0.8);
  return w + uCopy.xyz * o * o;
}
#endif
vec2 wind(float z) {
  return vec2(
    sin(z * 0.00115) * 150.0 + sin(z * 0.0031 + 1.0) * 30.0,
    cos(z * 0.00093 + 0.6) * 140.0 + sin(z * 0.0027) * 34.0
  );
}
void main() {
  vec3 p = uLo + aP * uSize,
    n = vec3(aN, 1.0 - abs(aN.x) - abs(aN.y));
  if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x < 0.0 ? -1.0 : 1.0, n.y < 0.0 ? -1.0 : 1.0);
  n = normalize(n);
  vO = p;
  vON = n;
  vM = int(aM.x * 255.0 + 0.5);
  vTooth = vM == 4 ? 1.0 : 0.0;
  vAO = aM.y;
  if (uBend.x == 1.0 && p.x > uBend.y) {
    float l = min(p.x - uBend.y, uBend.z),
      a = uBend.w * l / uBend.z,
      o = max(0.0, p.x - uBend.y - uBend.z);
    vec2 c = abs(a) < 1e-3 ? vec2(l, l * a * 0.5) : l * vec2(sin(a), 1.0 - cos(a)) / a;
    float cs = cos(a),
      sn = sin(a);
    p.xy = vec2(uBend.y, 0) + c + vec2(cs, sn) * o + vec2(-sn, cs) * p.y;
    n.xy = mat2(cs, sn, -sn, cs) * n.xy;
  }
  // The hand spreads its fingers and they grow thin towards the claw: y how far apart, z how thin.
  if (uBend.x == 4.0) {
    float f = (floor(clamp(p.x / 132.0 + 2.0, 0.0, 3.0)) - 1.5) * 132.0,
      k = mix(uBend.z, uBend.y, smoothstep(20.0, -150.0, p.z));
    p.x = f * uBend.y + (p.x - f) * k;
    n.x /= k;
    n = normalize(n);
  }
  vTense = vec3(0);
  // A muscle tenses under the skin and rolls along it, a narrow ridge. Only the side he climbs rises, its edges stay.
  if (uBend.x == 5.0) {
    vec2 d = (p.y - uBend.yz) / vec2(11.0),
      e = exp(-d * d);
    /* not one even roll but bundles that lie beside each other */
    float k =
      uBend.w *
      smoothstep(-120.0, -10.0, p.z) *
      (0.86 + 0.16 * sin(p.x * 0.085 + 1.0) + 0.1 * sin(p.x * 0.19 + uBend.y * 0.03));
    p.z += k * (e.x + e.y);
    vTense = vec3(vO.y - uBend.yz, smoothstep(-60.0, -10.0, vO.z) * smoothstep(0.0, 1.0, uBend.w));
    n = normalize(vec3(n.x, n.y + n.z * k * dot(e, 2.0 * d) / 11.0, n.z));
  }
  // A vessel that lives: what it is pumping swells it on the way, and it sags and winds between its two fixed ends.
  if (uVein.z > 0.0) {
    float a = (p.x - uVein.x) / uVein.z,
      b = (p.x - uVein.y) / uVein.z,
      s = sin(3.14159 * clamp(p.x / 1000.0, 0.0, 1.0));
    p.yz *= 1.0 + uVein.w * (exp(-a * a) + exp(-b * b));
    p.y += s * uVeinB.x;
    p.yz += s * uVeinB.y * vec2(sin(p.x * 0.0105 + uSway + uVeinB.z), cos(p.x * 0.0083 + uSway * 0.8 + uVeinB.z * 2.0));
  }
  vec4 w = uModel * vec4(p, 1);
  vec3 m = normalize(mat3(uModel) * n);
  if (uBend.x == 2.0) {
    float a = w.x / uBend.y,
      R = uBend.y + w.z,
      s = sin(a),
      c = cos(a);
    w.xyz = vec3(s * R, w.y, c * R) + vec3(uBend.z, 0.0, uBend.w);
    m = vec3(c * m.x + s * m.z, m.y, c * m.z - s * m.x);
  }
  if (uBend.x == 3.0) {
    float t = uBend.y;
    vec2 a = wind(t),
      b = wind(t + 1.0) - a;
    float d = -w.z;
    w.xy += wind(t + d) - a - b * d;
  }
  #ifdef GHOST
  w.xyz = loose(w.xyz, m);
  #endif
  vW = w.xyz;
  vN = m;
  gl_Position = uPV * w;
}
