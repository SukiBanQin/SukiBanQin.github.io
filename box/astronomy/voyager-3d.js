import * as THREE from '/libs/three/three.module.min.js';

const TEXTURE_BASE = '/box/astronomy/textures/';
const TEX_VER = '?v=20261202-voyager-3d-r3';
const D2R = Math.PI / 180;
const RM3D = 44;

const PLANET_TILT_DEG = {
  mercury: 0.03,
  venus: 177.4,
  earth: 23.44,
  mars: 25.19,
  jupiter: 3.13,
  saturn: 26.73,
  uranus: 97.77,
  neptune: 28.32,
  ceres: 4.0,
  pluto: 122.53
};

const PLANET_SPIN_SPEED = {
  mercury: 0.06,
  venus: -0.04,
  earth: 0.22,
  mars: 0.21,
  jupiter: 0.42,
  saturn: 0.38,
  uranus: -0.28,
  neptune: 0.30,
  ceres: 0.26,
  pluto: -0.12
};

const SOLAR_RADII = {
  mercury: 0.36,
  venus: 0.50,
  earth: 0.56,
  mars: 0.44,
  jupiter: 1.12,
  saturn: 0.96,
  uranus: 0.72,
  neptune: 0.70,
  ceres: 0.28,
  pluto: 0.32
};

const LOG_RADII = {
  mercury: 0.26,
  venus: 0.38,
  earth: 0.42,
  mars: 0.34,
  jupiter: 0.96,
  saturn: 0.82,
  uranus: 0.64,
  neptune: 0.62,
  ceres: 0.22,
  pluto: 0.28
};

const LINEAR_RADII = {
  mercury: 0.013,
  venus: 0.018,
  earth: 0.020,
  mars: 0.016,
  ceres: 0.015,
  jupiter: 0.11,
  saturn: 0.092,
  uranus: 0.082,
  neptune: 0.082,
  pluto: 0.042
};

const SUN_RADII_BY_SCALE = {
  compress: 1.85,
  log: 1.45,
  linear: 0.045
};

const FOCUS_RADII = {
  earth: 2.8,
  mars: 2.5,
  jupiter: 2.95,
  saturn: 2.65,
  uranus: 2.6,
  neptune: 2.6,
  pluto: 2.35
};

const ATMOSPHERE_STYLE = {
  earth: { color: 0x5ab4ff, power: 3.4, intensity: 0.72, nightFloor: 0.07 },
  venus: { color: 0xf4cf84, power: 3.1, intensity: 0.48, nightFloor: 0.05 },
  mars: { color: 0xff8a5b, power: 3.8, intensity: 0.28, nightFloor: 0.04 },
  jupiter: { color: 0xffd29e, power: 3.8, intensity: 0.22, nightFloor: 0.05 },
  saturn: { color: 0xffe0a8, power: 3.8, intensity: 0.22, nightFloor: 0.05 },
  uranus: { color: 0x8cf0ee, power: 3.4, intensity: 0.38, nightFloor: 0.05 },
  neptune: { color: 0x5886ff, power: 3.2, intensity: 0.42, nightFloor: 0.05 },
  titan: { color: 0xffb85c, power: 2.8, intensity: 0.62, nightFloor: 0.14 }
};

function dirVec3D(r, lamDeg, betDeg) {
  const c = Math.cos(betDeg * D2R);
  return new THREE.Vector3(
    r * c * Math.cos(lamDeg * D2R),
    r * Math.sin(betDeg * D2R),
    -r * c * Math.sin(lamDeg * D2R)
  );
}

function hexToRgb(hex) {
  const clean = String(hex || '#888888').replace('#', '');
  const full = clean.length === 3
    ? clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2]
    : clean.padEnd(6, '8').slice(0, 6);
  const num = parseInt(full, 16) || 0x888888;
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function hash3(ix, iy, iz, seed) {
  let n = (ix * 374761393 + iy * 668265263 + iz * 2147483647 + seed * 1597334677) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n = n ^ (n >>> 16);
  return (n >>> 0) / 4294967295;
}

function valueNoise3D(x, y, z, seed) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const c000 = hash3(ix, iy, iz, seed);
  const c100 = hash3(ix + 1, iy, iz, seed);
  const c010 = hash3(ix, iy + 1, iz, seed);
  const c110 = hash3(ix + 1, iy + 1, iz, seed);
  const c001 = hash3(ix, iy, iz + 1, seed);
  const c101 = hash3(ix + 1, iy, iz + 1, seed);
  const c011 = hash3(ix, iy + 1, iz + 1, seed);
  const c111 = hash3(ix + 1, iy + 1, iz + 1, seed);

  const x00 = c000 + (c100 - c000) * ux;
  const x10 = c010 + (c110 - c010) * ux;
  const x01 = c001 + (c101 - c001) * ux;
  const x11 = c011 + (c111 - c011) * ux;

  const y0 = x00 + (x10 - x00) * uy;
  const y1 = x01 + (x11 - x01) * uy;
  return y0 + (y1 - y0) * uz;
}

function fbm3D(x, y, z, seed, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise3D(x * freq, y * freq, z * freq, seed + i * 97);
    norm += amp;
    freq *= 2.07;
    amp *= 0.5;
  }
  return sum / (norm || 1);
}

function ridged3D(x, y, z, seed, octaves = 3) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    const n = 1 - Math.abs(valueNoise3D(x * freq, y * freq, z * freq, seed + i * 131) * 2 - 1);
    sum += amp * n * n;
    norm += amp;
    freq *= 2.18;
    amp *= 0.5;
  }
  return sum / (norm || 1);
}

/* ---------- 3D 球面无缝分形纹理与撞击坑高度场引擎（替代生硬圆圈） ---------- */
function createSphericalProceduralMaps(kind, c1Hex, c2Hex, key, compact = false) {
  const W = compact ? 256 : 512;
  const H = compact ? 128 : 256;

  let seed = 1337;
  for (let i = 0; i < key.length; i++) seed = (seed * 31 + key.charCodeAt(i)) % 2147483647;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };

  const c1 = hexToRgb(c1Hex);
  const c2 = hexToRgb(c2Hex);

  const craters = [];
  if (kind !== 'titan') {
    const craterCount = kind === 'mimas' ? 28 : (kind === 'ice' ? 18 : 34);
    if (kind === 'mimas') {
      craters.push({ x: 0.72, y: 0.14, z: 0.68, angR: 0.48, depth: 0.52, rim: 0.22, rays: 0.16 });
    }
    for (let i = 0; i < craterCount; i++) {
      const th = rnd() * Math.PI * 2;
      const cz = rnd() * 2 - 1;
      const cr = Math.sqrt(Math.max(0, 1 - cz * cz));
      const angR = 0.045 + Math.pow(rnd(), 2.2) * (kind === 'rocky' ? 0.24 : 0.18);
      craters.push({
        x: cr * Math.cos(th),
        y: cz,
        z: cr * Math.sin(th),
        angR,
        depth: 0.16 + rnd() * 0.24,
        rim: 0.08 + rnd() * 0.12,
        rays: rnd() > 0.72 ? 0.14 : 0
      });
    }
    for (let c = 0; c < craters.length; c++) {
      const cr = craters[c];
      const len = Math.hypot(cr.x, cr.y, cr.z) || 1;
      cr.x /= len;
      cr.y /= len;
      cr.z /= len;
      cr.cosCut = Math.cos(cr.angR * 1.35);
    }
  }

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = W;
  colorCanvas.height = H;
  const colorCtx = colorCanvas.getContext('2d');
  const colorImg = colorCtx.createImageData(W, H);
  const cData = colorImg.data;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = W;
  bumpCanvas.height = H;
  const bumpCtx = bumpCanvas.getContext('2d');
  const bumpImg = bumpCtx.createImageData(W, H);
  const bData = bumpImg.data;

  const baseSeed = (seed % 9973) + 17;

  for (let py = 0; py < H; py++) {
    const lat = (0.5 - (py + 0.5) / H) * Math.PI;
    const cosLat = Math.cos(lat);
    const sinLat = Math.sin(lat);

    for (let px = 0; px < W; px++) {
      const lon = ((px + 0.5) / W) * Math.PI * 2;
      const sx = cosLat * Math.cos(lon);
      const sy = sinLat;
      const sz = cosLat * Math.sin(lon);

      const warpX = fbm3D(sx * 2.2, sy * 2.2, sz * 2.2, baseSeed + 11, 3) - 0.5;
      const warpY = fbm3D(sx * 2.2, sy * 2.2, sz * 2.2, baseSeed + 29, 3) - 0.5;
      const wx = sx + warpX * 0.35;
      const wy = sy + warpY * 0.35;
      const wz = sz - warpX * 0.25;

      const macro = fbm3D(wx * 2.6, wy * 2.6, wz * 2.6, baseSeed, 4);
      const detail = fbm3D(sx * 8.4, sy * 8.4, sz * 8.4, baseSeed + 53, 3);

      let ridge = 0;
      if (kind === 'ice' || kind === 'europa' || kind === 'miranda') {
        const r1 = ridged3D(wx * 4.5, wy * 4.5, wz * 4.5, baseSeed + 101, 3);
        const r2 = ridged3D(sx * 7.2 + 2.1, sy * 7.2, sz * 7.2 - 1.4, baseSeed + 211, 2);
        ridge = Math.pow(Math.max(r1, r2 * 0.85), 3.2);
      } else if (kind === 'miranda' || kind === 'rocky') {
        ridge = Math.pow(ridged3D(wx * 5.0, wy * 5.0, wz * 5.0, baseSeed + 149, 3), 2.4) * 0.65;
      }

      let craterHeight = 0;
      let ejecta = 0;
      for (let i = 0; i < craters.length; i++) {
        const cr = craters[i];
        const dot = sx * cr.x + sy * cr.y + sz * cr.z;
        if (dot < cr.cosCut) continue;
        const ang = Math.acos(Math.max(-1, Math.min(1, dot)));
        const u = ang / cr.angR;
        if (u < 1.0) {
          const bowl = 1 - u * u;
          craterHeight -= cr.depth * bowl;
          if (u > 0.82) {
            const rimPhase = (u - 0.82) / 0.18;
            craterHeight += cr.rim * Math.sin(rimPhase * Math.PI * 0.5);
          }
        } else if (u < 1.35) {
          const decay = 1 - (u - 1.0) / 0.35;
          craterHeight += cr.rim * decay * decay;
          if (cr.rays > 0) {
            const rayNoise = fbm3D(sx * 14, sy * 14, sz * 14, baseSeed + i * 19, 2);
            ejecta = Math.max(ejecta, decay * rayNoise * cr.rays);
          }
        }
      }

      let hVal = 0.5 + (macro - 0.5) * 0.56 + (detail - 0.5) * 0.24 + craterHeight + ridge * 0.28;
      let r;
      let g;
      let b;

      if (kind === 'titan') {
        const band = Math.sin(lat * 7.5 + macro * 2.2) * 0.5 + 0.5;
        const polarDark = Math.pow(Math.abs(sinLat), 2.8) * 0.34;
        const mixT = Math.max(0, Math.min(1, 0.25 + band * 0.45 + (macro - 0.5) * 0.3 - polarDark));
        r = c2[0] + (c1[0] - c2[0]) * mixT;
        g = c2[1] + (c1[1] - c2[1]) * mixT;
        b = c2[2] + (c1[2] - c2[2]) * mixT;
        hVal = 0.5 + (band - 0.5) * 0.14 + (macro - 0.5) * 0.1;
      } else if (kind === 'ice' || kind === 'europa') {
        const mixT = Math.max(0, Math.min(1, 0.32 + macro * 0.55 + (detail - 0.5) * 0.2 + craterHeight * 0.35 + ejecta));
        r = c2[0] + (c1[0] - c2[0]) * mixT;
        g = c2[1] + (c1[1] - c2[1]) * mixT;
        b = c2[2] + (c1[2] - c2[2]) * mixT;
        const crackTone = kind === 'europa' ? [138, 90, 62] : [175, 224, 245];
        const rk = Math.min(0.75, ridge * 0.85);
        r = r * (1 - rk) + crackTone[0] * rk;
        g = g * (1 - rk) + crackTone[1] * rk;
        b = b * (1 - rk) + crackTone[2] * rk;
      } else {
        const shade = Math.max(0, Math.min(1, 0.22 + macro * 0.58 + (detail - 0.5) * 0.25 + craterHeight * 0.65 + ridge * 0.2 + ejecta * 1.4));
        r = c2[0] + (c1[0] - c2[0]) * shade;
        g = c2[1] + (c1[1] - c2[1]) * shade;
        b = c2[2] + (c1[2] - c2[2]) * shade;
      }

      const idx = (py * W + px) * 4;
      cData[idx] = Math.max(0, Math.min(255, Math.round(r)));
      cData[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      cData[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      cData[idx + 3] = 255;

      const bVal = Math.max(0, Math.min(255, Math.round(hVal * 255)));
      bData[idx] = bVal;
      bData[idx + 1] = bVal;
      bData[idx + 2] = bVal;
      bData[idx + 3] = 255;
    }
  }

  colorCtx.putImageData(colorImg, 0, 0);
  bumpCtx.putImageData(bumpImg, 0, 0);

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.colorSpace = THREE.NoColorSpace;
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.ClampToEdgeWrapping;

  return {
    map,
    bumpMap,
    bumpScale: kind === 'titan' ? 0.008 : 0.036
  };
}

/* ---------- 不规则小卫星（火卫一/火卫二/海卫八）实体网格 ---------- */
function createIrregularMoonGeometry(key) {
  const geom = new THREE.SphereGeometry(1, 40, 28);
  const pos = geom.attributes.position;
  let seed = 911;
  for (let i = 0; i < key.length; i++) seed = (seed * 33 + key.charCodeAt(i)) % 65521;

  const ax = key === 'phobos' ? [1.24, 0.92, 1.02] : (key === 'deimos' ? [1.22, 0.88, 0.98] : [1.14, 0.94, 1.06]);
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const n1 = fbm3D(v.x * 1.9, v.y * 1.9, v.z * 1.9, seed, 3) - 0.5;
    const n2 = fbm3D(v.x * 4.2, v.y * 4.2, v.z * 4.2, seed + 47, 2) - 0.5;
    let radial = 1.0 + n1 * 0.24 + n2 * 0.08;
    if (key === 'phobos') {
      const stickDot = v.x * 0.78 + v.y * 0.22 + v.z * 0.58;
      if (stickDot > 0.76) {
        const u = (1.0 - stickDot) / 0.24;
        radial -= 0.18 * (1 - u);
      }
    }
    pos.setXYZ(i, v.x * ax[0] * radial, v.y * ax[1] * radial, v.z * ax[2] * radial);
  }
  geom.computeVertexNormals();
  return geom;
}

