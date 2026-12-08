import * as THREE from 'three'

/*
 * Small, cheap GLSL shaders. No post-processing: glow comes from additive
 * blending of soft sprites and a fresnel rim on the core.
 * `#include <colorspace_fragment>` converts to the screen's colour space.
 */

// ---------------------------------------------------------------- particle globe
const globeVertex = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uOpacity;
  attribute float aSize;
  attribute float aBright;
  attribute float aSeed;
  varying float vAlpha;
  varying float vHot;

  void main() {
    // Entrance: particles expand outwards from the core.
    vec3 p = position * (0.55 + 0.45 * uReveal);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    float twinkle = 0.78 + 0.22 * sin(uTime * 1.1 + aSeed * 6.2831);
    // Particles facing the camera are brighter than those on the far side.
    float facing = (modelViewMatrix * vec4(normalize(position), 0.0)).z;
    float depth = smoothstep(-0.85, 0.65, facing);

    vAlpha = min(1.0, aBright * 1.25) * twinkle * (0.18 + 0.82 * depth) * uReveal * uOpacity;
    vHot = clamp(aBright - 0.55, 0.0, 1.0);
    gl_PointSize = uSize * aSize * uPixelRatio / -mv.z;
  }
`

const softPointFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uHot;
  varying float vAlpha;
  varying float vHot;

  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    a *= a;
    gl_FragColor = vec4(mix(uColor, uHot, vHot), a * vAlpha);
    #include <colorspace_fragment>
  }
`

export function createGlobeMaterial(pixelRatio: number, { size = 14, opacity = 1 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uSize: { value: size },
      uOpacity: { value: opacity },
      uPixelRatio: { value: pixelRatio },
      uColor: { value: new THREE.Color('#548BFF') },
      uHot: { value: new THREE.Color('#DCEBFF') },
    },
    vertexShader: globeVertex,
    fragmentShader: softPointFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}

// ---------------------------------------------------------------- orbiting dust (vortex)
const dustVertex = /* glsl */ `
  uniform float uTime;
  uniform float uReveal;
  uniform float uPixelRatio;
  attribute float aRadius;
  attribute float aAngle;
  attribute float aSpeed;
  attribute float aHeight;
  attribute float aBright;
  varying float vAlpha;
  varying float vHot;

  void main() {
    // Inner particles orbit faster than outer ones, which creates the vortex.
    float angle = aAngle + uTime * aSpeed / aRadius;
    vec3 p = vec3(cos(angle) * aRadius, aHeight, sin(angle) * aRadius);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vAlpha = aBright * uReveal;
    vHot = 0.0;
    gl_PointSize = 7.0 * uPixelRatio / -mv.z;
  }
`

export function createDustMaterial(pixelRatio: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uPixelRatio: { value: pixelRatio },
      uColor: { value: new THREE.Color('#82C4FF') },
      uHot: { value: new THREE.Color('#82C4FF') },
    },
    vertexShader: dustVertex,
    fragmentShader: softPointFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}

// ---------------------------------------------------------------- flowing route / orbit lines
const flowLineVertex = /* glsl */ `
  attribute float aProgress;
  varying float vProgress;
  varying float vFacing;

  void main() {
    vProgress = aProgress;
    vFacing = (modelViewMatrix * vec4(normalize(position), 0.0)).z;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const flowLineFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uSpeed;
  uniform float uOffset;
  uniform float uBase;
  uniform float uReveal;
  uniform float uDash;
  uniform float uLoop;
  uniform float uEmphasis;
  uniform float uTrail;
  varying float vProgress;
  varying float vFacing;

  void main() {
    if (vProgress > uReveal) discard;                       // lines draw in on entrance
    if (uDash > 0.0 && fract(vProgress * uDash) > 0.55) discard;

    // Open routes overshoot past 1.0 so the trail slides off the end; rings wrap around.
    float head = fract(uTime * uSpeed + uOffset) * mix(1.3, 1.0, uLoop);
    float behind = head - vProgress;
    if (behind < 0.0) behind = uLoop > 0.5 ? behind + 1.0 : 10.0;
    float trail = exp(-behind * uTrail);                    // comet-like glow (a plane's contrail) behind the head

    float depth = mix(0.25, 1.0, smoothstep(-0.6, 0.5, vFacing));
    // uEmphasis: 1 = normal, >1 = a route connected to the hovered destination, <1 = dimmed.
    float boost = clamp(uEmphasis - 1.0, 0.0, 1.0);
    vec3 color = uColor * (0.7 + trail * 0.8 + boost * 0.35);
    gl_FragColor = vec4(color, min(1.0, (uBase + boost * 0.3 + trail * 0.85) * depth * uEmphasis));
    #include <colorspace_fragment>
  }
`

