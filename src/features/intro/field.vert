#version 300 es
precision highp float;

uniform vec3 size; // framebuffer width, height, pixel ratio
uniform vec4 motion; // time, scroll position, pointer x, y
uniform bool stacked;
uniform float fold; // -1 for the intro, 0 to 1 for the home rail
uniform vec4 landing; // handoff fraction, destination width and height in CSS px, mobile
out vec3 light;

const float TAU = 6.28318530718;
const vec3 silver = vec3(.82, .91, 1.);
const vec3 ice = vec3(.14, .76, 1.);

struct Sample {
  vec3 pos;
  vec3 rgb;
  float diameter;
};

mat2 turn(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, s, -s, c);
}

vec3 seed(uint i) {
  uvec3 v = i * uvec3(1597334677u, 3812015801u, 2798796415u);
  v = (v ^ (v >> 16u)) * 2246822519u;
  return vec3(v ^ (v >> 13u)) / 4294967296.;
}

// Thirty sections. In each section, 18 threads run down each backbone.
// The last twelve rows form a split bridge and a scattering of loose grains.
Sample biology(float section, vec2 cell, vec3 rnd, bool entering) {
  vec4 pose = entering ? vec4(0.) : motion;
  float t = pose.x;
  float side = mod(cell.y, 2.) * 2. - 1.;
  bool bridge = cell.y >= 36.;
  float along = bridge ? .5 : (cell.x + .5) / 48.;
  float u = section + along - 15.;
  float compact = max(fold, 0.);
  // Positive Y rotation in the original sidebar subtracts phase in the XZ plane.
  float phase = fold >= 0. ? -.15 * t - TAU * pose.y : .18 * t + 1.8 * pose.y;
  float a = TAU * u / mix(10.5, 5.5, compact) + phase + .2 + pose.z * .38 * (1. - compact);
  float h = u * .143;
  float thread = floor(cell.y * .5) / 17.;
  float weave = thread * TAU + .84 * u + .4 * sin(u * .47 - t * .45);
  float r = .46;
  float y = h;
  float shine = .45 + .55 * rnd.z;
  float diameter = 1.8 + rnd.x * 1.1;
  vec3 tint = silver;
  float scan = exp(-1.3 * pow(abs(u - 12. + mod(t * 2.5 + 9., 24.)), 2.));

  if (bridge) {
    float q = (cell.x + .3) / 48.;
    r *= .045 + .955 * q;
    y += (floor((cell.y - 36.) * .5) - 2.) * .005 + .006 * sin(q * 3.14);
    shine *= .68 + .75 * step(.92, q);
    diameter += .6 * step(.92, q);
    tint = mix(ice, silver, .4 + .5 * q);
  } else {
    // A flattened cable rolls about its tangent as it winds around the axis.
    float breadth = .02 + .037 * thread;
    r += breadth * cos(weave) + (rnd.y - .5) * .008;
    y += breadth * sin(weave);
    shine *= .34 + .58 * (.5 + .5 * cos(weave * 3.));
    if (thread > .86) {
      r += (rnd.y - .5) * .155;
      y += (rnd.z - .5) * .12;
      diameter *= 1.55;
      shine *= .54;
    }
  }
  vec3 p = vec3(side * r * cos(a), y, side * r * sin(a));
  p.yz = turn((.14 + .09 * pose.w) * (1. - compact)) * p.yz;
  bool horizontal = entering ? landing.w > .5 : stacked;
  p.xy = turn((horizontal ? -1.09 : -.32) * (1. - compact)) * p.xy;
  float focus = smoothstep(-.5, .36, p.z);
  float blur = (1. - focus) * 2.6;
  shine *= (.11 + .89 * focus) * diameter / (diameter + blur);
  tint = mix(tint, ice, .62 * scan);
  shine *= 1. + 1.15 * scan;
  if (cell.y >= 46.) {
    p += (rnd - .5) * vec3(1.8, 1.2, 1.);
    p.xy += .055 * vec2(sin(t * .3 + u), cos(t * .5 + 7. * rnd.z));
    diameter = 1.5 + 8. * pow(rnd.z, 8.);
    blur = 0.;
    shine = (.05 + .25 * rnd.y) / diameter;
  }
  if (fold >= 0. || entering) {
    p.x *= mix(1., .24, compact);
    p.z *= 1. - compact;
    shine *= 1. - .73 * compact;
    tint = mix(tint, ice, .23 + .2 * sin(u * .62 + t * .36));
  }
  return Sample(p, tint * shine, diameter + blur);
}