/* ---------- 太阳光球 Shader + 日珥壳 + 辉光 ---------- */
function createSolarGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
  g.addColorStop(0.0, 'rgba(255,252,224,1.0)');
  g.addColorStop(0.18, 'rgba(255,230,120,0.84)');
  g.addColorStop(0.45, 'rgba(255,176,54,0.30)');
  g.addColorStop(0.78, 'rgba(255,112,24,0.07)');
  g.addColorStop(1.0, 'rgba(255,96,0,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSunSurfaceMaterial(sunTex) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunMap: { value: sunTex },
      uTime: { value: 0 },
      uReady: { value: 0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uSunMap;
      uniform float uTime;
      uniform float uReady;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec2 uv1 = vUv + vec2(uTime * 0.008, sin(vUv.y * 12.0 + uTime * 0.25) * 0.004);
        vec2 uv2 = vUv - vec2(uTime * 0.005, cos(vUv.x * 16.0 - uTime * 0.18) * 0.003);
        vec3 baseTex = mix(
          vec3(1.0, 0.82, 0.36),
          (texture2D(uSunMap, uv1).rgb * 0.65 + texture2D(uSunMap, uv2).rgb * 0.35),
          uReady
        );
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotv = max(dot(N, V), 0.0);
        float limb = pow(ndotv, 0.42);
        float rimGlow = pow(1.0 - ndotv, 2.4);
        vec3 coreCol = baseTex * (0.72 + 0.58 * limb);
        vec3 hotCol = mix(vec3(1.0, 0.46, 0.08), vec3(1.0, 0.94, 0.68), limb) * (0.65 + 0.55 * limb);
        vec3 color = mix(coreCol, hotCol, 0.26) + vec3(1.0, 0.62, 0.18) * rimGlow * 0.72;
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

function createSunCoronaShellMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vObjPos;
      void main() {
        vObjPos = position;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      varying vec3 vObjPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = pow(clamp(1.0 - abs(dot(N, V)), 0.0, 1.0), 2.3);
        float wave = 0.85 + 0.15 * sin(vObjPos.x * 7.0 + uTime * 0.9) * cos(vObjPos.y * 6.0 - uTime * 0.7);
        float alpha = fresnel * 0.68 * wave;
        vec3 col = mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.88, 0.48), fresnel);
        gl_FragColor = vec4(col * alpha, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

/* ---------- 地球 / 大气 / 土星环 Shader ---------- */
function createEarthSurfaceMaterial(dayMap, nightMap, specMap) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uDayMap: { value: dayMap },
      uNightMap: { value: nightMap },
      uSpecMap: { value: specMap },
      uSunDir: { value: new THREE.Vector3(1, 0.2, 0).normalize() },
      uHasMaps: { value: 0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uDayMap;
      uniform sampler2D uNightMap;
      uniform sampler2D uSpecMap;
      uniform vec3 uSunDir;
      uniform float uHasMaps;
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndotl = dot(N, L);

        vec3 dayCol = mix(vec3(0.07, 0.24, 0.45), texture2D(uDayMap, vUv).rgb, uHasMaps);
        vec3 nightCol = mix(vec3(0.0), texture2D(uNightMap, vUv).rgb, uHasMaps);
        float specMask = mix(0.35, texture2D(uSpecMap, vUv).r, uHasMaps);

        float dayLit = smoothstep(-0.14, 0.24, ndotl);
        vec3 litDay = dayCol * (0.075 + 1.06 * dayLit);

        vec3 H = normalize(L + V);
        float spec = pow(max(dot(N, H), 0.0), 46.0) * specMask * smoothstep(-0.04, 0.28, ndotl);
        litDay += vec3(0.75, 0.88, 1.0) * spec * 0.58;

        float twilight = exp(-pow(ndotl * 6.8, 2.0)) * 0.28;
        litDay += vec3(0.95, 0.42, 0.16) * twilight * (0.35 + 0.65 * (1.0 - specMask));

        float nightMask = smoothstep(0.08, -0.22, ndotl);
        vec3 cityGlow = nightCol * nightMask * 1.65;

        vec3 color = litDay + cityGlow;
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

function createEarthCloudMaterial(cloudMap) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uCloudMap: { value: cloudMap },
      uSunDir: { value: new THREE.Vector3(1, 0.2, 0).normalize() },
      uReady: { value: 0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldNormal;
      void main() {
        vUv = uv;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uCloudMap;
      uniform vec3 uSunDir;
      uniform float uReady;
      varying vec2 vUv;
      varying vec3 vWorldNormal;

      void main() {
        float c = texture2D(uCloudMap, vUv).r * uReady;
        float alpha = smoothstep(0.18, 0.90, c) * 0.84;
        if (alpha < 0.01) discard;
        vec3 N = normalize(vWorldNormal);
        float ndotl = dot(N, normalize(uSunDir));
        float lit = 0.05 + 0.98 * smoothstep(-0.16, 0.34, ndotl);
        vec3 col = mix(vec3(0.08, 0.12, 0.20), vec3(0.96, 0.98, 1.0), lit);
        gl_FragColor = vec4(col, alpha * (0.35 + 0.65 * smoothstep(-0.22, 0.22, ndotl)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

function createAtmosphereMaterial(cfg) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(cfg.color) },
      uSunDir: { value: new THREE.Vector3(1, 0.2, 0).normalize() },
      uPower: { value: cfg.power },
      uIntensity: { value: cfg.intensity },
      uNightFloor: { value: cfg.nightFloor }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform vec3 uSunDir;
      uniform float uPower;
      uniform float uIntensity;
      uniform float uNightFloor;
      varying vec3 vWorldNormal;
      varying vec3 vWorldPos;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 V = normalize(cameraPosition - vWorldPos);
        vec3 L = normalize(uSunDir);
        float rim = pow(clamp(1.0 - max(dot(N, V), 0.0), 0.0, 1.0), uPower);
        float sunLit = mix(uNightFloor, 1.0, smoothstep(-0.28, 0.42, dot(N, L)));
        float alpha = rim * uIntensity * sunLit;
        gl_FragColor = vec4(uColor * alpha, alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

function createSaturnRingGeometry(innerR, outerR, segs) {
  const geom = new THREE.RingGeometry(innerR, outerR, segs, 1);
  const pos = geom.attributes.position;
  const uv = geom.attributes.uv;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const r = Math.hypot(v.x, v.y);
    const u = Math.max(0, Math.min(1, (r - innerR) / (outerR - innerR)));
    uv.setXY(i, u, 0.5);
  }
  geom.rotateX(-Math.PI / 2);
  return geom;
}

function createSaturnRingMaterial(ringMap) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uRingMap: { value: ringMap },
      uSunDir: { value: new THREE.Vector3(1, 0.2, 0).normalize() },
      uPlanetPos: { value: new THREE.Vector3() },
      uPlanetRadius: { value: 1.0 },
      uReady: { value: 0 }
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uRingMap;
      uniform vec3 uSunDir;
      uniform vec3 uPlanetPos;
      uniform float uPlanetRadius;
      uniform float uReady;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      void main() {
        vec4 tex = texture2D(uRingMap, vUv);
        float fallbackA = smoothstep(0.04, 0.22, vUv.x) * (1.0 - smoothstep(0.88, 0.99, vUv.x)) * 0.72;
        vec3 baseCol = mix(vec3(0.86, 0.78, 0.62), tex.rgb, uReady);
        float alpha = mix(fallbackA, tex.a, uReady);
        if (alpha < 0.02) discard;

        vec3 rel = vWorldPos - uPlanetPos;
        vec3 L = normalize(uSunDir);
        float proj = dot(rel, L);
        float shadow = 1.0;
        if (proj < 0.0) {
          float perp = length(rel - L * proj);
          shadow = mix(0.14, 1.0, smoothstep(uPlanetRadius * 0.94, uPlanetRadius * 1.04, perp));
        }

        vec3 col = baseCol * (0.28 + 0.85 * shadow);
        gl_FragColor = vec4(col, alpha * 0.94);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
}

function createCircleLine(radius, color, opacity, segments = 96, dashed = false) {
  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    pts.push(new THREE.Vector3(radius * Math.cos(a), 0, -radius * Math.sin(a)));
  }
  const geom = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = dashed
    ? new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize: 0.7, gapSize: 0.5 })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const line = new THREE.Line(geom, mat);
  if (dashed) line.computeLineDistances();
  return line;
}

/* ---------- 旅行者 1/2 号 3D 探测器实体模型（3.7m 抛物面天线 + 总线 + 镀金唱片 + 13m 磁强计 + RTG） ---------- */
function createVoyagerProbeModel(accentHex) {
  const modelGroup = new THREE.Group();
  const accentColor = new THREE.Color(accentHex);

  const dishMat = new THREE.MeshStandardMaterial({
    color: 0xeef2f7,
    emissive: 0x3b414c,
    emissiveIntensity: 0.42,
    roughness: 0.42,
    metalness: 0.35,
    side: THREE.DoubleSide
  });
  const busMat = new THREE.MeshStandardMaterial({
    color: 0x2f3640,
    emissive: 0x161a20,
    emissiveIntensity: 0.55,
    roughness: 0.55,
    metalness: 0.65
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffd54a,
    emissive: 0x6b5200,
    emissiveIntensity: 0.45,
    roughness: 0.24,
    metalness: 0.90
  });
  const strutMat = new THREE.MeshStandardMaterial({
    color: 0xbec7d4,
    emissive: 0x2d333d,
    emissiveIntensity: 0.38,
    roughness: 0.48,
    metalness: 0.72
  });
  const rtgMat = new THREE.MeshStandardMaterial({
    color: 0x454c56,
    emissive: accentColor,
    emissiveIntensity: 0.14,
    roughness: 0.62,
    metalness: 0.55
  });

  // 3.7m 高增益抛物面天线（开口沿 +Z 轴，lookAt 原点时正面朝向太阳/地球）
  const dishPts = [];
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const r = 0.03 + t * 0.46;
    const y = t * t * 0.14;
    dishPts.push(new THREE.Vector2(r, y));
  }
  const dishGeom = new THREE.LatheGeometry(dishPts, 32);
  dishGeom.rotateX(Math.PI / 2);
  const dishMesh = new THREE.Mesh(dishGeom, dishMat);
  dishMesh.position.set(0, 0, 0.05);
  modelGroup.add(dishMesh);

  // 馈源三脚支架与副反射面
  const feedRing = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.025, 16), strutMat);
  feedRing.rotation.x = Math.PI / 2;
  feedRing.position.set(0, 0, 0.34);
  modelGroup.add(feedRing);

  const feedStrutGeom = new THREE.CylinderGeometry(0.011, 0.011, 0.34, 8);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const strut = new THREE.Mesh(feedStrutGeom, strutMat);
    const rx = Math.cos(a) * 0.18;
    const ry = Math.sin(a) * 0.18;
    strut.position.set(rx * 0.55, ry * 0.55, 0.22);
    strut.lookAt(0, 0, 0.34);
    strut.rotateX(Math.PI / 2);
    modelGroup.add(strut);
  }

  // 十边形电子舱总线
  const busGeom = new THREE.CylinderGeometry(0.19, 0.19, 0.14, 10);
  busGeom.rotateX(Math.PI / 2);
  const busMesh = new THREE.Mesh(busGeom, busMat);
  busMesh.position.set(0, 0, -0.04);
  modelGroup.add(busMesh);

  // 镀金唱片（紧贴总线外侧）
  const recordGeom = new THREE.CylinderGeometry(0.062, 0.062, 0.014, 24);
  const recordMesh = new THREE.Mesh(recordGeom, goldMat);
  recordMesh.position.set(0, 0.192, -0.04);
  modelGroup.add(recordMesh);

  // 13m 磁强计细长伸展臂（朝 -X 伸展）
  const magBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 1.48, 8), strutMat);
  magBoom.rotation.z = Math.PI / 2;
  magBoom.position.set(-0.92, 0, -0.04);
  modelGroup.add(magBoom);

  const magHead = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.045, 0.045), accentColor ? new THREE.MeshBasicMaterial({ color: accentColor }) : goldMat);
  magHead.position.set(-1.66, 0, -0.04);
  modelGroup.add(magHead);

  // RTG 核电源悬臂（朝 +X 偏下斜伸，含 3 节散热圆柱）
  const rtgArm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.020, 0.52, 8), strutMat);
  rtgArm.rotation.z = Math.PI / 2 + 0.32;
  rtgArm.position.set(0.38, -0.10, -0.05);
  modelGroup.add(rtgArm);

  for (let s = 0; s < 3; s++) {
    const rtgCan = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 12), rtgMat);
    rtgCan.rotation.z = Math.PI / 2 + 0.32;
    rtgCan.position.set(0.56 + s * 0.13, -0.16 - s * 0.04, -0.05);
    modelGroup.add(rtgCan);
  }

  // 科学仪器扫描平台臂（朝 +Y 偏斜）
  const scanArm = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.42, 8), strutMat);
  scanArm.rotation.z = -0.35;
  scanArm.position.set(0.14, 0.32, -0.04);
  modelGroup.add(scanArm);

  const scanHead = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.075, 0.08), busMat);
  scanHead.position.set(0.22, 0.52, -0.04);
  modelGroup.add(scanHead);

  // 双 V 形等离子体波鞭状天线
  const whipGeom = new THREE.CylinderGeometry(0.006, 0.008, 1.05, 6);
  [-1, 1].forEach(sign => {
    const whip = new THREE.Mesh(whipGeom, strutMat);
    whip.rotation.z = sign * 0.62;
    whip.rotation.x = 0.28;
    whip.position.set(sign * 0.42, -0.44, -0.12);
    modelGroup.add(whip);
  });

  // 信号色远距定位细环
  const locRingGeom = new THREE.RingGeometry(0.62, 0.68, 40);
  const locRingMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const locRing = new THREE.Mesh(locRingGeom, locRingMat);
  locRing.position.set(0, 0, -0.04);
  modelGroup.add(locRing);

  return { modelGroup, dishMesh, locRing };
}