type FlowLineOptions = {
  color: string
  speed: number
  offset: number
  base: number
  dash?: number
  loop?: boolean
  /** How quickly the glow fades behind the head: higher = shorter trail. */
  trail?: number
}

export function createFlowLineMaterial({
  color,
  speed,
  offset,
  base,
  dash = 0,
  loop = false,
  trail = 10,
}: FlowLineOptions) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uTime: { value: 0 },
      uSpeed: { value: speed },
      uOffset: { value: offset },
      uBase: { value: base },
      uReveal: { value: 0 },
      uDash: { value: dash },
      uLoop: { value: loop ? 1 : 0 },
      uEmphasis: { value: 1 },
      uTrail: { value: trail },
    },
    vertexShader: flowLineVertex,
    fragmentShader: flowLineFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}

// ---------------------------------------------------------------- core sphere (fresnel rim)
const coreVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vLocal;

  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    vLocal = position;
    gl_Position = projectionMatrix * mv;
  }
`

const coreFragment = /* glsl */ `
  uniform vec3 uInner;
  uniform vec3 uRim;
  uniform vec3 uRimAlt;
  uniform float uTime;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vLocal;

  void main() {
    float fresnel = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vView)), 0.0, 1.0), 2.4);
    float bands = 0.5 + 0.5 * sin(vLocal.y * 9.0 + uTime * 0.5);
    vec3 rim = mix(uRim, uRimAlt, smoothstep(-1.0, 1.0, vLocal.x + vLocal.y) * 0.55);
    vec3 color = uInner * (0.85 + 0.15 * bands) + rim * fresnel * 1.15 * uIntensity;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`

export function createCoreMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uInner: { value: new THREE.Color('#070C2A') },
      uRim: { value: new THREE.Color('#548BFF') },
      uRimAlt: { value: new THREE.Color('#7955F4') },
      uTime: { value: 0 },
      uIntensity: { value: 1 },
    },
    vertexShader: coreVertex,
    fragmentShader: coreFragment,
  })
}

// ---------------------------------------------------------------- Earth (textured, lit by a fixed sun)
/**
 * Sun direction in VIEW space (upper-left, in front). Because it is fixed to the
 * camera, the side facing the viewer is always in daylight, and the night side
 * with its city lights shows as a soft terminator on the right-hand limb.
 */
const SUN_DIRECTION = new THREE.Vector3(-0.78, 0.38, 0.5).normalize()

const surfaceVertex = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    vUv = uv;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`

const earthFragment = /* glsl */ `
  uniform sampler2D uDay;
  uniform sampler2D uNight;
  uniform sampler2D uWater;
  uniform vec3 uSunDir;
  uniform vec3 uOceanTint;
  uniform vec3 uRim;
  uniform vec3 uCity;
  uniform float uReveal;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    vec3 n = normalize(vNormal);
    vec3 v = normalize(vView);
    vec3 sun = normalize(uSunDir);
    float ndl = dot(n, sun);
    float daylight = smoothstep(-0.2, 0.3, ndl);

    // Colour grade: deep, slightly electric oceans; natural land with a touch more contrast.
    // The colour maps are sRGB images loaded as raw data, so decode them to linear here.
    vec3 albedo = pow(texture2D(uDay, vUv).rgb, vec3(2.2));
    float water = texture2D(uWater, vUv).r;
    float luma = dot(albedo, vec3(0.299, 0.587, 0.114));
    vec3 ocean = mix(albedo, uOceanTint * (0.5 + luma * 3.0), 0.65);
    vec3 land = pow(albedo, vec3(0.92)) * 1.08;
    vec3 surface = mix(land, ocean, water);

    vec3 color = surface * (0.035 + max(ndl, 0.0) * 1.1);

    // Sunlight glinting off the oceans only.
    vec3 halfway = normalize(sun + v);
    float glint = pow(max(dot(n, halfway), 0.0), 180.0) * water * daylight;
    color += vec3(0.55, 0.75, 1.0) * glint * 0.32;

    // City lights appear only on the night side.
    float cities = dot(pow(texture2D(uNight, vUv).rgb, vec3(2.2)), vec3(0.3, 0.59, 0.11));
    color += uCity * cities * (1.0 - daylight) * 1.5;

    // Atmospheric rim, stronger on the lit side.
    float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    color += uRim * fresnel * (0.12 + 0.5 * smoothstep(-0.4, 0.6, ndl));

    gl_FragColor = vec4(color * uReveal, 1.0);
    #include <colorspace_fragment>
  }
`

type EarthTextures = {
  day: THREE.Texture
  night: THREE.Texture
  water: THREE.Texture
}

