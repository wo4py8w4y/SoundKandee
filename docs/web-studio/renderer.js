/**
 * SoundKandee Web Studio — Hybrid Canvas2D + WebGL GPU Render Engine.
 * Ports all 12 Visual Generators (LayerRenderers.kt), Ping-Pong Feedback Echo,
 * Spatial Mirrors (Kaleidoscope & Tile Mosaic), Preset Cross-Fade Transitions,
 * and the full AGSL Composite + Nebula Plasma shaders (AgslShaders.kt) to GLSL.
 */

import {
  BlendModeById,
  ColorEngine,
  ModulationEvaluator,
  PresetTransitionBlender,
  clamp,
} from './models.js';

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const NEBULA_FRAG_SRC = `
precision mediump float;
varying vec2 vUv;
uniform vec2 iResolution;
uniform float iTime;
uniform float iTurbulence;
uniform float iWarpFlow;
uniform float iGlowDensity;
uniform float iBass;
uniform float iTreble;
uniform vec4 iColorA;
uniform vec4 iColorB;
uniform vec4 iColorC;
uniform float iOpacity;

void main() {
  vec2 fragCoord = (vUv - 0.5) * iResolution;
  vec2 uv = fragCoord / max(min(iResolution.x, iResolution.y), 1.0);
  float t = iTime * (0.45 + iWarpFlow * 0.55);
  float r = length(uv);
  float a = atan(uv.y, uv.x);

  float v1 = sin(uv.x * (2.5 + iTurbulence) + t + cos(uv.y * iTurbulence - t * 0.7));
  float v2 = cos(uv.y * (2.2 + iTurbulence * 1.1) - t * 0.8 + sin(r * 5.0 - iBass * 4.0));
  float v3 = sin((uv.x + uv.y) * iTurbulence + a * 2.0 + t * 0.6 + iTreble * 3.0);
  float plasma = (v1 + v2 + v3) / 3.0;
  float ridge = 1.0 - abs(plasma);
  float glow = pow(clamp(ridge, 0.0, 1.0), 2.2 - clamp(iGlowDensity * 0.55, 0.0, 1.4));

  float m1 = smoothstep(-0.7, 0.7, plasma);
  float m2 = smoothstep(-0.4, 0.9, v2);
  vec3 col = mix(iColorA.rgb, iColorB.rgb, m1);
  col = mix(col, iColorC.rgb, m2 * 0.65);
  col *= (0.35 + glow * (0.85 + iBass * 0.75) * iGlowDensity);

  float vignette = smoothstep(1.35, 0.15, r);
  float alpha = clamp((0.25 + glow * 0.85) * vignette * iOpacity, 0.0, 1.0);
  gl_FragColor = vec4(col, alpha);
}
`;

const COMPOSITE_FX_FRAG_SRC = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uScene;
uniform vec2 iResolution;
uniform float iTime;
uniform float iWaveFoldAmp;
uniform float iWaveFoldFreq;
uniform float iWaveFoldSpeed;
uniform float iVortexTwist;
uniform float iVortexRadius;
uniform float iVortexOrbit;
uniform float iRippleAmp;
uniform float iRippleFreq;
uniform float iRippleSpeed;
uniform float iChromaticPx;
uniform float iChromaticAngleRad;
uniform float iChromaticSpread;
uniform float iCrtDepth;
uniform float iCrtSpacing;
uniform float iCrtBarrel;
uniform float iShakeX;
uniform float iShakeY;
uniform float iMilkWarpAmt;
uniform float iMilkWarpScale;
uniform float iMilkWarpSpeed;
uniform float iTunnelZoom;
uniform float iTunnelZoomExp;
uniform float iTunnelPulse;
uniform float iStretchX;
uniform float iStretchY;
uniform float iPinwheelRot;
uniform float iPinwheelRadFreq;
uniform float iPinwheelPetals;
uniform float iQuadMirrorBlend;
uniform float iQuadOffset;
uniform float iQuadInvert;
uniform float iPolarBlend;
uniform float iPolarArms;
uniform float iPolarSpin;
uniform float iSolarizeMix;
uniform float iSolarizeFreq;
uniform float iSolarizePhase;
uniform float iPosterizeMix;
uniform float iPosterizeLevels;
uniform float iPosterizeEdge;

vec2 applyBarrel(vec2 uv, float k) {
  float r2 = dot(uv, uv);
  return uv * (1.0 + k * 0.35 * r2);
}