export function createVoyager3D(host) {
  const stageEl = host.stageEl;
  const hudEl = host.hudEl;
  const loadingEl = host.loadingEl;

  let renderer = null;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance'
    });
  } catch (err) {
    throw new Error('WEBGL_UNAVAILABLE');
  }

  const isMobile = Boolean(window.matchMedia && window.matchMedia('(max-width: 700px)').matches);
  const reducedMotion = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
  renderer.setClearColor(0x0b0d10, 1);
  stageEl.innerHTML = '';
  stageEl.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, 920 / 640, 0.05, 2400);

  const ambientLight = new THREE.AmbientLight(0xd9e4f5, 0.16);
  scene.add(ambientLight);

  const solarPointLight = new THREE.PointLight(0xfff4dc, 2.35, 0, 0);
  scene.add(solarPointLight);

  const focusSunLight = new THREE.DirectionalLight(0xfff5e0, 2.35);
  focusSunLight.visible = false;
  scene.add(focusSunLight);

  const focusFillLight = new THREE.DirectionalLight(0x88a6d0, 0.34);
  focusFillLight.visible = false;
  scene.add(focusFillLight);

  const skyGroup = new THREE.Group();
  const solarGroup = new THREE.Group();
  const focusGroup = new THREE.Group();
  scene.add(skyGroup);
  scene.add(solarGroup);
  scene.add(focusGroup);

  /* ---------- 贴图异步管理器（主球即刻渲染，贴图就位平滑接管） ---------- */
  const texManager = new THREE.LoadingManager();
  const texLoader = new THREE.TextureLoader(texManager);
  const bgTexLoader = new THREE.TextureLoader();
  const loadedTex = new Map();
  let texturesTotal = 0;
  let texturesDone = 0;
  let allTexturesReady = false;

  const updateLoadingStatus = () => {
    if (!loadingEl) return;
    if (allTexturesReady) {
      loadingEl.classList.add('is-ready');
      return;
    }
    const pct = texturesTotal ? Math.round((texturesDone / texturesTotal) * 100) : 0;
    loadingEl.textContent = `RENDERING 3D FIELD // 加载高分辨率行星贴图 ${pct}%`;
  };

  texManager.onProgress = (_url, loaded, total) => {
    texturesDone = loaded;
    texturesTotal = total;
    updateLoadingStatus();
  };
  texManager.onLoad = () => {
    allTexturesReady = true;
    updateLoadingStatus();
    dirtyRender = true;
  };

  const getTex = (fileName, isColor = true) => {
    if (loadedTex.has(fileName)) {
      return loadedTex.get(fileName).tex;
    }
    const url = TEXTURE_BASE + fileName + TEX_VER;
    const entry = { tex: null, ready: false, listeners: [] };
    const tex = texLoader.load(url, loaded => {
      loaded.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
      entry.ready = true;
      const cbs = entry.listeners.splice(0);
      for (let i = 0; i < cbs.length; i++) cbs[i](loaded);
      dirtyRender = true;
    });
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    entry.tex = tex;
    loadedTex.set(fileName, entry);
    return tex;
  };

  const whenTexReady = (fileName, fn) => {
    const entry = loadedTex.get(fileName);
    if (!entry || typeof fn !== 'function') return;
    if (entry.ready) fn(entry.tex);
    else entry.listeners.push(fn);
  };

  /* ---------- 桌面端地球 4K 贴图按需懒加载状态 ---------- */
  let earth4kState = 'idle'; // 'idle' | 'loading' | 'ready'
  let earth4kDayTex = null;
  let earth4kCloudTex = null;
  const earth4kCallbacks = [];
  let disposed = false;

  function requestEarth4K(onReady) {
    if (isMobile || disposed) return;
    if (earth4kState === 'ready' && earth4kDayTex && earth4kCloudTex) {
      onReady(earth4kDayTex, earth4kCloudTex);
      return;
    }
    earth4kCallbacks.push(onReady);
    if (earth4kState === 'loading') return;
    earth4kState = 'loading';

    let done = 0;
    const finishOne = () => {
      done += 1;
      if (done < 2 || disposed) return;
      earth4kState = 'ready';
      const cbs = earth4kCallbacks.splice(0);
      for (let i = 0; i < cbs.length; i++) cbs[i](earth4kDayTex, earth4kCloudTex);
      dirtyRender = true;
    };

    const loadOne = (fileName, assign) => {
      const t = bgTexLoader.load(TEXTURE_BASE + fileName + TEX_VER, loaded => {
        loaded.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
        assign(loaded);
        finishOne();
      }, undefined, () => {
        earth4kState = 'idle';
      });
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.ClampToEdgeWrapping;
    };

    loadOne('earth_day_4k.jpg', t => { earth4kDayTex = t; });
    loadOne('earth_clouds_4k.jpg', t => { earth4kCloudTex = t; });
  }

  /* ---------- 星空穹顶 + 远景立体星尘 ---------- */
  const skyTex = getTex('stars_milky_way.jpg', true);
  const skyMat = new THREE.MeshBasicMaterial({
    map: skyTex,
    side: THREE.BackSide,
    transparent: true,
    opacity: 0.25,
    depthWrite: false
  });
  whenTexReady('stars_milky_way.jpg', () => {
    skyMat.opacity = 0.85;
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(950, 48, 32), skyMat);
  skyDome.rotation.x = 0.46;
  skyGroup.add(skyDome);

  const starCount = isMobile ? 900 : 1800;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  let starSeed = 20261201;
  const starRnd = () => {
    starSeed = (starSeed * 1103515245 + 12345) % 2147483648;
    return starSeed / 2147483648;
  };
  for (let i = 0; i < starCount; i++) {
    const r = 480 + starRnd() * 340;
    const th = starRnd() * Math.PI * 2;
    const ph = Math.acos(2 * starRnd() - 1);
    starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    starPos[i * 3 + 1] = r * Math.cos(ph);
    starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    const tint = 0.72 + starRnd() * 0.28;
    starCol[i * 3] = tint;
    starCol[i * 3 + 1] = tint;
    starCol[i * 3 + 2] = Math.min(1, tint + (starRnd() > 0.7 ? 0.12 : 0));
  }
  const starGeom = new THREE.BufferGeometry();
  starGeom.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeom.setAttribute('color', new THREE.BufferAttribute(starCol, 3));
  skyGroup.add(new THREE.Points(starGeom, new THREE.PointsMaterial({
    size: 1.5,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.75,
    depthWrite: false
  })));

  /* ---------- 共享球体几何 & 透明点击热区材质 ---------- */
  const bodyTexFile = {
    mercury: 'mercury.jpg',
    venus: 'venus_surface.jpg',
    mars: 'mars.jpg',
    jupiter: 'jupiter.jpg',
    saturn: 'saturn.jpg',
    uranus: 'uranus.jpg',
    neptune: 'neptune.jpg',
    ceres: 'ceres.jpg',
    pluto: 'pluto.jpg',
    moon: 'moon.jpg',
    charon: 'charon.jpg',
    io: 'io.jpg',
    europa: 'europa.jpg',
    ganymede: 'ganymede.jpg',
    callisto: 'callisto.jpg',
    enceladus: 'enceladus.jpg',
    triton: 'triton.jpg',
    phobos: 'phobos.jpg'
  };

  const sharedGeomHi = new THREE.SphereGeometry(1, 64, 48);
  const sharedGeomMid = new THREE.SphereGeometry(1, 36, 24);
  const sharedGeomLo = new THREE.SphereGeometry(1, 20, 14);
  const sharedRingGeom = createSaturnRingGeometry(1.26, 2.38, 128);
  const sharedThinRingGeom = new THREE.RingGeometry(1.46, 1.58, 96);
  sharedThinRingGeom.rotateX(-Math.PI / 2);
  [sharedGeomHi, sharedGeomMid, sharedGeomLo, sharedRingGeom, sharedThinRingGeom].forEach(g => {
    g.userData.shared = true;
  });

  const colliderMat = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    colorWrite: false
  });
  colliderMat.userData.shared = true;

  function createPlanetRig(key, radius, meta, highDetail) {
    const group = new THREE.Group();
    const tiltRad = ((PLANET_TILT_DEG[key] || 0) * Math.PI) / 180;
    const tiltGroup = new THREE.Group();
    tiltGroup.rotation.z = tiltRad;
    group.add(tiltGroup);

    const spinGroup = new THREE.Group();
    tiltGroup.add(spinGroup);

    const colliderMesh = new THREE.Mesh(sharedGeomLo, colliderMat);
    colliderMesh.scale.setScalar(radius * 2.0);
    group.add(colliderMesh);

    const geom = highDetail ? sharedGeomHi : sharedGeomMid;
    const rig = {
      key,
      radius,
      baseRadius: radius,
      group,
      tiltGroup,
      spinGroup,
      hitMesh: null,
      colliderMesh,
      cloudMesh: null,
      ringMesh: null,
      updateSunDir: null,
      setVisualRadius: nextR => {
        const safeR = Math.max(0.005, nextR);
        rig.radius = safeR;
        tiltGroup.scale.setScalar(safeR / rig.baseRadius);
      },
      spinSpeed: PLANET_SPIN_SPEED[key] || 0.16
    };

    if (key === 'earth') {
      const earthUniformHooks = [];
      const dayTex = getTex('earth_day.jpg', true);
      const nightTex = getTex('earth_night.jpg', true);
      const specTex = getTex('earth_specular.jpg', false);
      const cloudTex = getTex('earth_clouds.jpg', true);

      const surfaceMat = createEarthSurfaceMaterial(dayTex, nightTex, specTex);
      const surfaceMesh = new THREE.Mesh(geom, surfaceMat);
      surfaceMesh.scale.setScalar(radius);
      spinGroup.add(surfaceMesh);
      rig.hitMesh = surfaceMesh;
      earthUniformHooks.push(dir => surfaceMat.uniforms.uSunDir.value.copy(dir));

      const cloudMat = createEarthCloudMaterial(cloudTex);
      const cloudMesh = new THREE.Mesh(geom, cloudMat);
      cloudMesh.scale.setScalar(radius * 1.015);
      tiltGroup.add(cloudMesh);
      rig.cloudMesh = cloudMesh;
      earthUniformHooks.push(dir => cloudMat.uniforms.uSunDir.value.copy(dir));

      let readyCount = 0;
      const markReady = () => {
        readyCount += 1;
        if (readyCount >= 3) surfaceMat.uniforms.uHasMaps.value = 1;
      };
      whenTexReady('earth_day.jpg', markReady);
      whenTexReady('earth_night.jpg', markReady);
      whenTexReady('earth_specular.jpg', markReady);
      whenTexReady('earth_clouds.jpg', () => {
        cloudMat.uniforms.uReady.value = 1;
      });

      if (highDetail && !isMobile) {
        requestEarth4K((tex4kDay, tex4kCloud) => {
          if (disposed || focusRig !== rig) return;
          surfaceMat.uniforms.uDayMap.value = tex4kDay;
          surfaceMat.uniforms.uHasMaps.value = 1;
          cloudMat.uniforms.uCloudMap.value = tex4kCloud;
          cloudMat.uniforms.uReady.value = 1;
          dirtyRender = true;
        });
      }

      const atmoMat = createAtmosphereMaterial(ATMOSPHERE_STYLE.earth);
      const atmoMesh = new THREE.Mesh(geom, atmoMat);
      atmoMesh.scale.setScalar(radius * 1.032);
      tiltGroup.add(atmoMesh);
      earthUniformHooks.push(dir => atmoMat.uniforms.uSunDir.value.copy(dir));

      rig.updateSunDir = dir => {
        for (let i = 0; i < earthUniformHooks.length; i++) earthUniformHooks[i](dir);
      };
    } else if (key === 'venus') {
      const surfTex = getTex('venus_surface.jpg', true);
      const atmoTex = getTex('venus_atmosphere.jpg', true);
      const surfMat = new THREE.MeshStandardMaterial({ map: surfTex, roughness: 0.88, metalness: 0.04 });
      const surfMesh = new THREE.Mesh(geom, surfMat);
      surfMesh.scale.setScalar(radius);
      spinGroup.add(surfMesh);
      rig.hitMesh = surfMesh;

      const cloudMesh = new THREE.Mesh(
        geom,
        new THREE.MeshStandardMaterial({
          map: atmoTex,
          transparent: true,
          opacity: 0.72,
          roughness: 0.75,
          metalness: 0.02
        })
      );
      cloudMesh.scale.setScalar(radius * 1.022);
      tiltGroup.add(cloudMesh);
      rig.cloudMesh = cloudMesh;

      const atmoMat = createAtmosphereMaterial(ATMOSPHERE_STYLE.venus);
      const atmoMesh = new THREE.Mesh(geom, atmoMat);
      atmoMesh.scale.setScalar(radius * 1.04);
      tiltGroup.add(atmoMesh);
      rig.updateSunDir = dir => atmoMat.uniforms.uSunDir.value.copy(dir);
    } else {
      let mat;
      if (bodyTexFile[key]) {
        const tex = getTex(bodyTexFile[key], true);
        mat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: key === 'jupiter' || key === 'saturn' || key === 'uranus' || key === 'neptune' ? 0.76 : 0.90,
          metalness: 0.03
        });
      } else {
        const proc = createSphericalProceduralMaps('rocky', meta?.c1 || '#d8cfc6', meta?.c2 || '#5e5348', key, !highDetail);
        mat = new THREE.MeshStandardMaterial({
          map: proc.map,
          bumpMap: proc.bumpMap,
          bumpScale: proc.bumpScale,
          roughness: 0.90,
          metalness: 0.03
        });
      }

      const mesh = new THREE.Mesh(geom, mat);
      mesh.scale.setScalar(radius);
      spinGroup.add(mesh);
      rig.hitMesh = mesh;

      if (ATMOSPHERE_STYLE[key]) {
        const atmoMat = createAtmosphereMaterial(ATMOSPHERE_STYLE[key]);
        const atmoMesh = new THREE.Mesh(geom, atmoMat);
        atmoMesh.scale.setScalar(radius * 1.03);
        tiltGroup.add(atmoMesh);
        rig.updateSunDir = dir => atmoMat.uniforms.uSunDir.value.copy(dir);
      }

      if (key === 'saturn') {
        const ringTex = getTex('saturn_ring.png', true);
        const ringMat = createSaturnRingMaterial(ringTex);
        ringMat.uniforms.uPlanetRadius.value = radius;
        whenTexReady('saturn_ring.png', () => {
          ringMat.uniforms.uReady.value = 1;
        });
        const ringMesh = new THREE.Mesh(sharedRingGeom, ringMat);
        ringMesh.scale.setScalar(radius);
        tiltGroup.add(ringMesh);
        rig.ringMesh = ringMesh;
        const prevUpdate = rig.updateSunDir;
        rig.updateSunDir = (dir, worldPos) => {
          if (prevUpdate) prevUpdate(dir, worldPos);
          ringMat.uniforms.uSunDir.value.copy(dir);
          if (worldPos) ringMat.uniforms.uPlanetPos.value.copy(worldPos);
        };
        rig.setVisualRadius = nextR => {
          const safeR = Math.max(0.005, nextR);
          rig.radius = safeR;
          tiltGroup.scale.setScalar(safeR / rig.baseRadius);
          ringMat.uniforms.uPlanetRadius.value = safeR;
        };
      } else if (key === 'uranus') {
        const thinMat = new THREE.MeshBasicMaterial({
          color: 0xa6eef0,
          transparent: true,
          opacity: 0.36,
          side: THREE.DoubleSide,
          depthWrite: false
        });
        const thinMesh = new THREE.Mesh(sharedThinRingGeom, thinMat);
        thinMesh.scale.setScalar(radius);
        tiltGroup.add(thinMesh);
      }
    }

    return rig;
  }

  function moonProceduralKind(key) {
    if (key === 'titan') return 'titan';
    if (key === 'mimas') return 'mimas';
    if (key === 'miranda') return 'miranda';
    if (key === 'ariel' || key === 'dione' || key === 'rhea' || key === 'titania') return 'ice';
    return 'rocky';
  }

  function createMoonRig(moon, radius, highDetail = false) {
    const group = new THREE.Group();
    const spinGroup = new THREE.Group();
    group.add(spinGroup);

    let mat;
    if (bodyTexFile[moon.k]) {
      const tex = getTex(bodyTexFile[moon.k], true);
      mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: moon.k === 'enceladus' || moon.k === 'europa' ? 0.68 : 0.91,
        metalness: 0.02
      });
    } else {
      const kind = moonProceduralKind(moon.k);
      const proc = createSphericalProceduralMaps(kind, moon.c1, moon.c2, moon.k, !highDetail);
      mat = new THREE.MeshStandardMaterial({
        map: proc.map,
        bumpMap: proc.bumpMap,
        bumpScale: highDetail ? proc.bumpScale * 1.2 : proc.bumpScale,
        roughness: kind === 'titan' ? 0.72 : (kind === 'ice' ? 0.78 : 0.92),
        metalness: 0.02
      });
    }

    const isIrregular = highDetail && (moon.k === 'phobos' || moon.k === 'deimos' || moon.k === 'proteus');
    const geom = isIrregular
      ? createIrregularMoonGeometry(moon.k)
      : (highDetail ? (isMobile ? sharedGeomMid : sharedGeomHi) : sharedGeomLo);

    const mesh = new THREE.Mesh(geom, mat);
    mesh.scale.setScalar(radius);
    spinGroup.add(mesh);

    let updateSunDir = null;
    if (highDetail && moon.k === 'titan') {
      const atmoMat = createAtmosphereMaterial(ATMOSPHERE_STYLE.titan);
      const atmoMesh = new THREE.Mesh(isMobile ? sharedGeomMid : sharedGeomHi, atmoMat);
      atmoMesh.scale.setScalar(radius * 1.07);
      group.add(atmoMesh);
      updateSunDir = dir => atmoMat.uniforms.uSunDir.value.copy(dir);
    }

    let colliderMesh = null;
    if (highDetail) {
      colliderMesh = new THREE.Mesh(sharedGeomLo, colliderMat);
      colliderMesh.scale.setScalar(radius * 3.0);
      group.add(colliderMesh);
    }

    return {
      moon,
      group,
      spinGroup,
      mesh,
      colliderMesh,
      radius,
      baseRadius: radius,
      updateSunDir,
      setVisualRadius: nextR => {
        const safeR = Math.max(0.003, nextR);
        mesh.scale.setScalar(safeR);
      }
    };
  }

  /* ---------- 太阳中心（光球 Shader + 日珥壳 + 双层日冕辉光） ---------- */
  const sunGroup = new THREE.Group();
  solarGroup.add(sunGroup);

  const sunTex = getTex('sun.jpg', true);
  const sunSurfaceMat = createSunSurfaceMaterial(sunTex);
  whenTexReady('sun.jpg', () => {
    sunSurfaceMat.uniforms.uReady.value = 1;
  });
  const sunMesh = new THREE.Mesh(sharedGeomHi, sunSurfaceMat);
  sunGroup.add(sunMesh);

  const sunCoronaMat = createSunCoronaShellMaterial();
  const sunCoronaShell = new THREE.Mesh(sharedGeomMid, sunCoronaMat);
  sunGroup.add(sunCoronaShell);

  const glowTex = createSolarGlowTexture();
  const sunGlowInner = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffe484,
    transparent: true,
    opacity: 0.78,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  sunGroup.add(sunGlowInner);

  const sunGlowOuter = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xffa638,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  }));
  sunGroup.add(sunGlowOuter);

  const sunCollider = new THREE.Mesh(sharedGeomLo, colliderMat);
  sunGroup.add(sunCollider);

  let currentSunRadius = 1.85;

  const solarOrbitsGroup = new THREE.Group();
  solarGroup.add(solarOrbitsGroup);

  const solarBodies = [];
  const solarMoons = [];
  const planetRigByKey = new Map();

  host.PLANETS.forEach(p => {
    const rig = createPlanetRig(p.k, SOLAR_RADII[p.k] || 0.5, p, false);
    rig.meta = p;
    rig.type = 'planet';
    solarGroup.add(rig.group);
    solarBodies.push(rig);
    planetRigByKey.set(p.k, rig);
  });

  host.DWARF_PLANETS.forEach(d => {
    const rig = createPlanetRig(d.k, SOLAR_RADII[d.k] || 0.3, d, false);
    rig.meta = d;
    rig.type = 'dwarf';
    solarGroup.add(rig.group);
    solarBodies.push(rig);
    planetRigByKey.set(d.k, rig);
  });

  host.MOONS.forEach(m => {
    const mRig = createMoonRig(m, Math.max(0.075, m.sz * 0.048), false);
    solarGroup.add(mRig.group);
    solarMoons.push(mRig);
  });

  const beltGroup = new THREE.Group();
  solarGroup.add(beltGroup);
  let beltDustAst = null;
  let beltDustKui = null;

  function rad3D(au) {
    const scale = host.SCALES[host.getScaleKey()] || host.SCALES.compress;
    return RM3D * Math.max(0, scale.f(au));
  }

  /* ---------- 旅行者 1/2 号 3D 探测器实体模型 + 轨迹 ---------- */
  function buildProbeVisual(pr) {
    const color = new THREE.Color(pr.c);
    const pastGeom = new THREE.BufferGeometry();
    const pastLine = new THREE.Line(pastGeom, new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.92 }));
    solarGroup.add(pastLine);

    const futureGeom = new THREE.BufferGeometry();
    const futureLine = new THREE.Line(futureGeom, new THREE.LineDashedMaterial({
      color,
      transparent: true,
      opacity: 0.34,
      dashSize: 0.55,
      gapSize: 0.45
    }));
    solarGroup.add(futureLine);

    const nodeGroup = new THREE.Group();
    const { modelGroup, dishMesh, locRing } = createVoyagerProbeModel(pr.c);
    nodeGroup.add(modelGroup);

    const haloMat = new THREE.SpriteMaterial({
      map: glowTex,
      color,
      transparent: true,
      opacity: 0.52,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.85, 1.85, 1);
    nodeGroup.add(halo);

    const colliderMesh = new THREE.Mesh(sharedGeomLo, colliderMat);
    colliderMesh.scale.setScalar(1.3);
    nodeGroup.add(colliderMesh);

    solarGroup.add(nodeGroup);

    return { pr, pastLine, futureLine, nodeGroup, modelGroup, dishMesh, locRing, halo, haloMat, colliderMesh };
  }

  const probeVisuals = [buildProbeVisual(host.V1), buildProbeVisual(host.V2)];

  function applySolarScaleMetrics() {
    const scaleKey = host.getScaleKey();
    const radiusTable = scaleKey === 'linear' ? LINEAR_RADII : (scaleKey === 'log' ? LOG_RADII : SOLAR_RADII);
    currentSunRadius = SUN_RADII_BY_SCALE[scaleKey] || 1.85;

    sunMesh.scale.setScalar(currentSunRadius);
    sunCoronaShell.scale.setScalar(currentSunRadius * 1.15);
    sunGlowInner.scale.set(currentSunRadius * 3.8, currentSunRadius * 3.8, 1);
    sunGlowOuter.scale.set(currentSunRadius * 6.6, currentSunRadius * 6.6, 1);
    sunCollider.scale.setScalar(currentSunRadius * 1.02);

    solarBodies.forEach(rig => {
      const nextR = radiusTable[rig.key] || SOLAR_RADII[rig.key] || 0.4;
      rig.setVisualRadius(nextR);
    });

    solarMoons.forEach(mRig => {
      const hostRig = planetRigByKey.get(mRig.moon.host);
      if (scaleKey === 'linear' && hostRig) {
        mRig.setVisualRadius(Math.min(mRig.baseRadius, hostRig.radius * 0.22));
      } else if (scaleKey === 'log' && hostRig) {
        mRig.setVisualRadius(Math.min(mRig.baseRadius, hostRig.radius * 0.25));
      } else {
        mRig.setVisualRadius(mRig.baseRadius);
      }
    });

    const probeScale = scaleKey === 'linear' ? 0.55 : 1.15;
    probeVisuals.forEach(pv => {
      pv.modelGroup.scale.setScalar(probeScale);
    });
  }

  function rebuildSolarOrbitsAndBelts() {
    while (solarOrbitsGroup.children.length) {
      const child = solarOrbitsGroup.children.pop();
      child.geometry?.dispose?.();
      child.material?.dispose?.();
    }
    while (beltGroup.children.length) {
      const child = beltGroup.children.pop();
      child.geometry?.dispose?.();
      child.material?.dispose?.();
    }

    const scaleKey = host.getScaleKey();
    [1, 5, 10, 30, 50, 94, 121].forEach(au => {
      const r = rad3D(au);
      if (r < 0.12) return;
      const isHp = au === 121;
      const isTs = au === 94;
      solarOrbitsGroup.add(createCircleLine(
        r,
        isHp ? 0xd6dde6 : 0x7c8692,
        isHp ? 0.52 : (isTs ? 0.24 : 0.14),
        112,
        isHp || isTs
      ));
    });

    host.PLANETS.forEach(p => {
      const pts = [];
      const N = 96;
      for (let i = 0; i <= N; i++) {
        const ang = (i / N) * 360;
        const r = p.a * (1 - p.e * p.e) / (1 + p.e * Math.cos((ang - p.w) * D2R));
        pts.push(dirVec3D(rad3D(r), ang, 0));
      }
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      solarOrbitsGroup.add(new THREE.Line(geom, new THREE.LineBasicMaterial({
        color: p.k === 'earth' ? 0x6cb8ff : 0xf2f2f0,
        transparent: true,
        opacity: p.k === 'earth' ? 0.34 : 0.16
      })));
    });

    host.DWARF_PLANETS.forEach(d => {
      const pts = [];
      const omRad = d.om * D2R;
      const incRad = d.inc * D2R;
      const cosOm = Math.cos(omRad), sinOm = Math.sin(omRad);
      const cosInc = Math.cos(incRad), sinInc = Math.sin(incRad);
      for (let i = 0; i <= 96; i++) {
        const nu = (i / 96) * Math.PI * 2;
        const r = d.a * (1 - d.e * d.e) / (1 + d.e * Math.cos(nu));
        const u = (d.w - d.om) * D2R + nu;
        const cosU = Math.cos(u), sinU = Math.sin(u);
        const ux = cosOm * cosU - sinOm * sinU * cosInc;
        const uy = sinOm * cosU + cosOm * sinU * cosInc;
        const uz = sinU * sinInc;
        const rr = rad3D(r);
        pts.push(new THREE.Vector3(rr * ux, rr * uz, -rr * uy));
      }
      const geom = new THREE.BufferGeometry().setFromPoints(pts);
      const line = new THREE.Line(geom, new THREE.LineDashedMaterial({
        color: 0xc2b6a4,
        transparent: true,
        opacity: 0.28,
        dashSize: 0.55,
        gapSize: 0.45
      }));
      line.computeLineDistances();
      solarOrbitsGroup.add(line);
    });

    const buildBeltPoints = (list, colorHex, size, opacity) => {
      const arr = new Float32Array(list.length * 3);
      for (let i = 0; i < list.length; i++) {
        const pt = list[i];
        const v = dirVec3D(rad3D(pt.r), pt.lam, pt.bet);
        arr[i * 3] = v.x;
        arr[i * 3 + 1] = v.y;
        arr[i * 3 + 2] = v.z;
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const p = new THREE.Points(g, new THREE.PointsMaterial({
        color: colorHex,
        size,
        sizeAttenuation: true,
        transparent: true,
        opacity,
        depthWrite: false
      }));
      beltGroup.add(p);
      return p;
    };
    beltDustAst = buildBeltPoints(host.BELT_PTS.ast, 0xcac2b4, scaleKey === 'linear' ? 0.08 : 0.24, 0.48);
    beltDustKui = buildBeltPoints(host.BELT_PTS.kui, 0xa8bbd2, 0.26, 0.44);
  }

  function sampleProbeTrackPoints(pr, tStart, tEnd) {
    if (tEnd <= tStart) return [];
    const bounds = pr.legs.map(l => l.t);
    const tPost = Math.min(host.T_MAX, pr.lastLeg.t + 16 * host.YEAR_MS);
    if (tPost > pr.lastLeg.t) bounds.push(tPost);
    bounds.push(host.T_MAX);

    const pts = [];
    let lastT = null;
    const pushPoint = tt => {
      if (lastT !== null && Math.abs(tt - lastT) < 1000) return;
      lastT = tt;
      const pos = host.probePos3D(pr, tt);
      pts.push(dirVec3D(rad3D(pos.r), pos.lam, pos.bet));
    };
    for (let s = 0; s < bounds.length - 1; s++) {
      const a = Math.max(tStart, bounds[s]);
      const b = Math.min(tEnd, bounds[s + 1]);
      if (b <= a) continue;
      const steps = bounds[s + 1] <= pr.lastLeg.t ? 20 : 18;
      for (let k = 0; k <= steps; k++) pushPoint(a + ((b - a) * k) / steps);
    }
    return pts;
  }

  /* ---------- 行星系聚焦舞台（近景高清球体 + 卫星倾斜轨 + 可点击放大观察） ---------- */
  let focusRig = null;
  let focusMoons = [];
  let focusOrbitLines = [];
  let focusBodyMeta = null;

  function computeFocusMoonLayouts(focusKey, moons, meta, hostRadius) {
    const rangeMap = {
      earth: { minR: hostRadius * 2.05, maxR: 8.4 },
      mars: { minR: hostRadius * 1.95, maxR: 8.6 },
      pluto: { minR: hostRadius * 2.1, maxR: 8.0 },
      neptune: { minR: hostRadius * 2.15, maxR: 10.8 },
      jupiter: { minR: hostRadius * 2.1, maxR: 14.8 },
      uranus: { minR: hostRadius * 2.3, maxR: 15.0 },
      saturn: { minR: hostRadius * 2.85, maxR: 16.2 }
    };
    const range = rangeMap[focusKey] || { minR: hostRadius * 2.1, maxR: 12.0 };
    const sorted = moons
      .slice()
      .sort((a, b) => a.aKm - b.aKm)
      .map(m => ({
        moon: m,
        mRad: Math.max(0.18, Math.min(0.42, 0.16 + Math.pow(Math.min(5300, m.dia) / 5300, 0.55) * 0.24)),
        orbR: range.minR
      }));

    if (!sorted.length) return [];
    if (sorted.length === 1) {
      const only = sorted[0];
      const u = Math.max(0.02, Math.min(1, only.moon.aKm / (meta.maxKm || only.moon.aKm || 1)));
      only.orbR = range.minR + Math.pow(u, 0.52) * (range.maxR - range.minR);
      return sorted;
    }

    const minLog = Math.log(Math.max(1, sorted[0].moon.aKm));
    const maxLog = Math.log(Math.max(sorted[0].moon.aKm + 1, sorted[sorted.length - 1].moon.aKm));
    const logSpan = Math.max(1e-6, maxLog - minLog);
    for (let i = 0; i < sorted.length; i++) {
      const item = sorted[i];
      const t = (Math.log(Math.max(1, item.moon.aKm)) - minLog) / logSpan;
      item.orbR = range.minR + t * (range.maxR - range.minR);
      if (i > 0) {
        const prev = sorted[i - 1];
        const minGap = Math.max(0.95, (prev.mRad + item.mRad) * 2.4);
        if (item.orbR - prev.orbR < minGap) {
          item.orbR = prev.orbR + minGap;
        }
      }
    }
    return sorted;
  }

  function clearFocusStage() {
    focusGroup.traverse(obj => {
      if (obj.geometry && !obj.geometry.userData?.shared) {
        obj.geometry.dispose?.();
      }
      if (obj.material && !obj.material.userData?.shared) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose?.());
        else obj.material.dispose?.();
      }
    });
    while (focusGroup.children.length) {
      focusGroup.remove(focusGroup.children[0]);
    }
    focusRig = null;
    focusMoons = [];
    focusOrbitLines = [];
    focusBodyMeta = null;
  }

  function buildFocusStage(focusKey) {
    clearFocusStage();
    if (focusKey === 'solar') return;
    const meta = host.SYSTEM_META[focusKey];
    const body = host.findHostBody(focusKey);
    if (!meta || !body) return;
    focusBodyMeta = Object.assign({ hostKey: focusKey }, meta);

    const radius = FOCUS_RADII[focusKey] || 2.6;
    focusRig = createPlanetRig(focusKey, radius, body, true);
    focusRig.meta = body;
    focusRig.type = host.findPlanet(focusKey) ? 'planet' : 'dwarf';
    focusGroup.add(focusRig.group);

    const moons = host.getMoonsOf(focusKey);
    const layouts = computeFocusMoonLayouts(focusKey, moons, focusBodyMeta, radius);
    const tiltRad = ((PLANET_TILT_DEG[focusKey] || 0) * Math.PI) / 180;
    layouts.forEach(({ moon: m, orbR, mRad }) => {
      const mRig = createMoonRig(m, mRad, true);

      const orbitGroup = new THREE.Group();
      const tiltDeg = focusKey === 'uranus' ? 97.8 : (focusKey === 'saturn' ? 26.7 : (m.retro ? 23 : 5));
      orbitGroup.rotation.z = (tiltDeg * Math.PI) / 180;
      if (focusKey === 'uranus' && Math.abs(tiltRad) > 1) orbitGroup.rotation.z = tiltRad;

      const orbitLine = createCircleLine(
        orbR,
        m.retro ? 0xff705c : (m.highlight ? 0xf2f2f0 : 0x8d959e),
        m.retro ? 0.58 : (m.highlight ? 0.34 : 0.20),
        96,
        Boolean(m.retro)
      );
      orbitGroup.add(orbitLine);
      orbitGroup.add(mRig.group);
      focusGroup.add(orbitGroup);

      focusOrbitLines.push(orbitLine);
      focusMoons.push({ rig: mRig, orbitGroup, orbR, moon: m });
    });
  }

  /* ---------- 轨道相机、目标锁定与交互状态 ---------- */
  const camSpherical = {
    yaw: -0.62,
    pitch: 0.62,
    dist: 68,
    targetYaw: -0.62,
    targetPitch: 0.62,
    targetDist: 68,
    focusTarget: new THREE.Vector3(),
    targetFocus: new THREE.Vector3()
  };

  let lockedTarget = null; // { scope: 'solar'|'focus', kind: 'planet'|'dwarf'|'moon'|'probe', key, meta, rig?, fm?, pv?, mRig? }
  const tmpWorldPos = new THREE.Vector3();

  function defaultCameraForFocus(focusKey) {
    if (focusKey === 'solar') {
      const sk = host.getScaleKey();
      return {
        yaw: -0.58,
        pitch: 0.58,
        dist: sk === 'linear' ? 48 : 64,
        minDist: sk === 'linear' ? 0.24 : 2.8,
        maxDist: 165
      };
    }
    const r = FOCUS_RADII[focusKey] || 2.6;
    const initDistMap = {
      earth: 17.5,
      mars: 18.0,
      pluto: 16.5,
      neptune: 22.8,
      uranus: 34.5,
      jupiter: 30.0,
      saturn: 32.0
    };
    const initDist = initDistMap[focusKey] || 20.0;
    const minDist = focusKey === 'saturn' ? r * 1.65 : r * 1.38;
    return { yaw: -0.75, pitch: 0.38, dist: initDist, minDist, maxDist: 68 };
  }

  let currentBounds = defaultCameraForFocus('solar');
  let lastFocusKey = '';

  function updateLockedFocusPosition() {
    if (!lockedTarget) return;
    if (lockedTarget.scope === 'focus') {
      if (host.getFocusSystem() === 'solar' || !lockedTarget.fm) {
        lockedTarget = null;
        return;
      }
      focusGroup.updateMatrixWorld(false);
      lockedTarget.fm.rig.group.getWorldPosition(tmpWorldPos);
      camSpherical.targetFocus.copy(tmpWorldPos);
      return;
    }
    if (host.getFocusSystem() !== 'solar') {
      lockedTarget = null;
      return;
    }
    if ((lockedTarget.kind === 'planet' || lockedTarget.kind === 'dwarf') && lockedTarget.rig) {
      camSpherical.targetFocus.copy(lockedTarget.rig.group.position);
    } else if (lockedTarget.kind === 'probe' && lockedTarget.pv) {
      camSpherical.targetFocus.copy(lockedTarget.pv.nodeGroup.position);
    } else if (lockedTarget.kind === 'moon' && lockedTarget.mRig) {
      camSpherical.targetFocus.copy(lockedTarget.mRig.group.position);
    }
  }

  function lockOnTarget(target, closer = false) {
    if (!target) return false;
    lockedTarget = target;
    const scaleKey = host.getScaleKey();

    if (target.scope === 'focus' && target.fm) {
      const mRad = target.fm.rig.radius;
      const minD = Math.max(0.28, mRad * 1.52);
      const comfortD = closer ? Math.max(minD * 1.15, mRad * 2.45) : Math.max(0.88, mRad * 3.5);
      currentBounds = {
        yaw: camSpherical.targetYaw,
        pitch: camSpherical.targetPitch,
        dist: comfortD,
        minDist: minD,
        maxDist: 68
      };
      camSpherical.targetDist = comfortD;
      updateLockedFocusPosition();
      dirtyRender = true;
      return true;
    }

    if (target.scope === 'solar') {
      if ((target.kind === 'planet' || target.kind === 'dwarf') && target.rig) {
        const r = target.rig.radius;
        const minD = Math.max(0.032, r * (target.key === 'saturn' ? 1.85 : 1.42));
        const comfortD = Math.max(minD * 1.2, r * (target.key === 'saturn' ? 5.2 : 4.5));
        currentBounds = {
          yaw: camSpherical.targetYaw,
          pitch: camSpherical.targetPitch,
          dist: comfortD,
          minDist: minD,
          maxDist: 165
        };
        camSpherical.targetDist = comfortD;
      } else if (target.kind === 'probe' && target.pv) {
        const probeMin = scaleKey === 'linear' ? 0.36 : 0.72;
        const comfortD = scaleKey === 'linear' ? 1.45 : 3.0;
        currentBounds = {
          yaw: camSpherical.targetYaw,
          pitch: camSpherical.targetPitch,
          dist: comfortD,
          minDist: probeMin,
          maxDist: 165
        };
        camSpherical.targetDist = comfortD;
      } else if (target.kind === 'moon' && target.mRig) {
        const r = target.mRig.radius;
        const minD = Math.max(0.04, r * 1.6);
        const comfortD = Math.max(0.16, r * 5.0);
        currentBounds = {
          yaw: camSpherical.targetYaw,
          pitch: camSpherical.targetPitch,
          dist: comfortD,
          minDist: minD,
          maxDist: 165
        };
        camSpherical.targetDist = comfortD;
      }
      updateLockedFocusPosition();
      dirtyRender = true;
      return true;
    }
    return false;
  }

  function unlockTarget(resetDist = true) {
    lockedTarget = null;
    const focusKey = host.getFocusSystem();
    currentBounds = defaultCameraForFocus(focusKey);
    camSpherical.targetFocus.set(0, 0, 0);
    if (resetDist) {
      camSpherical.targetDist = currentBounds.dist;
    } else {
      camSpherical.targetDist = Math.max(currentBounds.minDist, Math.min(currentBounds.maxDist, camSpherical.targetDist));
    }
    dirtyRender = true;
  }

  function resetCamera(immediate = false) {
    const focusKey = host.getFocusSystem();
    lockedTarget = null;
    currentBounds = defaultCameraForFocus(focusKey);
    camSpherical.targetYaw = currentBounds.yaw;
    camSpherical.targetPitch = currentBounds.pitch;
    camSpherical.targetDist = currentBounds.dist;
    camSpherical.targetFocus.set(0, 0, 0);
    if (immediate) {
      camSpherical.yaw = currentBounds.yaw;
      camSpherical.pitch = currentBounds.pitch;
      camSpherical.dist = currentBounds.dist;
      camSpherical.focusTarget.set(0, 0, 0);
    }
    dirtyRender = true;
  }

  function zoomStep(mult) {
    const next = camSpherical.targetDist / mult;
    camSpherical.targetDist = Math.max(currentBounds.minDist, Math.min(currentBounds.maxDist, next));
    dirtyRender = true;
  }

  function lockTargetByKey(scope, kind, key) {
    if (scope === 'focus') {
      if (host.getFocusSystem() === 'solar') return false;
      const fm = focusMoons.find(item => item.moon.k === key);
      if (!fm) return false;
      return lockOnTarget({ scope: 'focus', kind: 'moon', key, meta: fm.moon, fm });
    }
    if (scope === 'solar') {
      if (host.getFocusSystem() !== 'solar') return false;
      if (kind === 'planet' || kind === 'dwarf') {
        const rig = planetRigByKey.get(key);
        if (!rig) return false;
        return lockOnTarget({ scope: 'solar', kind: rig.type, key, meta: rig.meta, rig });
      }
      if (kind === 'probe') {
        const pv = probeVisuals.find(item => item.pr.id === key);
        if (!pv) return false;
        if (host.setActiveProbe) host.setActiveProbe(key);
        return lockOnTarget({ scope: 'solar', kind: 'probe', key, meta: pv.pr, pv });
      }
      if (kind === 'moon') {
        const mRig = solarMoons.find(item => item.moon.k === key);
        if (!mRig) return false;
        return lockOnTarget({ scope: 'solar', kind: 'moon', key, meta: mRig.moon, mRig });
      }
    }
    return false;
  }

  /* ---------- 太阳系状态同步 ---------- */
  function syncSceneData() {
    const focusKey = host.getFocusSystem();
    const showMoons = host.getShowMoons();
    const t = host.getTime();
    const activeProbe = host.getActiveProbeId();
    const scaleKey = host.getScaleKey();

    const isSolar = focusKey === 'solar';
    solarGroup.visible = isSolar;
    focusGroup.visible = !isSolar;
    solarPointLight.visible = isSolar;
    focusSunLight.visible = !isSolar;
    focusFillLight.visible = !isSolar;
    ambientLight.intensity = isSolar ? 0.16 : 0.28;

    if (focusKey !== lastFocusKey) {
      lastFocusKey = focusKey;
      lockedTarget = null;
      buildFocusStage(focusKey);
      resetCamera(false);
    }

    if (isSolar) {
      solarBodies.forEach(rig => {
        if (rig.type === 'planet') {
          const ps = host.planetState(rig.meta, t);
          const pos = dirVec3D(rad3D(ps.r), ps.lam, 0);
          rig.group.position.copy(pos);
          if (rig.updateSunDir) {
            const sunDir = pos.clone().negate().normalize();
            rig.updateSunDir(sunDir, pos);
          }
        } else {
          const ds = host.dwarfState3D(rig.meta, t);
          const pos = dirVec3D(rad3D(ds.r), ds.lam, ds.bet);
          rig.group.position.copy(pos);
          if (rig.updateSunDir) {
            const sunDir = pos.clone().negate().normalize();
            rig.updateSunDir(sunDir, pos);
          }
        }
      });

      const moonOrbitCountByHost = new Map();
      solarMoons.forEach(mRig => {
        mRig.group.visible = showMoons;
        if (!showMoons) return;
        const hostRig = planetRigByKey.get(mRig.moon.host);
        if (!hostRig) return;
        const idx = moonOrbitCountByHost.get(mRig.moon.host) || 0;
        moonOrbitCountByHost.set(mRig.moon.host, idx + 1);
        const ms = host.moonState(mRig.moon, t);
        const orbitR = scaleKey === 'linear'
          ? hostRig.radius * (1.55 + idx * 0.34)
          : (hostRig.radius || 0.5) * 1.48 + (mRig.moon.rPx - 9) * 0.045;
        const tilt = mRig.moon.host === 'uranus' ? 80 : (mRig.moon.retro ? 24 : 4);
        const offset = dirVec3D(orbitR, ms.ang, tilt * Math.sin(ms.ang * D2R));
        mRig.group.position.copy(hostRig.group.position).add(offset);
      });

      beltGroup.visible = showMoons;
      if (beltDustAst) beltDustAst.visible = showMoons;
      if (beltDustKui) beltDustKui.visible = showMoons;

      probeVisuals.forEach(pv => {
        const pr = pv.pr;
        const pos = host.probePos3D(pr, t);
        const pVec = dirVec3D(rad3D(pos.r), pos.lam, pos.bet);
        pv.nodeGroup.position.copy(pVec);
        pv.modelGroup.lookAt(0, 0, 0);

        const isSel = pr.id === activeProbe;
        const baseScale = scaleKey === 'linear' ? 0.55 : 1.15;
        pv.modelGroup.scale.setScalar(baseScale * (isSel ? 1.1 : 0.94));
        pv.locRing.material.opacity = isSel ? 0.62 : 0.28;
        pv.halo.scale.setScalar(scaleKey === 'linear' ? (isSel ? 1.3 : 0.9) : (isSel ? 2.2 : 1.5));
        pv.pastLine.material.opacity = isSel ? 0.98 : 0.65;

        const pastEnd = Math.max(pr.launch, Math.min(t, host.T_MAX));
        const pastPts = sampleProbeTrackPoints(pr, pr.launch, pastEnd);
        pv.pastLine.geometry.dispose();
        pv.pastLine.geometry = new THREE.BufferGeometry().setFromPoints(
          pastPts.length >= 2 ? pastPts : [pVec, pVec]
        );

        const futurePts = t < host.T_MAX ? sampleProbeTrackPoints(pr, Math.max(pr.launch, t), host.T_MAX) : [];
        pv.futureLine.geometry.dispose();
        pv.futureLine.geometry = new THREE.BufferGeometry().setFromPoints(
          futurePts.length >= 2 ? futurePts : [pVec, pVec]
        );
        if (futurePts.length >= 2) pv.futureLine.computeLineDistances();
      });
    } else if (focusRig) {
      const hostPlanet = host.findPlanet(focusKey);
      const st = hostPlanet ? host.planetState(hostPlanet, t) : host.dwarfState3D(host.findDwarf(focusKey), t);
      const worldDirFromSun = dirVec3D(1, st.lam, st.bet || 0).normalize();
      const sunDir = worldDirFromSun.negate();
      focusSunLight.position.copy(sunDir).multiplyScalar(120);
      focusFillLight.position.copy(sunDir).negate().add(new THREE.Vector3(0, 0.45, 0)).normalize().multiplyScalar(80);
      if (focusRig.updateSunDir) focusRig.updateSunDir(sunDir, focusRig.group.position);

      focusMoons.forEach(fm => {
        fm.rig.group.visible = showMoons;
        if (!showMoons) return;
        const ms = host.moonState(fm.moon, t);
        const aRad = ms.ang * D2R;
        fm.rig.group.position.set(fm.orbR * Math.cos(aRad), 0, -fm.orbR * Math.sin(aRad));
        fm.rig.group.lookAt(0, 0, 0);
        if (fm.rig.updateSunDir) fm.rig.updateSunDir(sunDir);
      });
      focusOrbitLines.forEach(line => { line.visible = showMoons; });
    }

    updateLockedFocusPosition();
    dirtyRender = true;
  }

  /* ---------- HUD DOM 投影标签管理与锁定导航条 ---------- */
  const labelPool = new Map();
  function ensureHudLabel(id, cls, text, onClick) {
    let el = labelPool.get(id);
    if (!el) {
      el = document.createElement('div');
      el.addEventListener('pointerdown', ev => ev.stopPropagation());
      el.addEventListener('click', ev => {
        ev.stopPropagation();
        if (typeof el._hudClick === 'function') el._hudClick(ev);
      });
      hudEl.appendChild(el);
      labelPool.set(id, el);
    }
    if (el.className !== cls) el.className = cls;
    if (el.textContent !== text) el.textContent = text;
    el._hudClick = onClick || null;
    return el;
  }

  let focusBannerEl = null;
  let lastMetaRenderKey = '';

  function updateMetaBanner(focusKey) {
    if (!focusBannerEl) {
      focusBannerEl = document.createElement('div');
      focusBannerEl.className = 'hud3d-meta';
      focusBannerEl.addEventListener('pointerdown', ev => ev.stopPropagation());
      focusBannerEl.addEventListener('click', ev => {
        const backBtn = ev.target && ev.target.closest ? ev.target.closest('[data-hud-action]') : null;
        if (!backBtn) return;
        ev.stopPropagation();
        const act = backBtn.getAttribute('data-hud-action');
        if (act === 'unlock') {
          unlockTarget(true);
          host.unpinCard();
        } else if (act && act.startsWith('focus:')) {
          const fk = act.slice(6);
          if (host.SYSTEM_META[fk]) {
            host.unpinCard();
            host.setFocusSystem(fk);
          }
        }
      });
      hudEl.appendChild(focusBannerEl);
    }

    let nextKey = 'none';
    let html = '';

    if (lockedTarget) {
      const tKey = `${lockedTarget.scope}:${lockedTarget.kind}:${lockedTarget.key}`;
      if (lockedTarget.scope === 'focus' && lockedTarget.fm) {
        const hostMeta = host.SYSTEM_META[focusKey];
        const hostBody = host.findHostBody(focusKey);
        nextKey = `lock:${tKey}`;
        html = `<strong>MOON FOCUS // ${lockedTarget.fm.moon.en.toUpperCase()}</strong>` +
          `<span>已锁定 ${lockedTarget.fm.moon.n} · 拖动旋转 · 滚轮放大</span>` +
          `<div class="hud3d-meta-actions">` +
          `<button type="button" class="hud3d-back-btn" data-hud-action="unlock">返回${hostBody ? hostBody.n : (hostMeta ? hostMeta.title : '母星')} ↩</button>` +
          `</div>`;
      } else if (lockedTarget.scope === 'solar') {
        const title = lockedTarget.meta?.n || lockedTarget.key;
        const en = (lockedTarget.meta?.en || lockedTarget.key || '').toUpperCase();
        const hasSys = Boolean(host.SYSTEM_META[lockedTarget.key]);
        nextKey = `lock:${tKey}`;
        html = `<strong>LOCKED TARGET // ${en}</strong>` +
          `<span>正在跟踪 ${title} · 滚轮缩放 · 拖动环绕</span>` +
          `<div class="hud3d-meta-actions">` +
          `<button type="button" class="hud3d-back-btn" data-hud-action="unlock">返回太阳系全景 ↩</button>` +
          (hasSys ? `<button type="button" class="hud3d-back-btn is-primary" data-hud-action="focus:${lockedTarget.key}">进入${host.SYSTEM_META[lockedTarget.key].title} ↗</button>` : '') +
          `</div>`;
      }
    } else if (focusKey !== 'solar') {
      const meta = host.SYSTEM_META[focusKey];
      nextKey = `local:${focusKey}`;
      html = `<strong>LOCAL ORBIT // ${meta.en}</strong><span>${meta.note} · 点击卫星或标签可放大观察</span>`;
    }

    if (nextKey === 'none') {
      focusBannerEl.style.display = 'none';
      lastMetaRenderKey = 'none';
      return;
    }

    focusBannerEl.style.display = 'block';
    if (lastMetaRenderKey !== nextKey) {
      lastMetaRenderKey = nextKey;
      focusBannerEl.innerHTML = html;
    }
  }

  function updateHudLabels(w, h) {
    if (!hudEl) return;
    const focusKey = host.getFocusSystem();
    const scaleKey = host.getScaleKey();
    const isSolar = focusKey === 'solar';
    const visibleIds = new Set();

    updateMetaBanner(focusKey);

    const projVec = new THREE.Vector3();
    const placedScreenPts = [];
    const canPlaceNoOverlap = (sx, sy, minDistPx) => {
      for (let i = 0; i < placedScreenPts.length; i++) {
        const pt = placedScreenPts[i];
        if (Math.hypot(sx - pt[0], sy - pt[1]) < minDistPx) return false;
      }
      return true;
    };

    const placeLabel = (id, worldPos, cls, text, offsetX = 0, offsetY = -14, onClick = null, overlapDist = 0) => {
      projVec.copy(worldPos).project(camera);
      if (projVec.z < -1 || projVec.z > 1) return;
      const sx = (projVec.x * 0.5 + 0.5) * w + offsetX;
      const sy = (-projVec.y * 0.5 + 0.5) * h + offsetY;
      if (sx < 14 || sx > w - 14 || sy < 14 || sy > h - 14) return;
      if (overlapDist > 0 && !canPlaceNoOverlap(sx, sy, overlapDist)) return;
      placedScreenPts.push([sx, sy]);
      const el = ensureHudLabel(id, cls, text, onClick);
      el.style.display = 'block';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      visibleIds.add(id);
    };

    if (isSolar) {
      const priorityOrder = ['earth', 'jupiter', 'saturn', 'uranus', 'neptune', 'mars', 'venus', 'mercury', 'pluto', 'ceres'];
      const sortedBodies = solarBodies.slice().sort((a, b) => {
        const ia = priorityOrder.indexOf(a.key);
        const ib = priorityOrder.indexOf(b.key);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });
      const minSep = scaleKey === 'linear' && camSpherical.dist > 10 ? 28 : 0;

      sortedBodies.forEach(rig => {
        if (rig.type === 'dwarf' && camSpherical.dist > 95 && (!lockedTarget || lockedTarget.key !== rig.key)) return;
        const isLocked = Boolean(lockedTarget && lockedTarget.scope === 'solar' && lockedTarget.key === rig.key);
        const offset = -(Math.min(26, rig.radius * 18) + 6);
        placeLabel(
          `body-${rig.key}`,
          rig.group.position,
          `hud3d-label${rig.key === 'earth' ? ' is-earth' : ''}${isLocked ? ' is-locked' : ''}`,
          rig.meta.n,
          0,
          Math.min(-12, offset),
          ev => {
            lockOnTarget({ scope: 'solar', kind: rig.type, key: rig.key, meta: rig.meta, rig });
            openInfoCardForHit({ kind: rig.type, meta: rig.meta, rig }, ev, true);
          },
          isLocked ? 0 : minSep
        );
      });

      probeVisuals.forEach(pv => {
        const pos = host.probePos3D(pv.pr, host.getTime());
        const isSel = pv.pr.id === host.getActiveProbeId();
        const isLocked = Boolean(lockedTarget && lockedTarget.scope === 'solar' && lockedTarget.key === pv.pr.id);
        placeLabel(
          `probe-${pv.pr.id}`,
          pv.nodeGroup.position,
          `hud3d-probe${pv.pr.id === 'v2' ? ' is-v2' : ''}${isSel ? ' is-sel' : ''}${isLocked ? ' is-locked' : ''}`,
          `${pv.pr.n} · ${host.fmt(pos.r, 2)} AU`,
          0,
          -14,
          ev => {
            if (host.setActiveProbe) host.setActiveProbe(pv.pr.id);
            lockOnTarget({ scope: 'solar', kind: 'probe', key: pv.pr.id, meta: pv.pr, pv });
            openInfoCardForHit({ kind: 'probe', meta: pv.pr, pv }, ev, true);
          }
        );
      });
    } else if (focusRig) {
      const lockingMoon = Boolean(lockedTarget && lockedTarget.scope === 'focus');
      const hideHostLabel = !lockingMoon && camSpherical.dist < focusRig.radius * 2.5;
      if (!hideHostLabel) {
        placeLabel(
          `focus-${focusKey}`,
          focusRig.group.position,
          'hud3d-label is-host',
          focusRig.meta.n,
          0,
          -24,
          ev => {
            unlockTarget(true);
            openInfoCardForHit({ kind: focusRig.type, meta: focusRig.meta, rig: focusRig }, ev, true);
          }
        );
      }
      if (host.getShowMoons()) {
        const worldPos = new THREE.Vector3();
        focusMoons.forEach(fm => {
          const isLocked = Boolean(lockedTarget && lockedTarget.scope === 'focus' && lockedTarget.key === fm.moon.k);
          if (isLocked && camSpherical.dist < fm.rig.radius * 2.6) return;
          fm.rig.group.getWorldPosition(worldPos);
          placeLabel(
            `fmoon-${fm.moon.k}`,
            worldPos,
            `hud3d-label is-moon${fm.moon.retro ? ' is-retro' : ''}${isLocked ? ' is-locked' : ''}`,
            fm.moon.shortN,
            0,
            -12,
            ev => {
              lockOnTarget({ scope: 'focus', kind: 'moon', key: fm.moon.k, meta: fm.moon, fm });
              openInfoCardForHit({ kind: 'moon', meta: fm.moon, fm }, ev, true);
            }
          );
        });
      }
    }

    labelPool.forEach((el, id) => {
      if (!visibleIds.has(id)) el.style.display = 'none';
    });
  }

  /* ---------- Raycaster 交互（精确球体优先 + 动态热区收缩 + 防浮卡闪烁） ---------- */
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const pointers = new Map();
  const tmpColliderPos = new THREE.Vector3();
  let dragDistance = 0;
  let lastPinchDist = 0;
  let lastHoverKey = '';

  function computeColliderRadius(visualR, distToCam, minHitPx, maxCap) {
    const safeVisualR = Math.max(0.002, visualR);
    if (!Number.isFinite(distToCam) || distToCam <= safeVisualR * 1.08) {
      return 0.0001;
    }
    const fovRad = ((camera.fov || 42) * Math.PI) / 180;
    const fovFactor = 2 * Math.tan(fovRad * 0.5);
    const pxPerUnit = Math.max(1, height) / Math.max(1e-4, distToCam * fovFactor);
    const screenR = safeVisualR * pxPerUnit;
    const tightR = safeVisualR * 1.02;
    if (screenR >= minHitPx) {
      return tightR;
    }
    const desiredR = minHitPx / pxPerUnit;
    const cap = Math.min(Math.max(tightR, maxCap), distToCam * 0.45);
    return Math.max(tightR, Math.min(cap, desiredR));
  }

  function updateColliderScales() {
    const focusKey = host.getFocusSystem();
    const scaleKey = host.getScaleKey();
    const minHitPx = isMobile ? 18 : 14;
    if (focusKey === 'solar') {
      const sunDist = camera.position.length();
      const sunCap = scaleKey === 'linear' ? 0.32 : currentSunRadius * 1.35;
      sunCollider.scale.setScalar(computeColliderRadius(currentSunRadius, sunDist, minHitPx, sunCap));

      const innerSafeCap = scaleKey === 'linear' ? 0.032 : 2.6;
      solarBodies.forEach(rig => {
        const baseCap = rig.meta.a < 2.0 ? innerSafeCap : 2.6;
        const d = rig.group.position.distanceTo(camera.position);
        const r = computeColliderRadius(rig.radius, d, minHitPx, baseCap);
        rig.colliderMesh.scale.setScalar(r);
      });
      probeVisuals.forEach(pv => {
        const d = pv.nodeGroup.position.distanceTo(camera.position);
        const probeVisualR = 0.65 * (pv.modelGroup.scale.x || 1);
        const r = computeColliderRadius(probeVisualR, d, minHitPx + 2, 2.8);
        pv.colliderMesh.scale.setScalar(r);
      });
    } else {
      focusGroup.updateMatrixWorld(false);
      focusMoons.forEach(fm => {
        if (!fm.rig.colliderMesh) return;
        fm.rig.group.getWorldPosition(tmpColliderPos);
        const d = tmpColliderPos.distanceTo(camera.position);
        const r = computeColliderRadius(fm.rig.radius, d, minHitPx, 1.35);
        fm.rig.colliderMesh.scale.setScalar(r);
      });
    }
  }

  function collectHitTargets() {
    const targets = [];
    if (host.getFocusSystem() === 'solar') {
      targets.push({ obj: sunMesh, kind: 'sun', exact: true });
      targets.push({ obj: sunCollider, kind: 'sun', exact: false });
      solarBodies.forEach(rig => {
        if (rig.hitMesh) targets.push({ obj: rig.hitMesh, kind: rig.type, meta: rig.meta, rig, exact: true });
        if (rig.colliderMesh) targets.push({ obj: rig.colliderMesh, kind: rig.type, meta: rig.meta, rig, exact: false });
      });
      if (host.getShowMoons()) {
        solarMoons.forEach(mRig => targets.push({ obj: mRig.mesh, kind: 'moon', meta: mRig.moon, mRig, exact: true }));
      }
      probeVisuals.forEach(pv => {
        targets.push({ obj: pv.dishMesh, kind: 'probe', meta: pv.pr, pv, exact: true });
        targets.push({ obj: pv.colliderMesh, kind: 'probe', meta: pv.pr, pv, exact: false });
      });
    } else if (focusRig) {
      if (focusRig.hitMesh) targets.push({ obj: focusRig.hitMesh, kind: focusRig.type, meta: focusRig.meta, rig: focusRig, exact: true });
      if (host.getShowMoons()) {
        focusMoons.forEach(fm => {
          targets.push({ obj: fm.rig.mesh, kind: 'moon', meta: fm.moon, fm, exact: true });
          if (fm.rig.colliderMesh) targets.push({ obj: fm.rig.colliderMesh, kind: 'moon', meta: fm.moon, fm, exact: false });
        });
      }
    }
    return targets;
  }

  function pickAtClient(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    scene.updateMatrixWorld(false);
    updateColliderScales();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const list = collectHitTargets();
    const meshes = list.map(item => item.obj);
    const hits = raycaster.intersectObjects(meshes, false);
    if (!hits.length) return null;

    let bestExact = null;
    let bestCollider = null;
    for (let i = 0; i < hits.length; i++) {
      const target = list.find(item => item.obj === hits[i].object);
      if (!target) continue;
      if (target.exact && !bestExact) {
        bestExact = target;
        break;
      }
      if (!target.exact && !bestCollider) {
        bestCollider = target;
      }
    }
    return bestExact || bestCollider;
  }

  function hitIdentifier(hit) {
    if (!hit) return '';
    if (hit.kind === 'sun') return 'sun';
    return `${hit.kind}:${hit.meta?.k || hit.meta?.id || ''}`;
  }

  function openInfoCardForHit(hit, ev, pin) {
    if (!hit) return false;
    const t = host.getTime();
    if (hit.kind === 'sun') {
      host.showCard('<h3>太阳 <small>SOL</small></h3><span class="tag">G2V 主序星</span><dl><dt>直径</dt><dd>1,392,700 km</dd><dt>表面温度</dt><dd>约 5,500 ℃</dd></dl><div class="note">太阳系质量占 99.86% 的引力与光热中心。</div>', ev, pin);
      return true;
    }
    if (hit.kind === 'planet') {
      host.showCard(host.planetCard(hit.meta, t), ev, pin);
      return true;
    }
    if (hit.kind === 'dwarf') {
      host.showCard(host.dwarfCard(hit.meta, t), ev, pin);
      return true;
    }
    if (hit.kind === 'moon') {
      host.showCard(host.moonCard(hit.meta, t), ev, pin);
      return true;
    }
    if (hit.kind === 'probe') {
      host.showCard(host.probeCard(hit.meta, t), ev, pin);
      return true;
    }
    return false;
  }

  const canvasEl = renderer.domElement;

  canvasEl.addEventListener('pointerdown', ev => {
    pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    dragDistance = 0;
    if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
    try { canvasEl.setPointerCapture(ev.pointerId); } catch (e) {}
  });

  canvasEl.addEventListener('pointermove', ev => {
    if (pointers.has(ev.pointerId)) {
      const prev = pointers.get(ev.pointerId);
      const dx = ev.clientX - prev.x;
      const dy = ev.clientY - prev.y;
      pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });

      if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        const d = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (lastPinchDist > 0 && d > 0) {
          const factor = d / lastPinchDist;
          camSpherical.targetDist = Math.max(
            currentBounds.minDist,
            Math.min(currentBounds.maxDist, camSpherical.targetDist / factor)
          );
          dirtyRender = true;
        }
        lastPinchDist = d;
        dragDistance += Math.hypot(dx, dy);
        return;
      }

      dragDistance += Math.hypot(dx, dy);
      camSpherical.targetYaw += dx * 0.0065;
      camSpherical.targetPitch = Math.max(-1.42, Math.min(1.48, camSpherical.targetPitch + dy * 0.0065));
      dirtyRender = true;
      return;
    }

    if (ev.pointerType === 'mouse') {
      const hit = pickAtClient(ev.clientX, ev.clientY);
      canvasEl.style.cursor = hit ? 'pointer' : 'grab';
      if (host.isCardPinned && host.isCardPinned()) {
        return;
      }
      const nextKey = hitIdentifier(hit);
      if (hit) {
        if (nextKey !== lastHoverKey) {
          lastHoverKey = nextKey;
          openInfoCardForHit(hit, ev, false);
        } else if (host.moveCard) {
          host.moveCard(ev);
        }
      } else if (lastHoverKey) {
        lastHoverKey = '';
        host.hideCard();
      }
    }
  });

  const endPointer = ev => {
    pointers.delete(ev.pointerId);
    if (pointers.size < 2) lastPinchDist = 0;
    try { canvasEl.releasePointerCapture(ev.pointerId); } catch (e) {}
  };

  canvasEl.addEventListener('pointerup', ev => {
    const wasClick = dragDistance < 4 && pointers.size <= 1;
    endPointer(ev);
    if (wasClick) {
      const hit = pickAtClient(ev.clientX, ev.clientY);
      if (hit) {
        const focusKey = host.getFocusSystem();
        if (hit.kind === 'sun') {
          unlockTarget(true);
        } else if (focusKey === 'solar') {
          if (hit.kind === 'probe' && host.setActiveProbe) host.setActiveProbe(hit.meta.id);
          lockOnTarget({
            scope: 'solar',
            kind: hit.kind,
            key: hit.meta?.k || hit.meta?.id,
            meta: hit.meta,
            rig: hit.rig,
            pv: hit.pv,
            mRig: hit.mRig
          });
        } else if (hit.kind === 'moon' && hit.fm) {
          lockOnTarget({
            scope: 'focus',
            kind: 'moon',
            key: hit.meta.k,
            meta: hit.meta,
            fm: hit.fm
          });
        } else if ((hit.kind === 'planet' || hit.kind === 'dwarf') && lockedTarget && lockedTarget.scope === 'focus') {
          unlockTarget(true);
        }
        lastHoverKey = hitIdentifier(hit);
        openInfoCardForHit(hit, ev, true);
      } else {
        lastHoverKey = '';
        host.unpinCard();
      }
    }
  });

  canvasEl.addEventListener('pointercancel', endPointer);
  canvasEl.addEventListener('pointerleave', () => {
    if (host.isCardPinned && host.isCardPinned()) return;
    lastHoverKey = '';
    host.hideCard();
  });

  canvasEl.addEventListener('wheel', ev => {
    ev.preventDefault();
    const mult = ev.deltaY > 0 ? 0.90 : 1.11;
    zoomStep(mult);
  }, { passive: false });

  canvasEl.addEventListener('dblclick', ev => {
    const hit = pickAtClient(ev.clientX, ev.clientY);
    if (hit && hit.meta && host.SYSTEM_META[hit.meta.k] && host.getFocusSystem() !== hit.meta.k) {
      host.unpinCard();
      host.setFocusSystem(hit.meta.k);
      return;
    }
    if (hit && hit.kind === 'moon' && hit.fm && host.getFocusSystem() !== 'solar') {
      lockOnTarget({ scope: 'focus', kind: 'moon', key: hit.meta.k, meta: hit.meta, fm: hit.fm }, true);
      return;
    }
    if (hit && hit.rig && host.getFocusSystem() === 'solar') {
      lockOnTarget({ scope: 'solar', kind: hit.kind, key: hit.meta.k, meta: hit.meta, rig: hit.rig });
      return;
    }
    resetCamera(false);
  });

  /* ---------- 视口自适应、睡眠与主循环 ---------- */
  let active = false;
  let pageVisible = !document.hidden;
  let inViewport = true;
  let hostVisible = true;
  let contextLost = false;
  let rafId = 0;
  let lastTs = 0;
  let elapsedSec = 0;
  let dirtyRender = true;
  let width = 920;
  let height = 640;

  function isRunnable() {
    return active && pageVisible && inViewport && hostVisible && !contextLost;
  }

  function resizeToContainer() {
    const rect = stageEl.getBoundingClientRect();
    const nextW = Math.max(240, Math.round(rect.width || 920));
    const nextH = Math.max(240, Math.round(rect.height || Math.round(nextW * (640 / 920))));
    if (nextW === width && nextH === height) return;
    width = nextW;
    height = nextH;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    dirtyRender = true;
  }

  let ro = null;
  if (window.ResizeObserver) {
    ro = new window.ResizeObserver(() => {
      resizeToContainer();
      if (isRunnable()) renderFrame(0);
    });
    ro.observe(stageEl);
  }

  let io = null;
  if (window.IntersectionObserver) {
    io = new window.IntersectionObserver(entries => {
      inViewport = entries.some(entry => entry.isIntersecting);
      scheduleLoop();
    }, { threshold: 0.02 });
    io.observe(stageEl);
  }

  const onVisibility = () => {
    pageVisible = !document.hidden;
    scheduleLoop();
  };
  document.addEventListener('visibilitychange', onVisibility);

  canvasEl.addEventListener('webglcontextlost', ev => {
    ev.preventDefault();
    contextLost = true;
    stopLoop();
    if (typeof host.onContextLost === 'function') host.onContextLost();
  });

  function renderFrame(dt) {
    if (!reducedMotion && dt > 0) elapsedSec += dt;
    sunSurfaceMat.uniforms.uTime.value = elapsedSec;
    sunCoronaMat.uniforms.uTime.value = elapsedSec;

    updateLockedFocusPosition();

    const damp = 1 - Math.exp(-12 * Math.max(0.001, dt || 0.016));
    const dYaw = camSpherical.targetYaw - camSpherical.yaw;
    const dPitch = camSpherical.targetPitch - camSpherical.pitch;
    const dDist = camSpherical.targetDist - camSpherical.dist;
    const dFocus = camSpherical.targetFocus.distanceTo(camSpherical.focusTarget);

    camSpherical.yaw += dYaw * damp;
    camSpherical.pitch += dPitch * damp;
    camSpherical.dist += dDist * damp;
    camSpherical.focusTarget.lerp(camSpherical.targetFocus, damp);

    const desiredNear = Math.max(0.004, Math.min(0.08, camSpherical.dist * 0.025));
    if (Math.abs(desiredNear - camera.near) > camera.near * 0.15) {
      camera.near = desiredNear;
      camera.updateProjectionMatrix();
    }

    const cosP = Math.cos(camSpherical.pitch);
    camera.position.set(
      camSpherical.focusTarget.x + camSpherical.dist * cosP * Math.cos(camSpherical.yaw),
      camSpherical.focusTarget.y + camSpherical.dist * Math.sin(camSpherical.pitch),
      camSpherical.focusTarget.z + camSpherical.dist * cosP * Math.sin(camSpherical.yaw)
    );
    camera.lookAt(camSpherical.focusTarget);

    const scaleKey = host.getScaleKey();
    if (host.getFocusSystem() === 'solar') {
      const glowMult = scaleKey === 'linear' ? Math.max(1.0, Math.min(8.5, camSpherical.dist * 0.14)) : 1.0;
      sunGlowInner.scale.setScalar(currentSunRadius * 3.8 * glowMult);
      sunGlowOuter.scale.setScalar(currentSunRadius * 6.6 * glowMult);

      probeVisuals.forEach(pv => {
        const nearProbe = Boolean(lockedTarget && lockedTarget.kind === 'probe' && lockedTarget.key === pv.pr.id);
        pv.haloMat.opacity = nearProbe && camSpherical.dist < 5.5 ? Math.max(0.08, (camSpherical.dist - 1.2) * 0.10) : 0.52;
      });
    }

    updateColliderScales();

    if (!reducedMotion && dt > 0) {
      sunMesh.rotation.y += dt * 0.05;
      if (host.getFocusSystem() === 'solar') {
        solarBodies.forEach(rig => {
          rig.spinGroup.rotation.y += dt * rig.spinSpeed;
          if (rig.cloudMesh) rig.cloudMesh.rotation.y += dt * rig.spinSpeed * 1.18;
        });
      } else if (focusRig) {
        focusRig.spinGroup.rotation.y += dt * focusRig.spinSpeed * 0.65;
        if (focusRig.cloudMesh) focusRig.cloudMesh.rotation.y += dt * focusRig.spinSpeed * 0.85;
        focusMoons.forEach(fm => {
          fm.rig.spinGroup.rotation.y += dt * 0.08;
        });
      }
    }

    renderer.render(scene, camera);
    updateHudLabels(width, height);

    const stillMoving = Math.abs(dYaw) > 1e-4 || Math.abs(dPitch) > 1e-4 || Math.abs(dDist) > 1e-3 || dFocus > 1e-3;
    dirtyRender = stillMoving || !reducedMotion;
  }

  function frameLoop(ts) {
    rafId = 0;
    if (!isRunnable()) return;
    if (!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;
    if (dirtyRender) renderFrame(dt);
    rafId = requestAnimationFrame(frameLoop);
  }

  function stopLoop() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    lastTs = 0;
  }

  function scheduleLoop() {
    if (isRunnable()) {
      if (!rafId) {
        dirtyRender = true;
        rafId = requestAnimationFrame(frameLoop);
      }
    } else {
      stopLoop();
    }
  }

  function setHostVisible(next) {
    const v = Boolean(next);
    if (hostVisible === v) return;
    hostVisible = v;
    if (v && active) dirtyRender = true;
    scheduleLoop();
  }

  function setActive(next) {
    active = Boolean(next);
    if (active) {
      resizeToContainer();
      syncSceneData();
      if (hostVisible) renderFrame(0);
      scheduleLoop();
    } else {
      stopLoop();
    }
  }

  function dispose() {
    disposed = true;
    stopLoop();
    if (ro) ro.disconnect();
    if (io) io.disconnect();
    document.removeEventListener('visibilitychange', onVisibility);
    clearFocusStage();
    renderer.dispose();
  }

  applySolarScaleMetrics();
  rebuildSolarOrbitsAndBelts();
  resizeToContainer();
  resetCamera(true);
  syncSceneData();

  return {
    setActive,
    setHostVisible,
    sync: syncSceneData,
    rebuildScale: () => {
      applySolarScaleMetrics();
      rebuildSolarOrbitsAndBelts();
      if (host.getFocusSystem() === 'solar') {
        if (lockedTarget) {
          lockOnTarget(lockedTarget);
        } else {
          resetCamera(false);
        }
      }
      syncSceneData();
    },
    zoomStep,
    resetCamera: () => resetCamera(false),
    lockTargetByKey,
    unlockTarget: () => unlockTarget(true),
    dispose,
    getDebugState: () => {
      const earthRig = planetRigByKey.get('earth');
      let lockedColliderRatio = null;
      if (lockedTarget) {
        if (lockedTarget.scope === 'focus' && lockedTarget.fm?.rig?.colliderMesh) {
          lockedColliderRatio = lockedTarget.fm.rig.colliderMesh.scale.x / lockedTarget.fm.rig.radius;
        } else if (lockedTarget.scope === 'solar') {
          if (lockedTarget.rig?.colliderMesh) {
            lockedColliderRatio = lockedTarget.rig.colliderMesh.scale.x / lockedTarget.rig.radius;
          } else if (lockedTarget.pv?.colliderMesh) {
            const probeVisualR = 0.65 * (lockedTarget.pv.modelGroup.scale.x || 1);
            lockedColliderRatio = lockedTarget.pv.colliderMesh.scale.x / probeVisualR;
          }
        }
      }
      return {
        active,
        hostVisible,
        focusSystem: host.getFocusSystem(),
        scaleKey: host.getScaleKey(),
        dist: camSpherical.dist,
        targetDist: camSpherical.targetDist,
        lockedTarget: lockedTarget ? { scope: lockedTarget.scope, kind: lockedTarget.kind, key: lockedTarget.key } : null,
        lockedColliderRatio,
        earth4kState,
        sunRadius: currentSunRadius,
        earthRadius: earthRig ? earthRig.radius : 0,
        hasProbe3DModel: true,
        texturesDone,
        texturesTotal,
        allTexturesReady,
        width,
        height,
        solarBodyCount: solarBodies.length,
        focusMoonCount: focusMoons.length,
        focusMoons: focusMoons.map(fm => ({ key: fm.moon.k, orbR: fm.orbR, radius: fm.rig.radius }))
      };
    }
  };
}
