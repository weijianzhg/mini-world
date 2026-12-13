import * as THREE from 'three';
import { normal, terrain, seededRandom, type Point } from './world';
import type { Obstacle } from './navigation';

// Footpaths follow the curve of the village. Measure in planet units so
// the widths and the clearings used by the planting pass agree.
const paths = [
  [
    [0.65, -0.68],
    [0.51, -0.56],
    [0.34, -0.58],
    [0.22, -0.48],
    [0.2, -0.26],
    [0.23, -0.1],
    [0.38, 0.075],
    [0.62, 0.2],
  ],
  [
    [0.87, -0.35],
    [0.6, -0.32],
    [0.5, -0.38],
    [0.31, -0.37],
    [0.2, -0.26],
    [0.06, -0.22],
    [-0.05, -0.29],
    [-0.23, -0.23],
  ],
  [
    [0.45, 1.05],
    [0.3, 0.93],
    [0.21, 0.73],
    [0.15, 0.71],
  ],
  [
    [0.9, 2.95],
    [0.99, 2.65],
    [0.87, 2.58],
    [0.7, 2.4],
  ],
].flatMap((points) =>
  new THREE.CatmullRomCurve3(
    points.map(([lat, lon]) => new THREE.Vector3().copy(normal(lat, lon))),
  )
    .getPoints(points.length * 9)
    .map((p) => p.normalize()),
);
export function trailDistance(n: Point) {
  let best = 0.97;
  for (const p of paths) best = Math.max(best, p.dot(n));
  return Math.sqrt(Math.max(0, 72 * (1 - best)));
}

// Use a tileable, seeded field of smooth noise for the sea and fine grain.
// The shader samples it in planet space so currents never slide when dragged.
function makeNoise() {
  const rng = seededRandom(901);
  const pixels = new Uint8Array(256 * 256 * 4);
  for (const [channel, size] of [16, 48, 100, 256].entries()) {
    const grid = Float32Array.from({ length: size * size }, () => rng() * 255);
    const get = (x: number, y: number) => grid[(x % size) + (y % size) * size];
    const { smoothstep, lerp } = THREE.MathUtils;
    for (let i = 0; i < 256 * 256; i++) {
      const x = ((i % 256) * size) / 256,
        y = (Math.floor(i / 256) * size) / 256;
      const a = Math.floor(x),
        b = Math.floor(y);
      const t = smoothstep(x - a, 0, 1);
      pixels[4 * i + channel] = lerp(
        lerp(get(a, b), get(a + 1, b), t),
        lerp(get(a, b + 1), get(a + 1, b + 1), t),
        smoothstep(y - b, 0, 1),
      );
    }
  }
  const map = new THREE.DataTexture(pixels, 256, 256);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}
