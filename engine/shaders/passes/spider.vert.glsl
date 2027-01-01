// A carved piece of the spider in act 3. Its light is worked out in spider.frag.glsl.
layout(location = 0) in vec3 aP;
layout(location = 1) in vec2 aN;
layout(location = 2) in vec2 aM;
uniform mat4 uModel, uPV;
uniform vec3 uLo, uSize, uEye, uBack;
uniform float uSeed;
out vec3 vO, vN, vW;
out float vA, vD;
flat out int vM;
void main() {
  vec3 p = uLo + aP * uSize,
    n = vec3(aN, 1.0 - abs(aN.x) - abs(aN.y));
  if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x < 0.0 ? -1.0 : 1.0, n.y < 0.0 ? -1.0 : 1.0);
  vec4 w = uModel * vec4(p, 1);
  vO = p + uSeed * 31.0;
  vN = mat3(uModel) * normalize(n);
  vW = w.xyz;
  vM = int(aM.x * 255.0 + 0.5);
  vA = aM.y;
  vD = dot(uEye - w.xyz, uBack);
  gl_Position = uPV * w;
}