void main() {
  vec2 res = max(iResolution, vec2(1.0, 1.0));
  float minDim = min(res.x, res.y);
  vec2 fragCoord = vec2(vUv.x * res.x, (1.0 - vUv.y) * res.y);
  vec2 center = 0.5 * res + vec2(iShakeX, iShakeY);
  vec2 uv = (fragCoord - center) / minDim;

  if (iCrtBarrel > 0.001) {
    uv = applyBarrel(uv, iCrtBarrel);
  }

  // MilkDrop 4-way Quad Mirror
  if (iQuadMirrorBlend > 0.005) {
    vec2 qUv = abs(uv - vec2(iQuadOffset));
    uv = mix(uv, qUv, iQuadMirrorBlend);
  }

  // MilkDrop Polar Unwrap projection
  if (iPolarBlend > 0.005) {
    float r = length(uv);
    float a = atan(uv.y, uv.x) / 6.283185 + 0.5;
    vec2 polarUv = vec2(
      fract(a * floor(iPolarArms + 0.5) + iTime * iPolarSpin * 0.15) - 0.5,
      clamp(r * 1.15 - 0.5, -0.5, 0.5)
    );
    uv = mix(uv, polarUv, iPolarBlend);
  }

  // MilkDrop Anamorphic Stretch + Tunnel Pull
  if (abs(iStretchX - 1.0) > 0.005 || abs(iStretchY - 1.0) > 0.005) {
    uv = vec2(uv.x / max(iStretchX, 0.35), uv.y / max(iStretchY, 0.35));
  }
  if (abs(iTunnelZoom - 1.0) > 0.005 || abs(iTunnelPulse) > 0.005) {
    float rad = length(uv);
    float zf = 1.0 + (iTunnelZoom - 1.0) * pow(max(rad, 0.001), iTunnelZoomExp) + iTunnelPulse * (1.0 - rad);
    uv /= max(zf, 0.4);
  }

  // MilkDrop Angular Pinwheel Twist
  if (abs(iPinwheelRot) > 0.005) {
    float rad = length(uv);
    float ang = atan(uv.y, uv.x);
    float rotAng = iPinwheelRot * 0.45 * sin(rad * iPinwheelRadFreq - iTime * 1.6)
                 + iPinwheelRot * 0.18 * cos(ang * floor(iPinwheelPetals + 0.5));
    float cs = cos(rotAng);
    float sn = sin(rotAng);
    uv = vec2(uv.x * cs - uv.y * sn, uv.x * sn + uv.y * cs);
  }

  // Vortex Swirl
  if (abs(iVortexTwist) > 0.001) {
    vec2 orbitCenter = vec2(cos(iTime * 0.9), sin(iTime * 0.7)) * iVortexOrbit;
    vec2 d = uv - orbitCenter;
    float dist = length(d);
    float falloff = smoothstep(iVortexRadius, 0.0, dist);
    float ang = iVortexTwist * falloff;
    float cs = cos(ang);
    float sn = sin(ang);
    d = vec2(d.x * cs - d.y * sn, d.x * sn + d.y * cs);
    uv = d + orbitCenter;
  }

  // Ripple Interference
  if (iRippleAmp > 0.001) {
    float dist = length(uv);
    float wave = sin(dist * iRippleFreq * 3.14159 - iTime * iRippleSpeed * 6.0);
    float atten = exp(-dist * 1.4);
    uv += normalize(uv + vec2(0.0001, 0.0001)) * (wave * iRippleAmp * 0.045 * atten);
  }

  // Wave Fold & Phase Warp + MilkDrop Liquid Warp
  if (iWaveFoldAmp > 0.001) {
    float phase = iTime * iWaveFoldSpeed * 3.0;
    float dx = sin(uv.y * iWaveFoldFreq + phase) * iWaveFoldAmp * 0.05;
    float dy = cos(uv.x * iWaveFoldFreq - phase * 0.8) * iWaveFoldAmp * 0.05;
    uv += vec2(dx, dy);
  }
  if (iMilkWarpAmt > 0.005) {
    float wt = iTime * iMilkWarpSpeed * 1.6;
    float wx = sin(uv.y * iMilkWarpScale * 2.5 + wt) * cos(uv.x * iMilkWarpScale * 1.7 - wt * 0.6);
    float wy = cos(uv.x * iMilkWarpScale * 2.5 - wt * 0.8) * sin(uv.y * iMilkWarpScale * 1.7 + wt * 0.5);
    uv += vec2(wx, wy) * (iMilkWarpAmt * 0.045);
  }

  vec2 sampleCoord = uv * minDim + 0.5 * res;
  vec2 texUv = clamp(vec2(sampleCoord.x / res.x, 1.0 - sampleCoord.y / res.y), vec2(0.0), vec2(1.0));

  vec4 color;
  if (iChromaticPx > 0.25) {
    vec2 dir = vec2(cos(iChromaticAngleRad), sin(iChromaticAngleRad)) * iChromaticPx * iChromaticSpread / res;
    vec2 rUv = clamp(texUv + vec2(dir.x, -dir.y), vec2(0.0), vec2(1.0));
    vec2 bUv = clamp(texUv - vec2(dir.x, -dir.y), vec2(0.0), vec2(1.0));
    vec4 cR = texture2D(uScene, rUv);
    vec4 cG = texture2D(uScene, texUv);
    vec4 cB = texture2D(uScene, bUv);
    color = vec4(cR.r, cG.g, cB.b, max(cG.a, max(cR.a, cB.a)));
  } else {
    color = texture2D(uScene, texUv);
  }

  // MilkDrop Solarize Color Fold
  if (iSolarizeMix > 0.005) {
    vec3 folded = abs(sin(color.rgb * (iSolarizeFreq * 3.14159) + iSolarizePhase));
    color.rgb = mix(color.rgb, folded, iSolarizeMix);
  }

  // MilkDrop Posterize Topographic Contour Bands
  if (iPosterizeMix > 0.005) {
    float lvls = max(2.0, floor(iPosterizeLevels + 0.5));
    vec3 qCol = floor(color.rgb * lvls + 0.5) / lvls;
    float edge = length(color.rgb - qCol) * lvls * iPosterizeEdge;
    color.rgb = mix(color.rgb, clamp(qCol + edge * 0.35, 0.0, 1.0), iPosterizeMix);
  }

  if (iQuadMirrorBlend > 0.005 && iQuadInvert > 0.005) {
    float lum = dot(color.rgb, vec3(0.299, 0.587, 0.114));
    if ((fragCoord.x < center.x && fragCoord.y < center.y) || (fragCoord.x > center.x && fragCoord.y > center.y)) {
      color.rgb = mix(color.rgb, vec3(1.0) - color.rgb * (0.5 + lum * 0.5), iQuadInvert * 0.65);
    }
  }

  if (iCrtDepth > 0.005) {
    float scan = 0.5 + 0.5 * sin(fragCoord.y * (6.28318 / max(2.0, iCrtSpacing)));
    float mask = mix(1.0, 0.45 + 0.55 * scan, iCrtDepth);
    color.rgb *= mask;
  }

  gl_FragColor = vec4(color.rgb, 1.0);
}
`;

class ParticlePool {
  constructor(capacity = 240) {
    this.capacity = capacity;
    this.angles = new Float32Array(capacity);
    this.radii = new Float32Array(capacity);
    this.speeds = new Float32Array(capacity);
    this.colorMix = new Float32Array(capacity);
    this.sizes = new Float32Array(capacity);
    for (let i = 0; i < capacity; i++) {
      this.angles[i] = (i * 2.39996) % (2 * Math.PI);
      this.radii[i] = (i % 100) / 100;
      this.speeds[i] = 0.3 + ((i * 17) % 100) / 100;
      this.colorMix[i] = ((i * 31) % 100) / 100;
      this.sizes[i] = 2 + ((i * 13) % 7);
    }
  }

  step(dtSec, burstVel, orbitalPull, beatPulse, sliceEnergy) {
    const boost = 1 + beatPulse * 2.8 + sliceEnergy * 1.4;
    for (let i = 0; i < this.capacity; i++) {
      this.radii[i] += this.speeds[i] * burstVel * boost * dtSec * 0.35;
      this.angles[i] += orbitalPull * dtSec * (1.2 - this.radii[i] * 0.5);
      if (this.radii[i] > 1.2) {
        this.radii[i] = 0.02 + (i % 19) * 0.005;
      }
    }
  }
}

function compileProgram(gl, vertSrc, fragSrc) {
  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      console.warn('SoundKandee GLSL compile error:', gl.getShaderInfoLog(sh));
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, vertSrc);
  const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('SoundKandee GLSL link error:', gl.getProgramInfoLog(prog));
    return null;
  }
  return prog;
}

class WebGlShaderRunner {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: false })
      || canvas.getContext('experimental-webgl');
    this.ready = false;
    if (!this.gl) return;

    const gl = this.gl;
    this.prog = compileProgram(gl, VERT_SRC, COMPOSITE_FX_FRAG_SRC);
    if (!this.prog) return;

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(this.prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    this.u = {};
    const names = [
      'uScene', 'iResolution', 'iTime',
      'iWaveFoldAmp', 'iWaveFoldFreq', 'iWaveFoldSpeed',
      'iVortexTwist', 'iVortexRadius', 'iVortexOrbit',
      'iRippleAmp', 'iRippleFreq', 'iRippleSpeed',
      'iChromaticPx', 'iChromaticAngleRad', 'iChromaticSpread',
      'iCrtDepth', 'iCrtSpacing', 'iCrtBarrel',
      'iShakeX', 'iShakeY',
      'iMilkWarpAmt', 'iMilkWarpScale', 'iMilkWarpSpeed',
      'iTunnelZoom', 'iTunnelZoomExp', 'iTunnelPulse',
      'iStretchX', 'iStretchY',
      'iPinwheelRot', 'iPinwheelRadFreq', 'iPinwheelPetals',
      'iQuadMirrorBlend', 'iQuadOffset', 'iQuadInvert',
      'iPolarBlend', 'iPolarArms', 'iPolarSpin',
      'iSolarizeMix', 'iSolarizeFreq', 'iSolarizePhase',
      'iPosterizeMix', 'iPosterizeLevels', 'iPosterizeEdge',
    ];
    for (const n of names) this.u[n] = gl.getUniformLocation(this.prog, n);
    this.ready = true;
  }

  render(sourceCanvas, width, height, uniforms) {
    if (!this.ready) return false;
    const gl = this.gl;
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
    gl.viewport(0, 0, width, height);
    gl.useProgram(this.prog);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);
    gl.uniform1i(this.u.uScene, 0);

    gl.uniform2f(this.u.iResolution, width, height);
    gl.uniform1f(this.u.iTime, uniforms.timeSec);
    gl.uniform1f(this.u.iWaveFoldAmp, uniforms.waveFoldAmp);
    gl.uniform1f(this.u.iWaveFoldFreq, uniforms.waveFoldFreq);
    gl.uniform1f(this.u.iWaveFoldSpeed, uniforms.waveFoldSpeed);
    gl.uniform1f(this.u.iVortexTwist, uniforms.vortexTwist);
    gl.uniform1f(this.u.iVortexRadius, uniforms.vortexRadius);
    gl.uniform1f(this.u.iVortexOrbit, uniforms.vortexOrbit);
    gl.uniform1f(this.u.iRippleAmp, uniforms.rippleAmp);
    gl.uniform1f(this.u.iRippleFreq, uniforms.rippleFreq);
    gl.uniform1f(this.u.iRippleSpeed, uniforms.rippleSpeed);
    gl.uniform1f(this.u.iChromaticPx, uniforms.chromaticPx);
    gl.uniform1f(this.u.iChromaticAngleRad, uniforms.chromaticAngleRad);
    gl.uniform1f(this.u.iChromaticSpread, uniforms.chromaticSpread);
    gl.uniform1f(this.u.iCrtDepth, uniforms.crtDepth);
    gl.uniform1f(this.u.iCrtSpacing, uniforms.crtSpacing);
    gl.uniform1f(this.u.iCrtBarrel, uniforms.crtBarrel);
    gl.uniform1f(this.u.iShakeX, uniforms.shakeX);
    gl.uniform1f(this.u.iShakeY, uniforms.shakeY);
    gl.uniform1f(this.u.iMilkWarpAmt, uniforms.milkWarpAmt);
    gl.uniform1f(this.u.iMilkWarpScale, uniforms.milkWarpScale);
    gl.uniform1f(this.u.iMilkWarpSpeed, uniforms.milkWarpSpeed);
    gl.uniform1f(this.u.iTunnelZoom, uniforms.tunnelZoom);
    gl.uniform1f(this.u.iTunnelZoomExp, uniforms.tunnelZoomExp);
    gl.uniform1f(this.u.iTunnelPulse, uniforms.tunnelPulse);
    gl.uniform1f(this.u.iStretchX, uniforms.stretchX);
    gl.uniform1f(this.u.iStretchY, uniforms.stretchY);
    gl.uniform1f(this.u.iPinwheelRot, uniforms.pinwheelRot);
    gl.uniform1f(this.u.iPinwheelRadFreq, uniforms.pinwheelRadFreq);
    gl.uniform1f(this.u.iPinwheelPetals, uniforms.pinwheelPetals);
    gl.uniform1f(this.u.iQuadMirrorBlend, uniforms.quadMirrorBlend);
    gl.uniform1f(this.u.iQuadOffset, uniforms.quadOffset);
    gl.uniform1f(this.u.iQuadInvert, uniforms.quadInvert);
    gl.uniform1f(this.u.iPolarBlend, uniforms.polarBlend);
    gl.uniform1f(this.u.iPolarArms, uniforms.polarArms);
    gl.uniform1f(this.u.iPolarSpin, uniforms.polarSpin);
    gl.uniform1f(this.u.iSolarizeMix, uniforms.solarizeMix);
    gl.uniform1f(this.u.iSolarizeFreq, uniforms.solarizeFreq);
    gl.uniform1f(this.u.iSolarizePhase, uniforms.solarizePhase);
    gl.uniform1f(this.u.iPosterizeMix, uniforms.posterizeMix);
    gl.uniform1f(this.u.iPosterizeLevels, uniforms.posterizeLevels);
    gl.uniform1f(this.u.iPosterizeEdge, uniforms.posterizeEdge);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }
}

class NebulaShaderRunner {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 256;
    this.canvas.height = 256;
    this.gl = this.canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false });
    this.ready = false;
    if (!this.gl) return;
    const gl = this.gl;
    this.prog = compileProgram(gl, VERT_SRC, NEBULA_FRAG_SRC);
    if (!this.prog) return;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(this.prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {};
    for (const n of ['iResolution', 'iTime', 'iTurbulence', 'iWarpFlow', 'iGlowDensity', 'iBass', 'iTreble', 'iColorA', 'iColorB', 'iColorC', 'iOpacity']) {
      this.u[n] = gl.getUniformLocation(this.prog, n);
    }
    this.ready = true;
  }

  render(timeSec, params, frame, palette) {
    if (!this.ready) return null;
    const gl = this.gl;
    const w = this.canvas.width;
    const h = this.canvas.height;
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(this.prog);
    const cA = ColorEngine.samplePalette(palette, 0);
    const cB = ColorEngine.samplePalette(palette, 0.45);
    const cC = ColorEngine.samplePalette(palette, 0.85);
    gl.uniform2f(this.u.iResolution, w, h);
    gl.uniform1f(this.u.iTime, timeSec);
    gl.uniform1f(this.u.iTurbulence, params.primary);
    gl.uniform1f(this.u.iWarpFlow, params.secondary);
    gl.uniform1f(this.u.iGlowDensity, params.tertiary);
    gl.uniform1f(this.u.iBass, Math.max(frame.subBass, params.sliceEnergy));
    gl.uniform1f(this.u.iTreble, frame.treble);
    gl.uniform4f(this.u.iColorA, cA.r, cA.g, cA.b, 1);
    gl.uniform4f(this.u.iColorB, cB.r, cB.g, cB.b, 1);
    gl.uniform4f(this.u.iColorC, cC.r, cC.g, cC.b, 1);
    gl.uniform1f(this.u.iOpacity, clamp(params.opacity, 0, 1));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return this.canvas;
  }
}

export class SoundKandeeRenderer {
  constructor(displayCanvas) {
    this.displayCanvas = displayCanvas;
    this.webgl = new WebGlShaderRunner(displayCanvas);
    this.fallbackCtx = this.webgl.ready ? null : displayCanvas.getContext('2d');
    this.nebulaShader = new NebulaShaderRunner();

    // Offscreen compositing & ping-pong echo canvases
    this.sceneCanvas = document.createElement('canvas');
    this.sceneCtx = this.sceneCanvas.getContext('2d');
    this.echoFront = document.createElement('canvas');
    this.echoFrontCtx = this.echoFront.getContext('2d');
    this.echoBack = document.createElement('canvas');
    this.echoBackCtx = this.echoBack.getContext('2d');

    this.evaluator = new ModulationEvaluator();
    this.particlePool = new ParticlePool(240);
    this.layerRotations = new Map();

    this.elapsedSec = 0;
    this.accumulatedHueDeg = 0;
    this.userZoom = 1;
    this.userPanX = 0;
    this.userPanY = 0;

    // Cross-fade transition state
    this.transition = {
      active: false,
      elapsedSec: 0,
      durationSec: 0.75,
      curve: 'SMOOTHSTEP',
      morphShadersAndPalettes: true,
      outgoingEntries: [],
      outgoingPalette: [],
      outgoingTx: {},
    };
    this.lastEvaluatedPalette = [];
    this.lastActiveTx = {};
    this.liveTelemetry = {};
  }

  get usingWebGl() {
    return this.webgl.ready;
  }

  resetView() {
    this.userZoom = 1;
    this.userPanX = 0;
    this.userPanY = 0;
  }

  triggerTransition(prevLayers, prevColorEngine, transitionConfig) {
    if (!transitionConfig?.enabled || transitionConfig.durationMs <= 0 || !prevLayers?.length) {
      this.transition.active = false;
      this.transition.outgoingEntries = [];
      return;
    }
    const anySolo = prevLayers.some((l) => l.solo && l.enabled);
    const activePrev = prevLayers.filter((l) => l.enabled && (!anySolo || l.solo));
    this.transition = {
      active: activePrev.length > 0,
      elapsedSec: 0,
      durationSec: Math.max(0.05, transitionConfig.durationMs / 1000),
      curve: transitionConfig.curve || 'SMOOTHSTEP',
      morphShadersAndPalettes: transitionConfig.morphShadersAndPalettes !== false,
      outgoingEntries: activePrev.map((layer) => ({
        layer: JSON.parse(JSON.stringify(layer)),
        colorEngine: JSON.parse(JSON.stringify(prevColorEngine)),
        baseWeight: 1,
      })),
      outgoingPalette: [...this.lastEvaluatedPalette],
      outgoingTx: { ...this.lastActiveTx },
    };
  }

  ensureSize(cssW, cssH) {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    const w = Math.max(320, Math.round(cssW * dpr));
    const h = Math.max(200, Math.round(cssH * dpr));
    if (this.sceneCanvas.width !== w || this.sceneCanvas.height !== h) {
      this.sceneCanvas.width = w;
      this.sceneCanvas.height = h;
      const ew = clamp(Math.round(w * 0.65), 240, 1080);
      const eh = clamp(Math.round(h * 0.65), 160, 1080);
      this.echoFront.width = ew;
      this.echoFront.height = eh;
      this.echoBack.width = ew;
      this.echoBack.height = eh;
      this.echoFrontCtx.fillStyle = '#070614';
      this.echoFrontCtx.fillRect(0, 0, ew, eh);
    }
    return { w, h, dpr };
  }

  renderFrame(dtSec, state, audioFrame, tempoSnap) {
    const rect = this.displayCanvas.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return this.liveTelemetry;
    const { w, h, dpr } = this.ensureSize(rect.width, rect.height);

    const safeDt = clamp(dtSec, 0.001, 0.05);
    this.elapsedSec += safeDt;
    const oscTimeSec = tempoSnap.lockVisualOscillators ? tempoSnap.oscillatorTimeSec : this.elapsedSec;
    const driftRate = tempoSnap.lockVisualOscillators ? (tempoSnap.effectiveBpm / 120) : 1;

    const telemetry = {};

    // Transition envelope
    let outGain = 0;
    let inGain = 1;
    let morphT = 1;
    if (this.transition.active) {
      this.transition.elapsedSec += safeDt;
      const rawP = clamp(this.transition.elapsedSec / this.transition.durationSec, 0, 1);
      if (rawP >= 1) {
        this.transition.active = false;
        this.transition.outgoingEntries = [];
      } else {
        const g = PresetTransitionBlender.evaluateGains(rawP, this.transition.curve);
        outGain = g.outgoingGain;
        inGain = g.incomingGain;
        morphT = g.morphT;
      }
    }

    // Evaluate color engine
    const evalPalette = (ce, advanceHue, writeTelemetry) => {
      const hueBase = this.evaluator.evaluate('c_hue', ce.hueShift, audioFrame, audioFrame.overallRms, this.elapsedSec, safeDt, tempoSnap);
      const hueDrift = this.evaluator.evaluate('c_drift', ce.hueDriftSpeed, audioFrame, audioFrame.overallRms, this.elapsedSec, safeDt, tempoSnap);
      const sat = this.evaluator.evaluate('c_sat', ce.saturation, audioFrame, audioFrame.overallRms, this.elapsedSec, safeDt, tempoSnap);
      const luma = this.evaluator.evaluate('c_luma', ce.contrast, audioFrame, audioFrame.overallRms, this.elapsedSec, safeDt, tempoSnap);
      const flash = this.evaluator.evaluate('c_flash', ce.beatFlash, audioFrame, audioFrame.beatPulse, this.elapsedSec, safeDt, tempoSnap);
      if (advanceHue) {
        this.accumulatedHueDeg = (this.accumulatedHueDeg + hueDrift * safeDt * driftRate) % 360;
      }
      if (writeTelemetry) {
        telemetry[ce.hueShift.id] = hueBase;
        telemetry[ce.hueDriftSpeed.id] = hueDrift;
        telemetry[ce.saturation.id] = sat;
        telemetry[ce.contrast.id] = luma;
        telemetry[ce.beatFlash.id] = flash;
      }
      const baseColors = ColorEngine.activeBaseColors(ce);
      return ColorEngine.transformPalette(baseColors, hueBase + this.accumulatedHueDeg, sat, luma, flash);
    };

    const targetPalette = evalPalette(state.colorEngine, true, true);
    const resolvedPalette = this.transition.active
      ? (this.transition.morphShadersAndPalettes
        ? PresetTransitionBlender.lerpPalettes(this.transition.outgoingPalette, targetPalette, morphT)
        : (morphT < 0.5 && this.transition.outgoingPalette.length ? this.transition.outgoingPalette : targetPalette))
      : targetPalette;
    this.lastEvaluatedPalette = resolvedPalette;

    const evalLayer = (prefix, layer, palette, opacityGain, writeTelemetry) => {
      const slice = this.evaluator.evaluateAudioSlice(audioFrame, layer.audioFilter);
      const op = this.evaluator.evaluate(`${prefix}_op`, layer.opacity, audioFrame, slice, this.elapsedSec, safeDt, tempoSnap);
      const sc = this.evaluator.evaluate(`${prefix}_sc`, layer.scale, audioFrame, slice, this.elapsedSec, safeDt, tempoSnap);
      const rotSpeed = this.evaluator.evaluate(`${prefix}_rot`, layer.rotationSpeed, audioFrame, slice, this.elapsedSec, safeDt, tempoSnap);
      const ox = this.evaluator.evaluate(`${prefix}_ox`, layer.offsetX, audioFrame, slice, this.elapsedSec, safeDt, tempoSnap);
      const oy = this.evaluator.evaluate(`${prefix}_oy`, layer.offsetY, audioFrame, slice, this.elapsedSec, safeDt, tempoSnap);
      const p1 = this.evaluator.evaluate(`${prefix}_p1`, layer.primaryParam, audioFrame, slice, this.elapsedSec, safeDt, tempoSnap);
      const p2 = this.evaluator.evaluate(`${prefix}_p2`, layer.secondaryParam, audioFrame, slice, this.elapsedSec, safeDt, tempoSnap);
      const p3 = this.evaluator.evaluate(`${prefix}_p3`, layer.tertiaryParam, audioFrame, slice, this.elapsedSec, safeDt, tempoSnap);

      const prevAng = this.layerRotations.get(layer.id) || 0;
      const nextAng = (prevAng + rotSpeed * safeDt * driftRate) % 360;
      this.layerRotations.set(layer.id, nextAng);

      if (writeTelemetry) {
        telemetry[layer.opacity.id] = op;
        telemetry[layer.scale.id] = sc;
        telemetry[layer.rotationSpeed.id] = rotSpeed;
        telemetry[layer.offsetX.id] = ox;
        telemetry[layer.offsetY.id] = oy;
        telemetry[layer.primaryParam.id] = p1;
        telemetry[layer.secondaryParam.id] = p2;
        telemetry[layer.tertiaryParam.id] = p3;
      }

      if (layer.styleType === 'PARTICLE_STARBURST' && opacityGain > 0.05) {
        this.particlePool.step(safeDt * driftRate, p2, p3, audioFrame.beatPulse, slice);
      }

      return {
        layer,
        palette,
        params: {
          opacity: clamp(op * opacityGain, 0, 1),
          scale: sc,
          rotationDeg: nextAng,
          offsetXNorm: ox,
          offsetYNorm: oy,
          primary: p1,
          secondary: p2,
          tertiary: p3,
          sliceEnergy: slice,
        },
      };
    };

    const evaluatedOutgoing = (this.transition.active && outGain > 0.005)
      ? this.transition.outgoingEntries.map((entry) => {
          const pal = evalPalette(entry.colorEngine, false, false);
          return evalLayer(`out_${entry.layer.id}`, entry.layer, pal, outGain * entry.baseWeight, false);
        })
      : [];

    const anySolo = state.layers.some((l) => l.solo && l.enabled);
    const activeLayers = state.layers.filter((l) => l.enabled && (!anySolo || l.solo));
    const evaluatedIncoming = activeLayers.map((l) => evalLayer(l.id, l, targetPalette, inGain, true));

    // Evaluate transformers
    const quantizeTx = tempoSnap.quantizeTransformerChanges;
    const targetTx = {};
    for (const node of state.transformers) {
      if (!node.enabled) continue;
      const slice = this.evaluator.evaluateAudioSlice(audioFrame, node.audioFilter);
      const amt = this.evaluator.evaluate(`${node.id}_amt`, node.amount, audioFrame, slice, this.elapsedSec, safeDt, tempoSnap, quantizeTx);
      const freq = this.evaluator.evaluate(`${node.id}_freq`, node.frequency, audioFrame, slice, this.elapsedSec, safeDt, tempoSnap, quantizeTx);
      const drift = this.evaluator.evaluate(`${node.id}_drift`, node.phaseOrDrift, audioFrame, slice, this.elapsedSec, safeDt, tempoSnap, quantizeTx);
      telemetry[node.amount.id] = amt;
      telemetry[node.frequency.id] = freq;
      telemetry[node.phaseOrDrift.id] = drift;
      targetTx[node.type] = [amt, freq, drift];
    }

    const activeTx = this.transition.active
      ? (this.transition.morphShadersAndPalettes
        ? PresetTransitionBlender.interpolateTxMaps(this.transition.outgoingTx, targetTx, morphT)
        : (morphT < 0.5 ? this.transition.outgoingTx : targetTx))
      : targetTx;
    this.lastActiveTx = activeTx;
    this.liveTelemetry = telemetry;

    // Render scene into offscreen Canvas2D (with optional ping-pong Feedback Echo)
    const allItems = evaluatedOutgoing.length ? [...evaluatedOutgoing, ...evaluatedIncoming] : evaluatedIncoming;
    const echoCfg = activeTx.FEEDBACK_ECHO && activeTx.FEEDBACK_ECHO[0] > 0.02 ? activeTx.FEEDBACK_ECHO : null;

    const ctx = this.sceneCtx;
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    if (echoCfg) {
      const ew = this.echoBack.width;
      const eh = this.echoBack.height;
      const bCtx = this.echoBackCtx;
      const decay = clamp(echoCfg[0], 0, 0.96);
      const zoomDrift = clamp(echoCfg[1], 0.9, 1.1);
      const spiralRad = (echoCfg[2] * Math.PI) / 180;

      const stretch = activeTx.MILK_ANAMORPHIC_STRETCH;
      const stretchAng = stretch ? (stretch[1] * Math.PI) / 180 : 0;
      const panSpeed = stretch ? stretch[2] : 0;

      bCtx.globalCompositeOperation = 'source-over';
      bCtx.globalAlpha = 1;
      bCtx.fillStyle = '#070614';
      bCtx.fillRect(0, 0, ew, eh);

      bCtx.save();
      bCtx.globalAlpha = decay;
      bCtx.translate(ew * 0.5 + Math.cos(stretchAng) * panSpeed * ew * 0.5, eh * 0.5 + Math.sin(stretchAng) * panSpeed * eh * 0.5);
      bCtx.rotate(spiralRad);
      bCtx.scale(zoomDrift, zoomDrift);
      bCtx.drawImage(this.echoFront, -ew * 0.5, -eh * 0.5, ew, eh);
      bCtx.restore();

      this.drawSpatialScene(bCtx, ew, eh, dpr * (ew / w), allItems, activeTx, audioFrame, oscTimeSec);

      // Swap ping-pong canvases
      const tmpC = this.echoFront;
      const tmpCtx = this.echoFrontCtx;
      this.echoFront = this.echoBack;
      this.echoFrontCtx = this.echoBackCtx;
      this.echoBack = tmpC;
      this.echoBackCtx = tmpCtx;

      ctx.fillStyle = '#070614';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(this.echoFront, 0, 0, w, h);
    } else {
      ctx.fillStyle = '#070614';
      ctx.fillRect(0, 0, w, h);
      this.drawSpatialScene(ctx, w, h, dpr, allItems, activeTx, audioFrame, oscTimeSec);
    }

    // Overlay software/hybrid FX (Ripple geometric rings + Beat Bloom halo & strobe)
    this.drawHybridOverlays(ctx, w, h, dpr, activeTx, resolvedPalette, audioFrame, oscTimeSec);

    // Final GPU WebGL Post-FX composite pass
    const bloom = activeTx.BEAT_BLOOM_STROBE;
    const shakeMag = bloom ? bloom[1] : 0;
    const shakeX = shakeMag > 0.5 ? (Math.random() * 2 - 1) * shakeMag * audioFrame.beatPulse * dpr : 0;
    const shakeY = shakeMag > 0.5 ? (Math.random() * 2 - 1) * shakeMag * audioFrame.beatPulse * dpr : 0;

    if (this.webgl.ready) {
      const wf = activeTx.WAVE_FOLD_WARP;
      const vor = activeTx.VORTEX_SWIRL;
      const rip = activeTx.RIPPLE_INTERFERENCE;
      const rgb = activeTx.CHROMATIC_SPLIT;
      const crt = activeTx.CRT_SCANLINE_WARP;
      const milkWarp = activeTx.MILK_PER_PIXEL_WARP;
      const tunnelPull = activeTx.MILK_RADIAL_TUNNEL_PULL;
      const stretch = activeTx.MILK_ANAMORPHIC_STRETCH;
      const pinwheel = activeTx.MILK_ANGULAR_PINWHEEL;
      const quad = activeTx.MILK_MIRROR_QUAD;
      const polar = activeTx.MILK_POLAR_UNWRAP;
      const solarize = activeTx.MILK_EDGE_SOLARIZE;
      const posterize = activeTx.MILK_POSTERIZE_QUANTIZE;

      const stretchAmt = stretch ? stretch[0] : 1;
      const sx = stretchAmt;
      const sy = stretchAmt > 0.01 ? 1 / stretchAmt : 1;

      this.webgl.render(this.sceneCanvas, w, h, {
        timeSec: oscTimeSec,
        waveFoldAmp: wf ? wf[0] : 0,
        waveFoldFreq: wf ? wf[1] : 6,
        waveFoldSpeed: wf ? wf[2] : 1,
        vortexTwist: vor ? vor[0] : 0,
        vortexRadius: vor ? vor[1] : 0.8,
        vortexOrbit: vor ? vor[2] : 0,
        rippleAmp: rip ? rip[0] : 0,
        rippleFreq: rip ? rip[1] : 10,
        rippleSpeed: rip ? rip[2] : 1.5,
        chromaticPx: rgb ? rgb[0] * dpr : 0,
        chromaticAngleRad: rgb ? (rgb[1] * Math.PI) / 180 : 0,
        chromaticSpread: rgb ? rgb[2] : 1,
        crtDepth: crt ? crt[0] : 0,
        crtSpacing: crt ? crt[1] * dpr : 6,
        crtBarrel: crt ? crt[2] : 0,
        shakeX,
        shakeY,
        milkWarpAmt: milkWarp ? milkWarp[0] : 0,
        milkWarpScale: milkWarp ? milkWarp[1] : 4,
        milkWarpSpeed: milkWarp ? milkWarp[2] : 1,
        tunnelZoom: tunnelPull ? tunnelPull[0] : 1,
        tunnelZoomExp: tunnelPull ? tunnelPull[1] : 1,
        tunnelPulse: tunnelPull ? tunnelPull[2] : 0,
        stretchX: sx,
        stretchY: sy,
        pinwheelRot: pinwheel ? pinwheel[0] : 0,
        pinwheelRadFreq: pinwheel ? pinwheel[1] : 4,
        pinwheelPetals: pinwheel ? pinwheel[2] : 4,
        quadMirrorBlend: quad ? quad[0] : 0,
        quadOffset: quad ? quad[1] : 0,
        quadInvert: quad ? quad[2] : 0,
        polarBlend: polar ? polar[0] : 0,
        polarArms: polar ? polar[1] : 3,
        polarSpin: polar ? polar[2] : 0,
        solarizeMix: solarize ? solarize[0] : 0,
        solarizeFreq: solarize ? solarize[1] : 2.5,
        solarizePhase: solarize ? solarize[2] : 0,
        posterizeMix: posterize ? posterize[0] : 0,
        posterizeLevels: posterize ? posterize[1] : 6,
        posterizeEdge: posterize ? posterize[2] : 0.5,
      });
    } else if (this.fallbackCtx) {
      if (this.displayCanvas.width !== w || this.displayCanvas.height !== h) {
        this.displayCanvas.width = w;
        this.displayCanvas.height = h;
      }
      this.fallbackCtx.drawImage(this.sceneCanvas, shakeX, shakeY, w, h);
    }

    return telemetry;
  }

  drawSpatialScene(ctx, w, h, pxScale, items, activeTx, frame, timeSec) {
    if (!items.length) return;
    const kaleido = activeTx.KALEIDOSCOPE_MIRROR;
    const tile = activeTx.KALEIDO_TILE_MOSAIC;

    const renderList = () => {
      ctx.save();
      ctx.translate(this.userPanX * pxScale, this.userPanY * pxScale);
      ctx.translate(w * 0.5, h * 0.5);
      ctx.scale(this.userZoom, this.userZoom);
      ctx.translate(-w * 0.5, -h * 0.5);
      for (const item of items) {
        this.renderLayer(ctx, w, h, pxScale, item, frame, timeSec);
      }
      ctx.restore();
    };

    if (kaleido && kaleido[0] >= 2) {
      const folds = clamp(Math.round(kaleido[0]), 2, 24);
      const mirrorAngleRad = (kaleido[1] * Math.PI) / 180;
      const wedgeZoom = kaleido[2];
      const stepRad = (Math.PI * 2) / folds;
      const cx = w * 0.5;
      const cy = h * 0.5;
      for (let f = 0; f < folds; f++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(mirrorAngleRad + f * stepRad);
        ctx.scale(f % 2 === 1 ? -wedgeZoom : wedgeZoom, wedgeZoom);
        ctx.translate(-cx, -cy);
        ctx.beginPath();
        ctx.rect(cx, 0, w - cx, h);
        ctx.clip();
        renderList();
        ctx.restore();
      }
    } else if (tile && tile[0] >= 1.5) {
      const grid = clamp(Math.round(tile[0]), 2, 6);
      const marginFrac = tile[1];
      const flipOdd = tile[2] > 0.5;
      const cellW = w / grid;
      const cellH = h / grid;
      for (let gx = 0; gx < grid; gx++) {
        for (let gy = 0; gy < grid; gy++) {
          const left = gx * cellW;
          const top = gy * cellH;
          const padX = cellW * marginFrac;
          const padY = cellH * marginFrac;
          ctx.save();
          ctx.beginPath();
          ctx.rect(left + padX, top + padY, cellW - padX * 2, cellH - padY * 2);
          ctx.clip();
          ctx.translate(left + cellW * 0.5, top + cellH * 0.5);
          const sx = (1 / grid) * (flipOdd && gx % 2 === 1 ? -1 : 1);
          const sy = (1 / grid) * (flipOdd && gy % 2 === 1 ? -1 : 1);
          ctx.scale(sx, sy);
          ctx.translate(-w * 0.5, -h * 0.5);
          renderList();
          ctx.restore();
        }
      }
    } else {
      renderList();
    }
  }

  drawHybridOverlays(ctx, w, h, pxScale, activeTx, palette, frame, timeSec) {
    const ripple = activeTx.RIPPLE_INTERFERENCE;
    if (ripple && ripple[0] > 0.05) {
      const ringCount = clamp(Math.round(ripple[1] * 0.4), 2, 10);
      const maxR = Math.max(w, h) * 0.65;
      const cx = w * 0.5;
      const cy = h * 0.5;
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      for (let r = 0; r < ringCount; r++) {
        const phase = ((timeSec * ripple[2] * 0.45) + r / ringCount) % 1;
        const col = palette[r % Math.max(1, palette.length)] || { r: 0, g: 0.96, b: 0.83 };
        ctx.strokeStyle = ColorEngine.rgbaCss(col, clamp((1 - phase) * ripple[0] * 0.45, 0, 0.65));
        ctx.lineWidth = (1.5 + frame.beatPulse * 4) * pxScale;
        ctx.beginPath();
        ctx.arc(cx, cy, phase * maxR, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    const bloom = activeTx.BEAT_BLOOM_STROBE;
    if (bloom && bloom[0] > 0.02) {
      const haloAlpha = clamp(bloom[0] * (0.18 + frame.beatPulse * 0.55), 0, 0.7);
      const strobeAlpha = clamp(bloom[2] * frame.beatPulse * 0.45, 0, 0.5);
      const primaryGlow = palette[0] || { r: 0, g: 0.96, b: 0.83 };
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
      grad.addColorStop(0, ColorEngine.rgbaCss(primaryGlow, haloAlpha));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      if (strobeAlpha > 0.02) {
        ctx.globalCompositeOperation = 'screen';
        ctx.fillStyle = `rgba(255,255,255,${strobeAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    }
  }

  renderLayer(ctx, w, h, pxScale, item, frame, timeSec) {
    const { layer, params, palette } = item;
    if (params.opacity <= 0.01) return;
    const cx = w * (0.5 + params.offsetXNorm);
    const cy = h * (0.5 + params.offsetYNorm);
    const baseRadius = Math.min(w, h) * 0.44;
    const composite = BlendModeById[layer.blendMode]?.composite || 'screen';

    ctx.save();
    ctx.globalCompositeOperation = composite;
    ctx.translate(cx, cy);
    ctx.rotate((params.rotationDeg * Math.PI) / 180);
    ctx.scale(params.scale, params.scale);

    switch (layer.styleType) {
      case 'OSCILLOSCOPE_RIBBON': this.drawOscilloscopeRibbon(ctx, w, h, pxScale, params, frame, palette, timeSec); break;
      case 'RADIAL_MANDALA': this.drawRadialMandala(ctx, pxScale, params, frame, palette, baseRadius, timeSec); break;
      case 'NEBULA_FLUID': this.drawNebulaFluid(ctx, w, h, params, frame, palette, timeSec); break;
      case 'TUNNEL_WARP_GRID': this.drawTunnelWarpGrid(ctx, w, h, pxScale, params, frame, palette, timeSec); break;
      case 'PARTICLE_STARBURST': this.drawParticleStarburst(ctx, w, h, pxScale, params, palette); break;
      case 'TERRAIN_HORIZON': this.drawTerrainHorizon(ctx, w, h, pxScale, params, frame, palette, timeSec); break;
      case 'HARMONIC_SPIROGRAPH': this.drawHarmonicSpirograph(ctx, pxScale, params, frame, palette, baseRadius, timeSec); break;
      case 'LIQUID_BLOBS': this.drawLiquidBlobs(ctx, params, frame, palette, baseRadius, timeSec); break;
      case 'MILK_WAVE_MATRIX': this.drawMilkWaveMatrix(ctx, w, pxScale, params, frame, palette, baseRadius, timeSec); break;
      case 'MILK_VECTOR_FIELD': this.drawMilkVectorField(ctx, w, h, pxScale, params, frame, palette, baseRadius, timeSec); break;
      case 'MILK_MOTION_SHAPES': this.drawMilkMotionShapes(ctx, pxScale, params, frame, palette, baseRadius, timeSec); break;
      case 'MILK_SOLAR_CORONA': this.drawMilkSolarCorona(ctx, pxScale, params, frame, palette, baseRadius, timeSec); break;
      default: this.drawRadialMandala(ctx, pxScale, params, frame, palette, baseRadius, timeSec);
    }

    ctx.restore();
  }

  drawOscilloscopeRibbon(ctx, w, h, pxScale, params, frame, palette, timeSec) {
    const harmonics = clamp(Math.round(params.primary), 1, 8);
    const ampScale = params.secondary * (0.5 + params.sliceEnergy * 1.4);
    const strokePx = params.tertiary * pxScale;
    const halfW = w * 0.48;
    const halfH = h * 0.28;
    const wave = frame.waveform;
    const count = wave.length;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    for (let hIdx = 0; hIdx < harmonics; hIdx++) {
      const hRatio = hIdx / Math.max(1, harmonics - 1);
      const col = ColorEngine.samplePalette(palette, hRatio);
      const phaseShift = hIdx * 0.55 + timeSec * (0.8 + hIdx * 0.25);
      const ampMul = (1 - hRatio * 0.5) * ampScale;

      ctx.beginPath();
      for (let i = 0; i < count; i += 2) {
        const t = i / (count - 1);
        const x = -halfW + t * (halfW * 2);
        const sample = wave[i];
        const ripple = Math.sin(t * Math.PI * (2 + hIdx * 2) + phaseShift) * (0.08 + params.sliceEnergy * 0.25);
        const y = (sample * ampMul + ripple) * halfH + (hIdx - harmonics * 0.5) * (8 + params.sliceEnergy * 24) * pxScale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = ColorEngine.rgbaCss(col, params.opacity * 0.28);
      ctx.lineWidth = strokePx * 2.5;
      ctx.stroke();

      ctx.strokeStyle = ColorEngine.rgbaCss(col, params.opacity * 0.92);
      ctx.lineWidth = Math.max(1, strokePx * 0.7);
      ctx.stroke();
    }
  }

  drawRadialMandala(ctx, pxScale, params, frame, palette, baseRadius, timeSec) {
    const petals = clamp(Math.round(params.primary), 3, 24);
    const innerR = baseRadius * clamp(params.secondary, 0.05, 0.75);
    const flare = params.tertiary;
    const bands = frame.bands64;
    const stepRad = (2 * Math.PI) / petals;
    ctx.lineJoin = 'round';

    for (let ring = 0; ring <= 1; ring++) {
      const samplesPerPetal = 10;
      const totalSteps = petals * samplesPerPetal;
      const ringRadius = innerR * (1 + ring * 0.65);

      ctx.beginPath();
      for (let i = 0; i <= totalSteps; i++) {
        const idx = i % totalSteps;
        const bandIdx = Math.floor(((idx % (samplesPerPetal * 2)) * bands.length) / (samplesPerPetal * 2));
        const mag = bands[clamp(bandIdx, 0, bands.length - 1)];
        const angle = idx * ((2 * Math.PI) / totalSteps) + timeSec * (0.35 - ring * 0.6);
        const petalShape = Math.abs(Math.sin(((idx % samplesPerPetal) / samplesPerPetal) * Math.PI));
        const r = ringRadius + (mag * 0.75 + params.sliceEnergy * 0.45) * baseRadius * flare * (0.4 + 0.6 * petalShape);
        const px = Math.cos(angle) * r;
        const py = Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      const colA = ColorEngine.samplePalette(palette, ring * 0.45);
      const colB = ColorEngine.samplePalette(palette, 0.8 - ring * 0.3);
      const fillGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, baseRadius * 1.3);
      fillGrad.addColorStop(0, ColorEngine.rgbaCss(colA, params.opacity * 0.22));
      fillGrad.addColorStop(0.6, ColorEngine.rgbaCss(colB, params.opacity * 0.07));
      fillGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = fillGrad;
      ctx.fill();

      ctx.strokeStyle = ColorEngine.rgbaCss(colA, params.opacity * (0.85 - ring * 0.25));
      ctx.lineWidth = (3.2 + frame.beatPulse * 4.2) * pxScale;
      ctx.stroke();
    }

    ctx.lineCap = 'round';
    for (let p = 0; p < petals; p++) {
      const ang = p * stepRad + timeSec * 0.25;
      const mag = bands[(p * 3) % bands.length];
      const rEnd = innerR + baseRadius * (0.35 + mag * flare * 0.9);
      const col = ColorEngine.samplePalette(palette, p / petals);
      ctx.strokeStyle = ColorEngine.rgbaCss(col, params.opacity * 0.75);
      ctx.lineWidth = (2.0 + mag * 3.5) * pxScale;
      ctx.beginPath();
      ctx.moveTo(Math.cos(ang) * innerR * 0.5, Math.sin(ang) * innerR * 0.5);
      ctx.lineTo(Math.cos(ang) * rEnd, Math.sin(ang) * rEnd);
      ctx.stroke();
    }
  }

  drawNebulaFluid(ctx, w, h, params, frame, palette, timeSec) {
    const nebulaCanvas = this.nebulaShader.render(timeSec, params, frame, palette);
    if (nebulaCanvas) {
      const span = Math.max(w, h) * 1.35;
      ctx.drawImage(nebulaCanvas, -span * 0.5, -span * 0.5, span, span);
      return;
    }
    // Canvas2D multi-lobe plasma fallback
    const clouds = 5;
    const maxR = Math.max(w, h) * 0.65;
    for (let i = 0; i < clouds; i++) {
      const ang = timeSec * params.secondary * 0.5 + i * ((2 * Math.PI) / clouds);
      const dist = maxR * 0.22 * (0.5 + params.sliceEnergy);
      const cx = Math.cos(ang) * dist;
      const cy = Math.sin(ang * 1.3) * dist;
      const r = maxR * (0.45 + 0.2 * Math.sin(timeSec + i)) * clamp(params.tertiary, 0.4, 1.5);
      const col = ColorEngine.samplePalette(palette, i / clouds);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, ColorEngine.rgbaCss(col, params.opacity * 0.45));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawTunnelWarpGrid(ctx, w, h, pxScale, params, frame, palette, timeSec) {
    const rings = clamp(Math.round(params.primary), 6, 32);
    const warpSpeed = params.secondary;
    const twistDeg = params.tertiary;
    const sides = 8;
    const maxR = Math.max(w, h) * 0.78;
    const travel = ((timeSec * warpSpeed * 0.65) % 1 + 1) % 1;

    let prevVerts = null;
    for (let rIdx = 0; rIdx < rings; rIdx++) {
      const depth = ((rIdx / rings) + travel) % 1;
      const perspective = depth * depth;
      const band = frame.bands64[(rIdx * 2) % frame.bands64.length];
      const radius = (0.04 + perspective * 0.96) * maxR * (1 + band * 0.16);
      const rotRad = (twistDeg * (1 - depth) * Math.PI) / 180;
      const col = ColorEngine.samplePalette(palette, depth);
      const alpha = clamp(params.opacity * (0.15 + depth * 0.85), 0, 1);

      const verts = [];
      ctx.beginPath();
      for (let s = 0; s < sides; s++) {
        const a = rotRad + s * ((2 * Math.PI) / sides);
        const wobble = 1 + frame.waveform[(s * 24) % frame.waveform.length] * 0.14 * params.sliceEnergy;
        const vx = Math.cos(a) * radius * wobble;
        const vy = Math.sin(a) * radius * wobble;
        verts.push([vx, vy]);
        if (s === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
      ctx.strokeStyle = ColorEngine.rgbaCss(col, alpha);
      ctx.lineWidth = (1.2 + perspective * 3.5) * pxScale;
      ctx.stroke();

      if (prevVerts) {
        ctx.strokeStyle = ColorEngine.rgbaCss(col, alpha * 0.4);
        ctx.lineWidth = 1.2 * pxScale;
        ctx.beginPath();
        for (let s = 0; s < sides; s++) {
          const dCur = verts[s][0] * verts[s][0] + verts[s][1] * verts[s][1];
          const dPre = prevVerts[s][0] * prevVerts[s][0] + prevVerts[s][1] * prevVerts[s][1];
          if (dCur > dPre) {
            ctx.moveTo(prevVerts[s][0], prevVerts[s][1]);
            ctx.lineTo(verts[s][0], verts[s][1]);
          }
        }
        ctx.stroke();
      }
      prevVerts = verts;
    }
  }

  drawParticleStarburst(ctx, w, h, pxScale, params, palette) {
    const count = clamp(Math.round(params.primary), 24, this.particlePool.capacity);
    const maxR = Math.max(w, h) * 0.6;
    const pool = this.particlePool;
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const r = pool.radii[i] * maxR;
      const ang = pool.angles[i];
      const px = Math.cos(ang) * r;
      const py = Math.sin(ang) * r;
      const tailR = Math.max(0, r - (12 + params.secondary * 18) * pxScale);
      const tx = Math.cos(ang) * tailR;
      const ty = Math.sin(ang) * tailR;
      const col = ColorEngine.samplePalette(palette, pool.colorMix[i]);
      const fade = clamp(1 - pool.radii[i] / 1.2, 0, 1);
      const alpha = clamp(params.opacity * fade, 0, 1);

      ctx.strokeStyle = ColorEngine.rgbaCss(col, alpha * 0.65);
      ctx.lineWidth = pool.sizes[i] * 0.55 * pxScale;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(px, py);
      ctx.stroke();

      ctx.fillStyle = ColorEngine.rgbaCss(col, alpha);
      ctx.beginPath();
      ctx.arc(px, py, pool.sizes[i] * (0.6 + params.sliceEnergy * 0.9) * pxScale, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawTerrainHorizon(ctx, w, h, pxScale, params, frame, palette, timeSec) {
    const rows = clamp(Math.round(params.primary), 6, 28);
    const peakHeight = params.secondary * h * 0.14;
    const tilt = params.tertiary;
    const halfW = w * 0.52;
    const topY = -h * 0.25 * tilt;
    const bottomY = h * 0.45;
    ctx.lineJoin = 'round';

    for (let row = 0; row < rows; row++) {
      const depth = row / Math.max(1, rows - 1);
      const scroll = ((timeSec * 0.6 + depth) % 1 + 1) % 1;
      const yBase = topY + (bottomY - topY) * (scroll * scroll);
      const rowWidth = halfW * (0.35 + scroll * 0.85);
      const col = ColorEngine.samplePalette(palette, scroll);
      const alpha = clamp(params.opacity * (0.25 + scroll * 0.75), 0, 1);

      ctx.beginPath();
      const cols = 32;
      for (let c = 0; c <= cols; c++) {
        const u = c / cols;
        const x = -rowWidth + u * rowWidth * 2;
        const bandIdx = clamp(Math.floor((1 - Math.abs(u - 0.5) * 2) * 48), 0, frame.bands64.length - 1);
        const ridge = frame.bands64[bandIdx] * peakHeight * (0.4 + scroll * 0.8);
        const y = yBase - ridge;
        if (c === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = ColorEngine.rgbaCss(col, alpha);
      ctx.lineWidth = (1.5 + scroll * 2.2) * pxScale;
      ctx.stroke();
    }
  }

  drawHarmonicSpirograph(ctx, pxScale, params, frame, palette, baseRadius, timeSec) {
    const ratio = clamp(params.primary, 2, 14);
    const lobeDepth = params.secondary;
    const steps = clamp(Math.round(params.tertiary), 80, 360);
    const R = baseRadius * 0.62;
    const r = R / ratio;
    const d = r * (0.8 + lobeDepth * (0.8 + params.sliceEnergy * 1.2));
    const phase = timeSec * 0.8;

    ctx.beginPath();
    for (let i = 0; i <= steps; i++) {
      const theta = (i / steps) * 4 * Math.PI + phase;
      const waveMod = 1 + frame.waveform[i % frame.waveform.length] * 0.18 * params.sliceEnergy;
      const x = ((R - r) * Math.cos(theta) + d * Math.cos(((R - r) / r) * theta)) * waveMod;
      const y = ((R - r) * Math.sin(theta) - d * Math.sin(((R - r) / r) * theta)) * waveMod;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    const grad = ctx.createLinearGradient(-baseRadius, -baseRadius, baseRadius, baseRadius);
    grad.addColorStop(0, ColorEngine.rgbaCss(ColorEngine.samplePalette(palette, 0), params.opacity));
    grad.addColorStop(0.5, ColorEngine.rgbaCss(ColorEngine.samplePalette(palette, 0.5), params.opacity));
    grad.addColorStop(1, ColorEngine.rgbaCss(ColorEngine.samplePalette(palette, 1), params.opacity));
    ctx.strokeStyle = grad;
    ctx.lineWidth = (2.5 + frame.beatPulse * 3.5) * pxScale;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  drawLiquidBlobs(ctx, params, frame, palette, baseRadius, timeSec) {
    const count = clamp(Math.round(params.primary), 3, 16);
    const wobble = params.secondary;
    const radiusMul = params.tertiary;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const band = frame.bands64[(i * 4) % frame.bands64.length];
      const orbitAng = timeSec * (0.4 + t * 0.5) + i * ((2 * Math.PI) / count);
      const orbitDist = baseRadius * (0.28 + 0.35 * Math.sin(timeSec * 0.7 + i)) * wobble;
      const cx = Math.cos(orbitAng) * orbitDist;
      const cy = Math.sin(orbitAng * 1.15) * orbitDist;
      const r = Math.max(4, baseRadius * (0.22 + band * 0.45) * radiusMul);
      const col = ColorEngine.samplePalette(palette, t);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      grad.addColorStop(0, ColorEngine.rgbaCss(col, params.opacity * 0.78));
      grad.addColorStop(0.55, ColorEngine.rgbaCss(col, params.opacity * 0.25));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawMilkWaveMatrix(ctx, w, pxScale, params, frame, palette, baseRadius, timeSec) {
    const mode = clamp(Math.round(params.primary), 0, 4);
    const mystery = params.secondary;
    const glowPx = params.tertiary * pxScale;
    const wave = frame.waveform;
    const count = wave.length;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (mode !== 3) ctx.beginPath();

    for (let i = 0; i < count; i += 2) {
      const t = i / (count - 1);
      const s = wave[i];
      const sLag = wave[(i + 32) % count];
      let x = 0;
      let y = 0;

      if (mode === 0) {
        const ang = t * 2 * Math.PI + timeSec * 0.4;
        const r = baseRadius * (0.45 + s * 0.45 * mystery + params.sliceEnergy * 0.25);
        x = Math.cos(ang) * r;
        y = Math.sin(ang) * r;
      } else if (mode === 1) {
        const ang = t * 2 * Math.PI * mystery + timeSec * 0.5;
        x = (s * 0.65 + Math.cos(ang) * 0.35) * baseRadius * 1.15;
        y = (sLag * 0.65 + Math.sin(ang * 1.5) * 0.35) * baseRadius * 1.15;
      } else if (mode === 2) {
        x = (t - 0.5) * w * 0.85;
        y = s * baseRadius * 0.85 * mystery * Math.sin(t * Math.PI);
      } else if (mode === 3) {
        const ang = t * 4 * Math.PI * mystery + timeSec * 0.6;
        const r = baseRadius * (0.12 + t * 0.95) * (1 + s * 0.4);
        x = Math.cos(ang) * r;
        y = Math.sin(ang) * r;
      } else {
        const ang = t * 2 * Math.PI + timeSec * 0.3;
        const r = baseRadius * (0.35 + 0.55 * Math.abs(Math.cos(ang * (2 + mystery))) + s * 0.35);
        x = Math.cos(ang) * r;
        y = Math.sin(ang) * r;
      }

      if (mode === 3) {
        const col = ColorEngine.samplePalette(palette, t);
        ctx.fillStyle = ColorEngine.rgbaCss(col, params.opacity * 0.9);
        ctx.beginPath();
        ctx.arc(x, y, Math.max(1.5, glowPx * (0.35 + Math.abs(s))), 0, Math.PI * 2);
        ctx.fill();
      } else {
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
    }

    if (mode !== 3) {
      if (mode === 0 || mode === 4) ctx.closePath();
      const grad = ctx.createLinearGradient(-baseRadius, -baseRadius, baseRadius, baseRadius);
      grad.addColorStop(0, ColorEngine.rgbaCss(ColorEngine.samplePalette(palette, 0), params.opacity));
      grad.addColorStop(0.5, ColorEngine.rgbaCss(ColorEngine.samplePalette(palette, 0.5), params.opacity));
      grad.addColorStop(1, ColorEngine.rgbaCss(ColorEngine.samplePalette(palette, 1), params.opacity));
      ctx.strokeStyle = grad;
      ctx.lineWidth = glowPx * 1.4;
      ctx.stroke();

      ctx.strokeStyle = `rgba(255,255,255,${clamp(params.opacity * 0.65, 0, 1).toFixed(3)})`;
      ctx.lineWidth = Math.max(1.2, glowPx * 0.35);
      ctx.stroke();
    }
  }

  drawMilkVectorField(ctx, w, h, pxScale, params, frame, palette, baseRadius, timeSec) {
    const count = clamp(Math.round(params.primary), 18, 120);
    const curlForce = params.secondary;
    const trailLen = params.tertiary * baseRadius * 0.24;
    const cols = 10;
    const rows = Math.max(3, Math.floor(count / cols));
    ctx.lineCap = 'round';

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const u = (c + 0.5) / cols - 0.5;
        const v = (r + 0.5) / rows - 0.5;
        const sx = u * w * 0.88;
        const sy = v * h * 0.78;
        const band = frame.bands64[(r * cols + c) % frame.bands64.length];
        const ang = Math.sin(u * 4.5 * curlForce + timeSec * 1.1) * Math.PI
          + Math.cos(v * 4.5 * curlForce - timeSec * 0.9) * Math.PI * 0.6
          + band * 2.5;
        const len = trailLen * (0.4 + band * 1.4 + params.sliceEnergy * 0.6);
        const ex = sx + Math.cos(ang) * len;
        const ey = sy + Math.sin(ang) * len;
        const mx = (sx + ex) * 0.5 + Math.cos(ang + 1.1) * len * 0.28;
        const my = (sy + ey) * 0.5 + Math.sin(ang + 1.1) * len * 0.28;

        const col = ColorEngine.samplePalette(palette, (r + c) / (rows + cols));
        ctx.strokeStyle = ColorEngine.rgbaCss(col, params.opacity * (0.35 + band * 0.65));
        ctx.lineWidth = (1.6 + band * 3.5) * pxScale;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(mx, my, ex, ey);
        ctx.stroke();
      }
    }
  }

  drawMilkMotionShapes(ctx, pxScale, params, frame, palette, baseRadius, timeSec) {
    const sides = clamp(Math.round(params.primary), 3, 12);
    const nested = clamp(Math.round(params.secondary), 1, 7);
    const twistDeg = params.tertiary;
    ctx.lineJoin = 'round';

    for (let n = 0; n < nested; n++) {
      const ratio = (n + 1) / nested;
      const band = frame.bands64[(n * 8) % frame.bands64.length];
      const r = baseRadius * (0.2 + ratio * 0.72) * (1 + band * 0.28 + frame.beatPulse * 0.16);
      const rotRad = ((twistDeg * ratio + timeSec * (18 - n * 6)) * Math.PI) / 180;
      const col = ColorEngine.samplePalette(palette, ratio);

      ctx.beginPath();
      for (let s = 0; s < sides; s++) {
        const a = rotRad + s * ((2 * Math.PI) / sides);
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (s === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      grad.addColorStop(0, ColorEngine.rgbaCss(col, params.opacity * 0.24));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.strokeStyle = ColorEngine.rgbaCss(col, params.opacity * 0.9);
      ctx.lineWidth = (2.2 + band * 4.5) * pxScale;
      ctx.stroke();
    }
  }

  drawMilkSolarCorona(ctx, pxScale, params, frame, palette, baseRadius, timeSec) {
    const arcs = clamp(Math.round(params.primary), 8, 48);
    const reach = params.secondary;
    const curvature = params.tertiary;
    const innerR = baseRadius * 0.24;
    ctx.lineCap = 'round';

    for (let i = 0; i < arcs; i++) {
      const t = i / arcs;
      const band = frame.bands64[Math.floor((i * 64) / arcs) % frame.bands64.length];
      const a0 = t * 2 * Math.PI + timeSec * 0.35;
      const a1 = a0 + curvature * 0.65 + (band - 0.3) * 0.4;
      const outerR = innerR + baseRadius * (0.28 + band * 0.95 * reach + params.sliceEnergy * 0.35);
      const sx = Math.cos(a0) * innerR;
      const sy = Math.sin(a0) * innerR;
      const ex = Math.cos(a1) * outerR;
      const ey = Math.sin(a1) * outerR;
      const cx = Math.cos((a0 + a1) * 0.5 + curvature * 0.5) * (innerR + outerR) * 0.55;
      const cy = Math.sin((a0 + a1) * 0.5 + curvature * 0.5) * (innerR + outerR) * 0.55;

      const col = ColorEngine.samplePalette(palette, t);
      ctx.strokeStyle = ColorEngine.rgbaCss(col, params.opacity * (0.4 + band * 0.6));
      ctx.lineWidth = (1.8 + band * 4.0) * pxScale;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(cx, cy, ex, ey);
      ctx.stroke();
    }
  }
}