Sample computation(vec2 block, vec2 cell, vec3 rnd) {
  float t = motion.x;
  float address = block.x + 6. * block.y;
  float phase = fract((address - 4. * t - 7.) / 30.);
  float attention = smoothstep(.82, 1., phase) + 1. - smoothstep(0., .036, phase);
  vec3 voxel = vec3(mod(cell, 12.), floor(cell.x / 12.) + floor(cell.y / 12.) * 4.);
  vec3 local = voxel / vec3(11., 11., 15.) - .5;
  float edge = step(.49, abs(local.x)) + step(.49, abs(local.y)) + step(.49, abs(local.z));
  vec3 p = vec3((block - vec2(2.5, 2.)) * vec2(.329, -.334), 0.);
  p += local * vec3(.172, .174, .14) * (1. + .25 * attention);
  p.z += attention * .14;
  p.xz = turn(.49 + motion.z * .25 + .07 * sin(.3 * t)) * p.xz;
  p.yz = turn(.39 + motion.w * .16) * p.yz;
  p.xy = turn(-.09) * p.xy;
  vec3 color = mix(vec3(1., .46, .19), vec3(.38, 1., .65), attention);
  color *= (.135 + .15 * edge + .24 * step(2., edge)) * (1. + .44 * p.z) * (1. + attention);
  return Sample(p, color, 2.05 + rnd.z * .55);
}

// Unfold each token into a sheet. The displaced surface carries the same
// interference phase in both its geometry and its spectrum.
Sample maya(vec2 block, vec2 cell) {
  float t = motion.x;
  vec2 uv = (block + cell / 48.) / vec2(6., 5.) - .5;
  vec3 p = vec3(uv * vec2(1.96, -1.6), 0.);
  float w1 = sin(p.x * 8. + p.y * 4. + t * 1.5);
  float w2 = sin(p.y * 12. + t * .9);
  float w3 = sin(p.x * 11. - t * 2.1);
  float phase = (w1 + w2 + w3) / 6. + .5;
  p += vec3(w1, w2, w3) * vec3(.09, .083, .28);
  p.z += .26 * w1 + .18 * w2;
  p.yz = turn(.68 + .19 * motion.w) * p.yz;
  p.xz = turn(.29 + .28 * motion.z) * p.xz;
  p.xy = turn(.31) * p.xy;
  vec3 spectrum = .54 + .46 * cos(TAU * (phase * 1.5 + .1 * t + vec3(0., .67, .33)));
  vec3 rgb = mix(spectrum, vec3(1.), smoothstep(.7, 1., phase));
  return Sample(p, rgb * (.32 + .25 * phase + p.z * .19), 2.65);
}

Sample brahman(vec2 block, vec2 cell, vec3 rnd) {
  float t = motion.x;
  vec2 uv = (block + cell / 48.) / vec2(6., 5.);
  float a = TAU * uv.x + .09 * t;
  float b = TAU * uv.y + 3. * a - .46 * t;
  float r = .226 + .018 * cos(6. * b - 8. * a + t) + .009 * sin(t + 3. * a);
  float major = .665 + r * cos(b);
  vec3 p = vec3(major * cos(a), r * sin(b), major * sin(a));
  p.yz = turn(.78 + motion.w * .24 + .09 * sin(t * .24)) * p.yz;
  p.xy = turn(.36 + motion.z * .2) * p.xy;
  float crest = smoothstep(-.35, 1., sin(b));
  vec3 rgb = mix(silver, vec3(1., .73, .35), crest);
  float thread = .22 + .7 * pow(.5 + .5 * cos(40. * TAU * uv.y), 6.);
  return Sample(p, rgb * thread * (.83 + .42 * p.z) * (.6 + rnd.y * .65), 2.45);
}

