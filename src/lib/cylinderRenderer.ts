import { drawImageCover } from './cropMath';
import {
  computeCylinderHorizon,
  computeViewportScale,
  getSlotStep,
  modIndex,
  nearestVirtualSlot,
  projectCylinderPoint,
  type CylinderConfig,
} from './cylinderMath';

export interface CylinderCardSpec {
  id: string;
  year: string;
  city: string;
  frameCode: string;
  stockLabel: string;
  photo: string;
  cardBgHex: string;
  cardBorderHex: string;
  activeBorderHex: string;
  innerBorderHex: string;
  sprocketColor: string;
  sprocketActiveColor: string;
  yearColor: string;
  cityColor: string;
  stockColor: string;
}

export interface CylinderRenderState {
  rotation: number;
  tiltOffset: number;
  hoveredVirtualSlot: number | null;
  /** Subtle overall opacity fade-in (0..1) */
  globalAlpha: number;
  /** Dynamic kinetic motion-blur strength during spins/drags/scroll (0..1) */
  motionBlur?: number;
  /** Signed direction of film travel for directional blur & lens fringe (-1..1) */
  motionDir?: number;
  /** Elapsed time in seconds for subtle living celluloid sheen */
  timeSec?: number;
}

export interface CylinderRendererBackend {
  readonly mode: 'webgl' | '2d';
  resize: (cssWidth: number, cssHeight: number, dpr: number) => void;
  setCardTextures: (canvases: HTMLCanvasElement[]) => void;
  render: (state: CylinderRenderState) => void;
  destroy: () => void;
}

const DESIGN_WIDTH = 960;
const DESIGN_HEIGHT = 720;
const POT_TEXTURE_SIZE = 1024; // Power-of-two texture enables hardware mipmaps + anisotropic filtering
const CARD_ASPECT = DESIGN_WIDTH / DESIGN_HEIGHT; // 1.3333 (4:3 35mm mount)

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function hexToRgbNormalized(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16) / 255;
    const g = parseInt(clean[1] + clean[1], 16) / 255;
    const b = parseInt(clean[2] + clean[2], 16) / 255;
    return [r, g, b];
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16) / 255;
    const g = parseInt(clean.slice(2, 4), 16) / 255;
    const b = parseInt(clean.slice(4, 6), 16) / 255;
    return [r, g, b];
  }
  return [0.1, 0.1, 0.1];
}

/**
 * Paints a single crisp HiDPI 35mm heritage film card onto an offscreen canvas
 * so the entire physical film frame (sprockets, inner photo gate, amber negative
 * code, and margin typography) curves seamlessly along the 3D cylinder.
 */
