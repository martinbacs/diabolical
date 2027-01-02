// Turns the picture into brush strokes: every spot takes the calmest patch beside it, and the patches lie along the shapes.
in vec2 uv;
out vec4 o;
uniform sampler2D uA;
uniform vec2 uRes;
uniform float uR;
uniform int uWhat;
vec3 at(vec2 q) {
  return texture(uA, uv + q / uRes).rgb;
}
float lum(vec3 c) {
  return dot(c, vec3(0.3, 0.55, 0.15));
}
void main() {
  if (uWhat == 1) {
    // the finish: colour, canvas
    vec3 c = at(vec2(0)),
      s = vec3(0);
    for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++) s += at(vec2(i, j));
    s /= 25.0;
    c += (c - s) * 0.55;
    c = max(c, 0.0);
    float l = lum(c);
    c = mix(vec3(l), c, 1.18);
    c = pow(max(c, 0.0), vec3(1.0 / 2.0));
    c = smoothstep(vec3(-0.03), vec3(1.05), c);
    o = vec4(c, 1);
    return;
  }
  // which way things run here
  vec3 T = vec3(0);
  for (int i = -3; i <= 3; i++)
    for (int j = -3; j <= 3; j++) {
      vec2 k = vec2(i, j);
      float gx = lum(sqrt(max(at(k + vec2(1, 0)), 0.0))) - lum(sqrt(max(at(k - vec2(1, 0)), 0.0))),
        gy = lum(sqrt(max(at(k + vec2(0, 1)), 0.0))) - lum(sqrt(max(at(k - vec2(0, 1)), 0.0)));
      T += vec3(gx * gx, gy * gy, gx * gy) * exp(-dot(k, k) / 9.0);
    }
  float e = T.x - T.y,
    q = sqrt(e * e + 4.0 * T.z * T.z),
    an = T.x + T.y > 1e-7 ? q / (T.x + T.y) : 0.0,
    th = 0.5 * atan(2.0 * T.z, e) + 1.5707963;
  vec2 u = vec2(cos(th), sin(th)),
    v = vec2(-u.y, u.x);
  float la = uR * (1.0 + 0.9 * an),
    lb = uR / (1.0 + 0.9 * an);
  vec3 sum = vec3(0);
  float all = 0.0;
  for (int k = 0; k < 8; k++) {
    float a0 = float(k) * 0.785398;
    vec3 m = vec3(0),
      s2 = vec3(0);
    float w = 0.0;
    for (int i = 0; i < 5; i++)
      for (int j = -1; j <= 1; j++) {
        float r = (float(i) + 0.3) / 5.0,
          a = a0 + float(j) * 0.28;
        vec3 c = sqrt(max(at(u * cos(a) * r * la + v * sin(a) * r * lb), 0.0));
        float g = exp(-r * r * 1.6);
        m += c * g;
        s2 += c * c * g;
        w += g;
      }
    m /= w;
    s2 = abs(s2 / w - m * m);
    float x = 1.0 / (1.0 + pow(900.0 * (s2.r + s2.g + s2.b), 4.0));
    x = max(x, 1e-9);
    sum += m * x;
    all += x;
  }
  vec3 c = sum / all;
  o = vec4(c * c, 1);
}