void main() {
  int index = gl_VertexID / 30;
  float section = float(gl_VertexID % 30);
  vec2 cell = vec2(index % 48, index / 48);
  vec2 block = vec2(mod(section, 6.), floor(section / 6.));
  vec3 rnd = seed(uint(gl_VertexID + 1));
  float progress = motion.y;
  float scene = floor(min(progress, 2.));
  float delay = .22 * section / 30. + .07 * rnd.x;
  float k = smoothstep(delay, .71 + delay, progress - scene);
  float transit = 4. * k * (1. - k);
  float scale = min(size.x, size.y) * .454;
  float dnaScale = stacked ? min(.36 * size.x, .46 * size.y) : min(.36 * size.y, .494 * size.x);

  if (fold >= 0.) {
    Sample dna = biology(section, cell, rnd, false);
    vec2 projection = mix(vec2(dnaScale), vec2(265. * size.z, .238 * size.y), fold);
    vec2 clip = dna.pos.xy * 2. * projection / size.xy / (1. - .15 * dna.pos.z);
    gl_Position = vec4(clip, 0., 1.);
    float d = clamp(dnaScale / size.z / 255., .56, 1.6);
    gl_PointSize = max(1.4, dna.diameter * size.z * mix(sqrt(d), .65, fold));
    light = dna.rgb * mix(d, .73, fold) * (1. - smoothstep(.78, 1., abs(clip.y)));
    return;
  }

  Sample from, dest;
  if (scene < .5) {
    from = biology(section, cell, rnd, false);
    from.pos.xy *= dnaScale / scale;
    dest = computation(block, cell, rnd);
  } else if (scene < 1.5) {
    from = computation(block, cell, rnd);
    dest = maya(block, cell);
  } else {
    from = maya(block, cell);
    dest = brahman(block, cell, rnd);
  }
  vec3 p = mix(from.pos, dest.pos, k);
  p.xy = turn(transit * (.65 + .85 * p.z)) * p.xy;
  p += transit * .22 * (rnd - .5);
  float zoom = 1. + transit * (scene > 1.5 ? 1.65 : .25);
  vec2 clip = p.xy * zoom * (2. * scale / size.xy) / (1. - .15 * p.z);
  gl_Position = vec4(clip, 0., 1.);
  float fade = 1. - smoothstep(.78, 1.06, max(abs(clip.x), abs(clip.y)));
  float density = clamp(scale / size.z / 285., .48, 1.5);
  gl_PointSize = max(1.3, mix(from.diameter, dest.diameter, k) * size.z * sqrt(density));
  light = mix(from.rgb, dest.rgb, k) * fade * density;

  // Unwind the ring in filaments. Match the first frame of the home camera
  // in clip space, even when the phone switches to a horizontal strand.
  if (landing.x > 0.) {
    Sample helix = biology(section, cell, rnd, true);
    float radius = landing.w > .5 ? min(.36 * landing.y, .46 * landing.z)
                                  : min(.36 * landing.z, .494 * landing.y);
    vec2 end = helix.pos.xy * (2. * radius) / landing.yz / (1. - .15 * helix.pos.z);
    float start = .18 * section / 30. + .1 * rnd.y;
    float f = smoothstep(start, start + .71, landing.x);
    float flight = 4. * f * (1. - f);
    vec2 arc = turn(flight * (1.2 + p.z)) * mix(clip, end, f);
    arc += flight * (.32 * (rnd.xy - .5) + .18 * vec2(sin(section), cos(section)));
    gl_Position.xy = arc;
    float d = clamp(radius / 255., .56, 1.6);
    float targetSize = max(1.4, helix.diameter * size.z * sqrt(d));
    gl_PointSize = mix(gl_PointSize, targetSize * size.y / (landing.z * size.z), f);
    light = mix(light, helix.rgb * d * (1. - smoothstep(.78, 1., abs(end.y))), f);
    light *= mix(vec3(1.), vec3(.38, .89, 1.2), flight);
  }
}