export function renderEraCardCanvas(
  spec: CylinderCardSpec,
  photo: HTMLImageElement | null,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = POT_TEXTURE_SIZE;
  canvas.height = POT_TEXTURE_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  // Map logical 960x720 card design cleanly into 1024x1024 POT texture space
  ctx.scale(POT_TEXTURE_SIZE / DESIGN_WIDTH, POT_TEXTURE_SIZE / DESIGN_HEIGHT);

  const TEX_WIDTH = DESIGN_WIDTH;
  const TEX_HEIGHT = DESIGN_HEIGHT;

  // 1. Era-specific celluloid / archival paper body
  ctx.fillStyle = spec.cardBgHex;
  ctx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  // Subtle paper/celluloid top sheen gradient
  const bodyGrad = ctx.createLinearGradient(0, 0, 0, TEX_HEIGHT);
  bodyGrad.addColorStop(0, 'rgba(255, 250, 240, 0.05)');
  bodyGrad.addColorStop(0.5, 'rgba(255, 250, 240, 0)');
  bodyGrad.addColorStop(1, 'rgba(0, 0, 0, 0.05)');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(0, 0, TEX_WIDTH, TEX_HEIGHT);

  const padX = 28;
  const topSprocketY = 20;
  const sprocketH = 22;
  const sprocketCount = 7;
  const sprocketGap = 20;
  const trackW = TEX_WIDTH - padX * 2;
  const sprocketW = (trackW - sprocketGap * (sprocketCount - 1)) / sprocketCount;

  // 2. Top 35mm Sprocket Perforations
  ctx.fillStyle = spec.sprocketActiveColor;
  for (let i = 0; i < sprocketCount; i++) {
    const sx = padX + i * (sprocketW + sprocketGap);
    drawRoundedRect(ctx, sx, topSprocketY, sprocketW, sprocketH, 5);
    ctx.fill();
  }

  // 3. Inner 35mm Film Gate (classic 3:2-inspired wide photographic gate)
  const gateX = padX;
  const gateY = 60;
  const gateW = TEX_WIDTH - padX * 2;
  const gateH = 528;

  ctx.save();
  drawRoundedRect(ctx, gateX, gateY, gateW, gateH, 6);
  ctx.clip();

  ctx.fillStyle = '#0E0D0C';
  ctx.fillRect(gateX, gateY, gateW, gateH);

  if (photo && photo.complete && photo.naturalWidth > 0) {
    drawImageCover(
      ctx,
      photo,
      photo.naturalWidth,
      photo.naturalHeight,
      gateX,
      gateY,
      gateW,
      gateH,
      false,
    );
  } else {
    // Clean darkroom placeholder while image finishes loading
    const phGrad = ctx.createLinearGradient(gateX, gateY, gateX, gateY + gateH);
    phGrad.addColorStop(0, '#24211D');
    phGrad.addColorStop(1, '#161411');
    ctx.fillStyle = phGrad;
    ctx.fillRect(gateX, gateY, gateW, gateH);
  }

  // Subtle darkroom vignette inside gate edges
  const vig = ctx.createRadialGradient(
    gateX + gateW * 0.5,
    gateY + gateH * 0.45,
    gateW * 0.25,
    gateX + gateW * 0.5,
    gateY + gateH * 0.5,
    gateW * 0.72,
  );
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(0, 0, 0, 0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(gateX, gateY, gateW, gateH);

  // Amber negative frame code top-left inside photo gate
  ctx.font = '600 24px "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = '#E5C478';
  ctx.fillText(spec.frameCode, gateX + 20, gateY + 18);
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.restore();

  // Hairline inner gate frame border
  ctx.strokeStyle = spec.innerBorderHex;
  ctx.lineWidth = 2;
  drawRoundedRect(ctx, gateX + 1, gateY + 1, gateW - 2, gateH - 2, 6);
  ctx.stroke();

  // 4. Film Margin Caption Bar
  const captionY = gateY + gateH + 22;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  // Year (mono uppercase)
  ctx.font = '600 24px "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';
  ctx.fillStyle = spec.yearColor;
  ctx.fillText(spec.year.toUpperCase(), padX + 4, captionY);

  // City / Location
  ctx.font = '500 28px "IBM Plex Sans", system-ui, -apple-system, sans-serif';
  ctx.fillStyle = spec.cityColor;
  ctx.fillText(spec.city, padX + 4, captionY + 30);

  // Film Stock Code (right aligned)
  ctx.font = '500 22px "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = spec.stockColor;
  ctx.fillText(spec.stockLabel.toUpperCase(), TEX_WIDTH - padX - 4, captionY + 32);

  // 5. Bottom 35mm Sprocket Perforations
  const botSprocketY = TEX_HEIGHT - 20 - sprocketH;
  ctx.fillStyle = spec.sprocketActiveColor;
  for (let i = 0; i < sprocketCount; i++) {
    const sx = padX + i * (sprocketW + sprocketGap);
    drawRoundedRect(ctx, sx, botSprocketY, sprocketW, sprocketH, 5);
    ctx.fill();
  }

  // 6. Subtle outer card hairline border
  ctx.strokeStyle = spec.cardBorderHex;
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, TEX_WIDTH - 4, TEX_HEIGHT - 4);

  return canvas;
}