export function createEarthMaterial({ day, night, water }: EarthTextures) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uDay: { value: day },
      uNight: { value: night },
      uWater: { value: water },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uOceanTint: { value: new THREE.Color('#1B3F94') },
      uRim: { value: new THREE.Color('#82C4FF') },
      uCity: { value: new THREE.Color('#FFC574') },
      uReveal: { value: 0 },
    },
    vertexShader: surfaceVertex,
    fragmentShader: earthFragment,
  })
}

const cloudFragment = /* glsl */ `
  uniform sampler2D uClouds;
  uniform vec3 uSunDir;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    float cover = texture2D(uClouds, vUv).a;
    vec3 n = normalize(vNormal);
    float lit = smoothstep(-0.25, 0.45, dot(n, normalize(uSunDir)));
    vec3 color = mix(vec3(0.04, 0.07, 0.16), vec3(1.0), lit);
    // Thin out towards the limb so the cloud layer has no hard edge.
    float edge = smoothstep(0.16, 0.5, dot(n, normalize(vView)));
    gl_FragColor = vec4(color, cover * uOpacity * (0.2 + 0.8 * lit) * edge);
    #include <colorspace_fragment>
  }
`

export function createCloudMaterial(clouds: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uClouds: { value: clouds },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uOpacity: { value: 0 },
    },
    vertexShader: surfaceVertex,
    fragmentShader: cloudFragment,
    transparent: true,
    depthWrite: false,
  })
}

const atmosphereFragment = /* glsl */ `
  uniform vec3 uColor;
  uniform vec3 uColorLit;
  uniform vec3 uSunDir;
  uniform float uIntensity;
  varying vec3 vNormal;
  varying vec3 vView;

  void main() {
    // Rendered on the back faces of a slightly larger shell: brightest right at the
    // planet's edge, fading to nothing at the shell's silhouette.
    vec3 n = normalize(vNormal);
    float depth = -dot(n, normalize(vView));
    float glow = pow(smoothstep(0.0, 0.37, depth), 2.2);
    float lit = smoothstep(-0.6, 0.7, dot(n, normalize(uSunDir)));
    vec3 color = mix(uColor, uColorLit, lit);
    // Alpha carries the strength (additive blending multiplies colour by it). Writing
    // alpha = 1 here would paint near-black pixels onto the transparent canvas.
    gl_FragColor = vec4(color, glow * (0.35 + 0.65 * lit) * uIntensity);
    #include <colorspace_fragment>
  }
`

export function createAtmosphereMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color('#315BFF') },
      uColorLit: { value: new THREE.Color('#82C4FF') },
      uSunDir: { value: SUN_DIRECTION.clone() },
      uIntensity: { value: 0 },
    },
    vertexShader: surfaceVertex,
    fragmentShader: atmosphereFragment,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
}

// ---------------------------------------------------------------- airplanes (instanced, lit by the same sun)
const airplaneVertex = /* glsl */ `
  attribute float aGlow;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vColor;
  varying float vGlow;

  void main() {
    // instanceMatrix and color are declared by three.js (InstancedMesh + vertexColors).
    vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * mat3(instanceMatrix) * normal);
    vView = normalize(-mv.xyz);
    vColor = color;
    vGlow = aGlow;
    gl_Position = projectionMatrix * mv;
  }
`

const airplaneFragment = /* glsl */ `
  uniform vec3 uSunDir;
  uniform vec3 uShade;
  uniform vec3 uRim;
  varying vec3 vNormal;
  varying vec3 vView;
  varying vec3 vColor;
  varying float vGlow;

  void main() {
    vec3 n = normalize(vNormal);
    // Soft sun shading with a floor, so planes stay readable over the night side.
    float light = smoothstep(-0.3, 0.85, dot(n, uSunDir));
    vec3 base = mix(uShade, vColor, 0.42 + 0.58 * light);
    float fresnel = pow(1.0 - clamp(dot(n, normalize(vView)), 0.0, 1.0), 2.0);
    // vGlow: 1 = normal, >1 = on a route linked to the hovered destination, <1 = stepped back.
    vec3 color = base * clamp(vGlow, 0.45, 1.2) + uRim * fresnel * 0.45 * vGlow;
    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`

/** Opaque, depth-writing material for the instanced airliners (hidden behind the Earth like real objects). */
export function createAirplaneMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: { value: SUN_DIRECTION.clone() },
      uShade: { value: new THREE.Color('#1B2A55') },
      uRim: { value: new THREE.Color('#82C4FF') },
    },
    vertexShader: airplaneVertex,
    fragmentShader: airplaneFragment,
    vertexColors: true,
  })
}
