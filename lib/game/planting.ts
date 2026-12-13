import * as THREE from 'three';
import { terrain, seededRandom } from './world';
import { trailDistance } from './landscape';

// Build each skirt from two rings of hanging branch tips. The higher tiers
// overlap the exposed crown below them and can take a separate cap of snow.
export function branches() {
  const rng = seededRandom(718);
  const positions: number[] = [],
    indices: number[] = [];
  const count = 32;
  for (let i = 0; i < count; i++) {
    const a = (2 * Math.PI * i) / count,
      length = (i % 2 ? 0.62 : 0.91) + rng() * 0.15;
    const x = Math.cos(a) * length,
      z = Math.sin(a) * length;
    const y = (i % 2 ? -0.27 : -0.43) - rng() * 0.16;
    positions.push(
      0,
      -0.35,
      0,
      x,
      y,
      z,
      x * 0.61,
      y * 0.34,
      z * 0.61,
      0,
      0.53,
      0,
    );
    const j = i * 4,
      k = ((i + 1) % count) * 4;
    indices.push(
      j,
      j + 1,
      k + 1,
      j + 1,
      j + 2,
      k + 1,
      k + 1,
      j + 2,
      k + 2,
      j + 2,
      j + 3,
      k + 2,
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function plantMeadows(
  clearings: { center: THREE.Vector3; radius: number }[],
) {
  const rng = seededRandom(92341);
  const positions: number[] = [],
    colors: number[] = [],
    heights: number[] = [];
  const point = new THREE.Vector3(),
    origin = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0);
  const pivot = new THREE.Quaternion();
  const grass = ['#8ba935', '#aac845', '#589634', '#519148', '#b5cb51'];
  const petals = ['#fff3ce', '#ffba1d', '#f28486', '#fffdfa', '#b497ee'];
  const c = new THREE.Color();
  function vertex(x: number, y: number, z: number) {
    point.set(x, y, z).applyQuaternion(pivot).add(origin);
    positions.push(point.x, point.y, point.z);
    colors.push(c.r, c.g, c.b);
    heights.push(Math.max(y, 0));
  }
  for (let i = 0; i < 10200; i++) {
    const n = origin;
    // Quasi-uniform placement, independent of the gameplay seed.
    const y = 1 - (2 * (i + 0.5)) / 10200,
      r = Math.sqrt(1 - y * y);
    const a = i * 2.39996323 + rng() * 0.026;
    n.set(r * Math.cos(a), y, r * Math.sin(a));
    const t = terrain(n);
    if (
      t.edge < 0.063 ||
      trailDistance(n) < 0.29 ||
      clearings.some((c) => n.dot(c.center) > Math.cos(c.radius))
    )
      continue;
    const dry = t.region === 'desert';
    if (t.region === 'snow' || (dry && rng() < 0.83)) continue;
    pivot.setFromUnitVectors(up, n);
    origin.multiplyScalar(t.radius - 0.015);
    const h = (0.05 + rng() * 0.097) * (dry ? 1.35 : 1);
    const flower = !dry && rng() < 0.16;
    for (let j = 0; j < 8; j++) {
      const angle = rng() * 6.28;
      const dx = Math.cos(angle),
        dz = Math.sin(angle);
      const x = dx * rng() * 0.13,
        z = dz * rng() * 0.13;
      const height = h * (0.52 + rng() * 0.69);
      c.set(
        dry ? '#cc8438' : grass[Math.floor(rng() * grass.length)],
      ).multiplyScalar(0.62);
      vertex(x - dz * 0.022, -0.015, z + dx * 0.022);
      vertex(x + dz * 0.022, -0.015, z - dx * 0.022);
      c.multiplyScalar(2.35);
      vertex(x + dx * height * 0.52, height, z + dz * height * 0.52);
    }
    if (flower) {
      const petal = petals[Math.floor(rng() * petals.length)];
      for (let j = 0; j < 3; j++) {
        const x = (rng() - 0.5) * 0.2,
          z = (rng() - 0.5) * 0.2,
          level = h + 0.03 + rng() * 0.06;
        c.set('#407843');
        vertex(x - 0.012, 0, z);
        vertex(x + 0.012, 0, z);
        vertex(x, level, z);
        c.set(petal).multiplyScalar(1.25);
        for (let k = 0; k < 6; k++) {
          const b = (k * Math.PI) / 3;
          vertex(x, level, z);
          vertex(
            x + Math.cos(b) * 0.042,
            level + 0.022,
            z + Math.sin(b) * 0.042,
          );
          vertex(
            x + Math.cos(b + 1.12) * 0.042,
            level + 0.022,
            z + Math.sin(b + 1.12) * 0.042,
          );
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.setAttribute(
    'normal',
    new THREE.Float32BufferAttribute(positions, 3),
  );
  geometry.normalizeNormals();
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('stem', new THREE.Float32BufferAttribute(heights, 1));
  const material = new THREE.MeshLambertMaterial({
    vertexColors: true,
    side: THREE.DoubleSide,
  });
  const wind = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.windTime = wind;
    shader.vertexShader =
      'uniform float windTime; attribute float stem;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      transformed+=cross(normal,vec3(0.1,1.,0.35))*stem*0.24*sin(windTime*2.+position.x*4.+position.z*3.);
    `,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',
      `
      #include <normal_fragment_begin>
      normal *= faceDirection;
    `,
    );
  };
  const meadow = new THREE.Mesh(geometry, material);
  meadow.receiveShadow = true;
  return { meadow, wind };
}