/* ============================================================================
 * TIER 1: ZERO-DEPENDENCY NATIVE WEBGL CYLINDER RENDERER
 * ============================================================================ */

const VERTEX_SHADER_SRC = `
  precision highp float;

  attribute vec2 aUv;

  uniform float uTheta;
  uniform float uRadius;
  uniform float uPanelArc;
  uniform float uPanelHeight;
  uniform float uTilt;
  uniform float uPerspective;
  uniform float uVerticalShift;
  uniform vec2 uScaleClip;
  uniform vec2 uCenterClip;
  uniform float uVertShadowPass;

  varying vec2 vUv;
  varying float vAngle;

  void main() {
    vUv = aUv;

    float arcScale = mix(1.0, 1.032, uVertShadowPass);
    float heightScale = mix(1.0, 1.045, uVertShadowPass);
    float yDrop = mix(0.0, 0.022, uVertShadowPass);

    float angle = uTheta + (aUv.x - 0.5) * (uPanelArc * arcScale);
    vAngle = angle;

    float sinA = sin(angle);
    float cosA = cos(angle);
    float sinT = sin(uTilt);
    float cosT = cos(uTilt);

    float worldX = uRadius * sinA;
    float worldY = (aUv.y - 0.5) * (uPanelHeight * heightScale) + uRadius * cosA * sinT + yDrop;
    float worldZ = uRadius * cosA * cosT - uRadius;

    float w = (uPerspective - worldZ) / uPerspective;
    float projX = worldX / w;
    float projY = worldY / w - uVerticalShift;

    float clipX = projX * uScaleClip.x + uCenterClip.x;
    float clipY = -(projY * uScaleClip.y + uCenterClip.y);

    // Multiply by w so WebGL executes hardware perspective-correct varying interpolation
    gl_Position = vec4(clipX * w, clipY * w, 0.0, w);
  }
`;