export function makeLandscape() {
  const geometry = new THREE.SphereGeometry(1, 256, 160);
  const vertices = geometry.attributes.position;
  const v = new THREE.Vector3();
  const data = new THREE.BufferAttribute(
    new Float32Array(vertices.count * 4),
    4,
  );
  const colors = new THREE.BufferAttribute(
    new Float32Array(vertices.count * 3),
    3,
  );
  const palette = {
    forest: new THREE.Color('#7bb146'),
    desert: new THREE.Color('#eda95e'),
    snow: new THREE.Color('#edf7ff'),
    ocean: new THREE.Color('#0289ab'),
  };
  const sand = new THREE.Color('#ffdb94'),
    shallows = new THREE.Color('#3ddcc4');
  const color = new THREE.Color();
  for (let i = 0; i < vertices.count; i++) {
    v.fromBufferAttribute(vertices, i).normalize();
    const { radius, region, edge } = terrain(v);
    const sea = region === 'ocean';
    color.copy(palette[region]);
    if (sea) color.lerp(shallows, THREE.MathUtils.smoothstep(edge, -0.31, 0));
    vertices.setXYZ(i, v.x * radius, v.y * radius, v.z * radius);
    data.setXYZW(
      i,
      edge * 6,
      sea ? 2 : trailDistance(v),
      region === 'desert' ? 1 : region === 'snow' ? 2 : 0,
      1,
    );
    colors.setXYZ(i, color.r, color.g, color.b);
  }
  geometry.setAttribute('color', colors);
  geometry.setAttribute('biome', data);
  // Preserve smooth radial normals at the poles and across the longitude seam.
  geometry.computeVertexNormals();
  const normals = geometry.attributes.normal;
  for (let i = 0; i < vertices.count; i++) {
    v.fromBufferAttribute(vertices, i).normalize();
    const n = new THREE.Vector3()
      .fromBufferAttribute(normals, i)
      .lerp(v, 0.38)
      .normalize();
    normals.setXYZ(i, n.x, n.y, n.z);
  }
  const clock = { value: 0 },
    noise = makeNoise();
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.elapsed = clock;
    shader.uniforms.grainMap = { value: noise };
    shader.uniforms.beachColor = { value: sand };
    const common = 'varying vec3 groundPos; varying vec4 zone;\n';
    shader.vertexShader =
      common +
      'attribute vec4 biome;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n groundPos = position; zone = biome;',
      );
    shader.fragmentShader =
      common +
      `
      uniform sampler2D grainMap;
      uniform float elapsed;
      uniform vec3 beachColor;
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec3 p = groundPos;
      vec2 uvA = p.xy + p.z*vec2(0.53,0.76);
      vec2 uvB = p.yz + p.x*vec2(-0.72,0.4);
      vec4 grain = 0.5*(texture2D(grainMap, uvA*0.18)+texture2D(grainMap,uvB*0.26));
      float edge = zone.x + dot(grain.gb-0.5, vec2(0.14,0.08));
      float wet = 1.0-smoothstep(-0.035,0.015,edge);
      vec3 base = diffuseColor.rgb;
      vec3 rock = mix(vec3(0.34,0.56,0.076),vec3(0.055,0.265,0.064),grain.r);
      if(zone.z < 0.4 && edge>0.0) base=mix(base,rock,0.65);
      float sandbar = smoothstep(0.12,0.54,edge+0.24*(grain.r-0.5));
      vec3 land = mix(beachColor*(0.79+0.21*smoothstep(0.,0.18,edge)),base,sandbar);
      float trail = 1.-smoothstep(0.12,0.28,zone.y + (grain.b-0.5)*0.17);
      vec3 earth = zone.z>1.5 ? vec3(0.4,0.6,0.76) : vec3(0.68,0.415,0.17);
      land = mix(land,earth,trail*sandbar*0.92);
      if(zone.z>0.5 && zone.z<1.5)
        land *= 0.94+0.065*sin(dot(p,vec3(18.,55.,8.))+grain.r*9.);
      land *= zone.w*(1.+dot(grain-0.5,vec4(0.22,0.32,0.36,0.34)));
      vec2 swell = vec2(0.);
      if(wet>0.) {
        vec4 a = texture2D(grainMap,uvA*vec2(0.18,0.46)+elapsed*vec2(0.013,0.018));
        vec4 b = texture2D(grainMap,uvB*vec2(0.38,0.2)-elapsed*vec2(0.019,0.012));
        swell = a.rg + b.gr - 1.;
        float crest = 0.5+0.5*sin(17.*edge - elapsed*2.6 + 2.3*swell.x);
        float foam = smoothstep(-0.52,0.,edge)*smoothstep(0.52,0.91,crest*0.71+a.b*0.45);
        foam += smoothstep(-0.086,0.,edge + 0.044*swell.y);
        vec3 lagoon = mix(vec3(0.001,0.15,0.34),vec3(0.015,0.69,0.61),
          smoothstep(-2.45,0.0,edge+0.43*(grain.r-0.5)));
        lagoon *= 1.+0.12*swell.x+0.18*swell.y;
        float glitter = smoothstep(1.22,1.58,swell.x*0.56+swell.y*0.75+a.b);
        diffuseColor.rgb = mix(land, mix(lagoon,vec3(0.92,1.,1.),clamp(foam+glitter,0.,1.)),wet);
      } else diffuseColor.rgb=land;
    `,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      normal = normalize(normal + vec3(swell*0.18,0.)*wet);
      roughnessFactor = mix(roughnessFactor,0.21,wet);
    `,
        );
  };
  const earth = new THREE.Mesh(geometry, material);
  earth.receiveShadow = true;
  function shadeRoots(obstacles: Obstacle[]) {
    for (let i = 0; i < vertices.count; i++) {
      if (data.getX(i) < 0) continue;
      v.fromBufferAttribute(vertices, i).normalize();
      let shade = 1;
      for (const { center, radius } of obstacles) {
        const d = (2 * (1 - v.dot(center))) / (radius * radius);
        if (d < 2)
          shade = Math.min(
            shade,
            0.44 + 0.56 * THREE.MathUtils.smoothstep(d, 0, 2),
          );
      }
      data.setW(i, shade);
    }
  }
  return { earth, clock, shadeRoots, dispose: () => noise.dispose() };
}
