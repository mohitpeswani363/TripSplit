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

    vAlpha = min(1.0, aBright * 1.25) * twinkle * (0.18 + 0.82 * depth) * uReveal;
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

export function createGlobeMaterial(pixelRatio: number) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uSize: { value: 14 },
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
  varying float vProgress;
  varying float vFacing;

  void main() {
    if (vProgress > uReveal) discard;                       // lines draw in on entrance
    if (uDash > 0.0 && fract(vProgress * uDash) > 0.55) discard;

    // Open routes overshoot past 1.0 so the trail slides off the end; rings wrap around.
    float head = fract(uTime * uSpeed + uOffset) * mix(1.3, 1.0, uLoop);
    float behind = head - vProgress;
    if (behind < 0.0) behind = uLoop > 0.5 ? behind + 1.0 : 10.0;
    float trail = exp(-behind * 10.0);                      // comet-like glow behind the head

    float depth = mix(0.25, 1.0, smoothstep(-0.6, 0.5, vFacing));
    gl_FragColor = vec4(uColor * (0.7 + trail * 0.8), (uBase + trail * 0.85) * depth);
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
}

export function createFlowLineMaterial({ color, speed, offset, base, dash = 0, loop = false }: FlowLineOptions) {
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