const FRAGMENT_SHADER_SRC = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
  #else
    precision mediump float;
  #endif

  uniform sampler2D uTexture;
  uniform float uHorizon;
  uniform float uCardAspect;
  uniform float uAaWidth;
  uniform float uFocus;
  uniform float uHover;
  uniform float uGlobalAlpha;
  uniform float uFragShadowPass;
  uniform vec3 uActiveBorderColor;
  uniform float uMotionBlur;
  uniform float uMotionDir;
  uniform float uTime;

  varying vec2 vUv;
  varying float vAngle;

  void main() {
    float absAngle = abs(vAngle);
    if (absAngle > uHorizon) {
      discard;
    }

    float angleRatio = clamp(absAngle / max(0.001, uHorizon), 0.0, 1.0);
    // Soft feathered horizon roll-off
    float horizonAlpha = 1.0 - smoothstep(uHorizon - 0.14, uHorizon, absAngle);

    // Analytical rounded-rectangle SDF in aspect-normalized card space
    vec2 halfSize = vec2(uCardAspect * 0.5, 0.5);
    float radius = mix(0.026, 0.055, uFragShadowPass);
    vec2 p = (vUv - 0.5) * vec2(uCardAspect, 1.0);
    vec2 q = abs(p) - (halfSize - vec2(radius));
    float sdf = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;

    if (uFragShadowPass > 0.5) {
      float softShadow = 1.0 - smoothstep(-0.055, 0.02, sdf);
      float shadowOpacity = mix(0.09, 0.22, uFocus) * softShadow * horizonAlpha * uGlobalAlpha;
      gl_FragColor = vec4(0.094, 0.090, 0.082, shadowOpacity);
      return;
    }

    float cornerAlpha = 1.0 - smoothstep(-uAaWidth, uAaWidth, sdf);
    if (cornerAlpha < 0.004) {
      discard;
    }

    // Optical shallow depth-of-field on receding curved side frames (hover racks back toward focus)
    float peripheralDepth = smoothstep(0.14, 0.92, angleRatio);
    float hoverRack = 1.0 - uHover * 0.68;
    float dofBlur = clamp(pow(1.0 - uFocus, 1.3) * 0.62 + peripheralDepth * 0.64, 0.0, 1.0) * hoverRack;
    float spinBlur = clamp(uMotionBlur, 0.0, 1.0);
    float totalBlur = clamp(dofBlur + spinBlur * 0.85, 0.0, 1.35);

    // Hardware mipmap LOD bias + 5-tap optical bokeh / directional motion-blur kernel
    float lodBias = totalBlur * 2.35;
    float spreadX = dofBlur * 0.0115 + spinBlur * 0.028;
    float spreadY = dofBlur * 0.0075 + spinBlur * 0.0025;

    vec4 c0 = texture2D(uTexture, vUv, lodBias);
    vec4 tex = c0;
    if (totalBlur > 0.03) {
      vec2 uvL = clamp(vUv + vec2(-spreadX, spreadY * 0.35), 0.002, 0.998);
      vec2 uvR = clamp(vUv + vec2(spreadX, -spreadY * 0.35), 0.002, 0.998);
      vec2 uvT = clamp(vUv + vec2(spreadX * 0.25, -spreadY), 0.002, 0.998);
      vec2 uvB = clamp(vUv + vec2(-spreadX * 0.25, spreadY), 0.002, 0.998);

      vec4 cL = texture2D(uTexture, uvL, lodBias + 0.35);
      vec4 cR = texture2D(uTexture, uvR, lodBias + 0.35);
      vec4 cT = texture2D(uTexture, uvT, lodBias + 0.35);
      vec4 cB = texture2D(uTexture, uvB, lodBias + 0.35);

      tex = c0 * 0.36 + (cL + cR) * 0.21 + (cT + cB) * 0.11;

      // Subtle 35mm optical chromatic edge separation during spin & deep peripheral defocus
      float chromaAmt = spinBlur * 0.0068 + peripheralDepth * 0.0026 * hoverRack;
      if (chromaAmt > 0.0006) {
        float dir = abs(uMotionDir) > 0.05 ? sign(uMotionDir) : 1.0;
        vec2 cShift = vec2(chromaAmt * dir, 0.0);
        float rCh = texture2D(uTexture, clamp(vUv + cShift, 0.002, 0.998), lodBias).r;
        float bCh = texture2D(uTexture, clamp(vUv - cShift, 0.002, 0.998), lodBias).b;
        float chromaMix = clamp(spinBlur * 0.72 + peripheralDepth * 0.32, 0.0, 0.78);
        tex.r = mix(tex.r, rCh, chromaMix);
        tex.b = mix(tex.b, bCh, chromaMix);
      }
    }

    // Atmospheric depth luminance & warm stone mist dissolve toward far curved edges
    float lumaFactor = mix(0.84, 1.0, max(uFocus, uHover * 0.72));
    vec3 color = tex.rgb * lumaFactor;

    // Soft living projector sheen sweeping gently across the active 35mm glossy celluloid
    if (uFocus > 0.04) {
      float sweepX = 0.5 + sin(uTime * 0.65) * 0.16;
      float sweepY = 0.24 + cos(uTime * 0.45) * 0.06;
      float distSheen = length((vUv - vec2(sweepX, sweepY)) * vec2(0.95, 1.3));
      float sheen = (1.0 - smoothstep(0.0, 0.72, distSheen)) * 0.095 * uFocus;
      color += vec3(1.0, 0.955, 0.84) * sheen;
    }

    // Blend far-curving outer edges gently toward warm matte stone (#EAE5DA)
    vec3 stoneMist = vec3(0.918, 0.898, 0.855);
    float mistWeight = smoothstep(0.54, 0.98, angleRatio) * 0.42 * hoverRack;
    color = mix(color, stoneMist, mistWeight);

    // Crisp hairline active border accent when card sits in the center spotlight
    float borderThickness = 0.0075;
    float borderBand = smoothstep(-borderThickness - uAaWidth, -borderThickness + uAaWidth, sdf);
    float borderWeight = clamp(uFocus * 0.88 + uHover * 0.45, 0.0, 1.0);
    color = mix(color, uActiveBorderColor, borderBand * borderWeight);

    float depthFade = mix(0.76, 1.0, max(uFocus, uHover * 0.82));
    float alpha = tex.a * cornerAlpha * horizonAlpha * depthFade * uGlobalAlpha;
    gl_FragColor = vec4(color, alpha);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('[KOMA Cylinder] Shader compile failed:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function buildSubdividedQuadGeometry(segX: number, segY: number): {
  uvs: Float32Array;
  indices: Uint16Array;
} {
  const vertsX = segX + 1;
  const vertsY = segY + 1;
  const uvs = new Float32Array(vertsX * vertsY * 2);
  let ptr = 0;
  for (let iy = 0; iy <= segY; iy++) {
    const v = iy / segY;
    for (let ix = 0; ix <= segX; ix++) {
      const u = ix / segX;
      uvs[ptr++] = u;
      uvs[ptr++] = v;
    }
  }

  const indices = new Uint16Array(segX * segY * 6);
  let idx = 0;
  for (let iy = 0; iy < segY; iy++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iy * vertsX + ix;
      const b = a + 1;
      const c = a + vertsX;
      const d = c + 1;
      indices[idx++] = a;
      indices[idx++] = c;
      indices[idx++] = b;
      indices[idx++] = b;
      indices[idx++] = c;
      indices[idx++] = d;
    }
  }
  return { uvs, indices };
}

