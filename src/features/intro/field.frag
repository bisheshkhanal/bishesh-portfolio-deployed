#version 300 es
precision highp float;
in vec3 light;
out vec4 color;

void main() {
  vec2 uv = 2. * gl_PointCoord - 1.;
  float d = max(0., 1. - dot(uv, uv));
  color = vec4(light * d * d, 1.0);
}