function createWebGLBackend(
  canvas: HTMLCanvasElement,
  config: CylinderConfig,
  specs: CylinderCardSpec[],
): CylinderRendererBackend | null {
  const gl = canvas.getContext('webgl', {
    alpha: true,
    antialias: true,
    depth: false,
    stencil: false,
    powerPreference: 'default',
    premultipliedAlpha: false,
  });
  if (!gl) return null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('[KOMA Cylinder] Program link failed:', gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }

  const { uvs, indices } = buildSubdividedQuadGeometry(28, 2);
  const uvBuffer = gl.createBuffer();
  const indexBuffer = gl.createBuffer();
  if (!uvBuffer || !indexBuffer) {
    gl.deleteProgram(program);
    return null;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);

  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

  const aUv = gl.getAttribLocation(program, 'aUv');
  const loc = {
    uTheta: gl.getUniformLocation(program, 'uTheta'),
    uRadius: gl.getUniformLocation(program, 'uRadius'),
    uPanelArc: gl.getUniformLocation(program, 'uPanelArc'),
    uPanelHeight: gl.getUniformLocation(program, 'uPanelHeight'),
    uTilt: gl.getUniformLocation(program, 'uTilt'),
    uPerspective: gl.getUniformLocation(program, 'uPerspective'),
    uVerticalShift: gl.getUniformLocation(program, 'uVerticalShift'),
    uScaleClip: gl.getUniformLocation(program, 'uScaleClip'),
    uCenterClip: gl.getUniformLocation(program, 'uCenterClip'),
    uVertShadowPass: gl.getUniformLocation(program, 'uVertShadowPass'),
    uFragShadowPass: gl.getUniformLocation(program, 'uFragShadowPass'),
    uTexture: gl.getUniformLocation(program, 'uTexture'),
    uHorizon: gl.getUniformLocation(program, 'uHorizon'),
    uCardAspect: gl.getUniformLocation(program, 'uCardAspect'),
    uAaWidth: gl.getUniformLocation(program, 'uAaWidth'),
    uFocus: gl.getUniformLocation(program, 'uFocus'),
    uHover: gl.getUniformLocation(program, 'uHover'),
    uGlobalAlpha: gl.getUniformLocation(program, 'uGlobalAlpha'),
    uActiveBorderColor: gl.getUniformLocation(program, 'uActiveBorderColor'),
    uMotionBlur: gl.getUniformLocation(program, 'uMotionBlur'),
    uMotionDir: gl.getUniformLocation(program, 'uMotionDir'),
    uTime: gl.getUniformLocation(program, 'uTime'),
  };

  const textures: WebGLTexture[] = [];
  const activeBorderColors = specs.map((s) => hexToRgbNormalized(s.activeBorderHex));
  const anisoExt =
    gl.getExtension('EXT_texture_filter_anisotropic') ||
    gl.getExtension('MOZ_EXT_texture_filter_anisotropic') ||
    gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
  const maxAniso = anisoExt
    ? Math.min(8, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number)
    : 0;

  let cssW = 800;
  let cssH = 360;
  let currentDpr = 1;

  const uploadTextures = (canvases: HTMLCanvasElement[]) => {
    // Delete previous textures if count changed
    while (textures.length > canvases.length) {
      const old = textures.pop();
      if (old) gl.deleteTexture(old);
    }
    canvases.forEach((srcCanvas, idx) => {
      let tex = textures[idx];
      if (!tex) {
        const created = gl.createTexture();
        if (!created) return;
        tex = created;
        textures[idx] = tex;
      }
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        srcCanvas,
      );
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      if (anisoExt && maxAniso > 1) {
        gl.texParameterf(
          gl.TEXTURE_2D,
          anisoExt.TEXTURE_MAX_ANISOTROPY_EXT,
          maxAniso,
        );
      }
    });
  };

  return {
    mode: 'webgl',
    resize(width: number, height: number, dpr: number) {
      cssW = Math.max(1, width);
      cssH = Math.max(1, height);
      currentDpr = Math.min(2, Math.max(1, dpr));
      const bw = Math.round(cssW * currentDpr);
      const bh = Math.round(cssH * currentDpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      gl.viewport(0, 0, bw, bh);
    },
    setCardTextures: uploadTextures,
    render(state: CylinderRenderState) {
      if (textures.length === 0 || gl.isContextLost()) return;

      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
      gl.enableVertexAttribArray(aUv);
      gl.vertexAttribPointer(aUv, 2, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);

      const vp = computeViewportScale(cssW, cssH, config);
      const horizon = computeCylinderHorizon(config);
      const scaleClipX = vp.pxPerUnit / (cssW * 0.5);
      const scaleClipY = vp.pxPerUnit / (cssH * 0.5);
      const centerClipX = (vp.centerX - cssW * 0.5) / (cssW * 0.5);
      const centerClipY = (vp.centerY - cssH * 0.5) / (cssH * 0.5);

      const cardPixelH = Math.max(120, config.panelHeight * vp.pxPerUnit);
      const aaWidth = Math.min(0.012, Math.max(0.0025, 1.35 / cardPixelH));

      gl.uniform1f(loc.uRadius, config.radius);
      gl.uniform1f(loc.uPanelArc, config.panelArc);
      gl.uniform1f(loc.uPanelHeight, config.panelHeight);
      gl.uniform1f(loc.uTilt, config.tilt + state.tiltOffset);
      gl.uniform1f(loc.uPerspective, config.perspective);
      gl.uniform1f(loc.uVerticalShift, config.verticalShift);
      gl.uniform2f(loc.uScaleClip, scaleClipX, scaleClipY);
      gl.uniform2f(loc.uCenterClip, centerClipX, centerClipY);
      gl.uniform1f(loc.uHorizon, horizon);
      gl.uniform1f(loc.uCardAspect, CARD_ASPECT);
      gl.uniform1f(loc.uAaWidth, aaWidth);
      gl.uniform1f(loc.uGlobalAlpha, state.globalAlpha);
      gl.uniform1f(loc.uMotionBlur, state.motionBlur ?? 0);
      gl.uniform1f(loc.uMotionDir, state.motionDir ?? 0);
      gl.uniform1f(loc.uTime, state.timeSec ?? 0);
      gl.uniform1i(loc.uTexture, 0);

      const slotStep = getSlotStep(config.slotCount);
      const centerVirtual = nearestVirtualSlot(state.rotation, config.slotCount);
      const maxOffset = Math.ceil((horizon + config.panelArc * 0.55) / slotStep);

      // Collect visible panels and sort back-to-front by |theta|
      const visible: {
        virtualSlot: number;
        theta: number;
        eraIdx: number;
        focus: number;
        hover: number;
      }[] = [];

      for (let offset = -maxOffset; offset <= maxOffset; offset++) {
        const virtualSlot = centerVirtual + offset;
        const theta = virtualSlot * slotStep - state.rotation;
        if (Math.abs(theta) - config.panelArc * 0.52 > horizon) continue;

        const eraIdx = modIndex(virtualSlot, textures.length);
        const focus = Math.max(0, 1 - Math.abs(theta) / (slotStep * 0.85));
        const hover = state.hoveredVirtualSlot === virtualSlot ? 1 : 0;
        visible.push({ virtualSlot, theta, eraIdx, focus, hover });
      }

      visible.sort((a, b) => Math.abs(b.theta) - Math.abs(a.theta));

      // Pass 1: Soft grounded contact shadows on warm stone
      gl.uniform1f(loc.uVertShadowPass, 1.0);
      gl.uniform1f(loc.uFragShadowPass, 1.0);
      for (const item of visible) {
        gl.uniform1f(loc.uTheta, item.theta);
        gl.uniform1f(loc.uFocus, item.focus);
        gl.uniform1f(loc.uHover, item.hover);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      }

      // Pass 2: Curved 35mm film cards
      gl.uniform1f(loc.uVertShadowPass, 0.0);
      gl.uniform1f(loc.uFragShadowPass, 0.0);
      gl.activeTexture(gl.TEXTURE0);
      for (const item of visible) {
        const tex = textures[item.eraIdx];
        if (!tex) continue;
        const [br, bg, bb] = activeBorderColors[item.eraIdx] ?? [0.09, 0.09, 0.08];
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.uniform1f(loc.uTheta, item.theta);
        gl.uniform1f(loc.uFocus, item.focus);
        gl.uniform1f(loc.uHover, item.hover);
        gl.uniform3f(loc.uActiveBorderColor, br, bg, bb);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
      }
    },
    destroy() {
      textures.forEach((tex) => gl.deleteTexture(tex));
      textures.length = 0;
      gl.deleteBuffer(uvBuffer);
      gl.deleteBuffer(indexBuffer);
      gl.deleteProgram(program);
    },
  };
}

/* ============================================================================
 * TIER 2: AUTOMATIC CANVAS 2D VERTICAL-SLICE CYLINDER FALLBACK
 * ============================================================================ */

function createCanvas2DBackend(
  canvas: HTMLCanvasElement,
  config: CylinderConfig,
): CylinderRendererBackend | null {
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  let cardCanvases: HTMLCanvasElement[] = [];
  let cssW = 800;
  let cssH = 360;
  let currentDpr = 1;

  return {
    mode: '2d',
    resize(width: number, height: number, dpr: number) {
      cssW = Math.max(1, width);
      cssH = Math.max(1, height);
      currentDpr = Math.min(2, Math.max(1, dpr));
      const bw = Math.round(cssW * currentDpr);
      const bh = Math.round(cssH * currentDpr);
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
    },
    setCardTextures(canvases: HTMLCanvasElement[]) {
      cardCanvases = canvases;
    },
    render(state: CylinderRenderState) {
      if (cardCanvases.length === 0) return;

      ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
      ctx.clearRect(0, 0, cssW, cssH);

      const vp = computeViewportScale(cssW, cssH, config);
      const horizon = computeCylinderHorizon(config);
      const slotStep = getSlotStep(config.slotCount);
      const centerVirtual = nearestVirtualSlot(state.rotation, config.slotCount);
      const maxOffset = Math.ceil((horizon + config.panelArc * 0.55) / slotStep);
      const sliceCount = 24;

      const visible: { virtualSlot: number; theta: number; eraIdx: number }[] = [];
      for (let offset = -maxOffset; offset <= maxOffset; offset++) {
        const virtualSlot = centerVirtual + offset;
        const theta = virtualSlot * slotStep - state.rotation;
        if (Math.abs(theta) - config.panelArc * 0.52 > horizon) continue;
        visible.push({
          virtualSlot,
          theta,
          eraIdx: modIndex(virtualSlot, cardCanvases.length),
        });
      }
      visible.sort((a, b) => Math.abs(b.theta) - Math.abs(a.theta));

      ctx.save();
      ctx.globalAlpha = state.globalAlpha;

      for (const item of visible) {
        const src = cardCanvases[item.eraIdx];
        if (!src) continue;
        const srcSliceW = src.width / sliceCount;
        const focus = Math.max(0, 1 - Math.abs(item.theta) / (slotStep * 0.85));
        const depthAlpha = (0.68 + focus * 0.32) * state.globalAlpha;
        ctx.globalAlpha = depthAlpha;

        for (let s = 0; s < sliceCount; s++) {
          const u0 = s / sliceCount;
          const u1 = (s + 1) / sliceCount;
          const uMid = (u0 + u1) * 0.5;
          const top0 = projectCylinderPoint(u0, 0, item.theta, config, state.tiltOffset);
          const top1 = projectCylinderPoint(u1, 0, item.theta, config, state.tiltOffset);
          const botMid = projectCylinderPoint(uMid, 1, item.theta, config, state.tiltOffset);
          const topMid = projectCylinderPoint(uMid, 0, item.theta, config, state.tiltOffset);

          if (Math.abs(topMid.angle) > horizon) continue;

          const x0 = vp.centerX + top0.x * vp.pxPerUnit;
          const x1 = vp.centerX + top1.x * vp.pxPerUnit;
          const dw = x1 - x0;
          if (dw <= 0.25) continue;

          const yTop = vp.centerY + topMid.y * vp.pxPerUnit;
          const yBot = vp.centerY + botMid.y * vp.pxPerUnit;
          const dh = yBot - yTop;
          if (dh <= 1) continue;

          ctx.drawImage(
            src,
            s * srcSliceW,
            0,
            srcSliceW + 0.5,
            src.height,
            x0,
            yTop,
            dw + 0.75,
            dh,
          );
        }
      }

      ctx.restore();
    },
    destroy() {
      cardCanvases = [];
    },
  };
}

export const CYLINDER_SHADER_SOURCES = {
  vertex: VERTEX_SHADER_SRC,
  fragment: FRAGMENT_SHADER_SRC,
} as const;

/**
 * Creates the optimal cylinder renderer backend (WebGL primary with automatic
 * Canvas 2D sliced-strip fallback if WebGL is unavailable or fails shader init).
 *
 * Note: Per HTML5 spec, calling `getContext('webgl')` permanently locks a
 * `<canvas>` element to WebGL, so if WebGL setup fails after acquiring a context,
 * we swap in a fresh `<canvas>` inside the host container before initializing 2D.
 */
export function createCylinderRenderer(
  canvas: HTMLCanvasElement,
  config: CylinderConfig,
  specs: CylinderCardSpec[],
): CylinderRendererBackend | null {
  const webgl = createWebGLBackend(canvas, config, specs);
  if (webgl) return webgl;

  let fallbackCanvas = canvas;
  if (canvas.parentNode) {
    const fresh = document.createElement('canvas');
    fresh.className = canvas.className;
    canvas.parentNode.replaceChild(fresh, canvas);
    fallbackCanvas = fresh;
  }
  return createCanvas2DBackend(fallbackCanvas, config);
}
