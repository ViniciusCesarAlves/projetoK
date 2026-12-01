import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { ChevronsDown, Volume2 } from 'lucide-react';
import squadImgSrc from '../assets/squad.jpg';
import { soundEngine } from '../utils/soundEngine';

interface BlackHoleIntroProps {
  active: boolean;
  onCrossHorizon: () => void;
  onComplete: () => void;
}

/**
 * Desenha o título "Squad" (peso 400 — metade do peso) alinhado à esquerda acima de "NINJA" (peso 800, maiúsculo)
 * em Montserrat na altura inferior direita (sem cobrir o rosto de ninguém) em uma textura WebGL transparente
 * para que o texto sofra a mesma distorção gravitacional, aberração cromática e sucção do buraco negro!
 */
function renderSquadTitleOverlayCanvas(
  canvas: HTMLCanvasElement,
  cssWidth: number,
  cssHeight: number,
  dpr: number,
) {
  const w = Math.max(1, Math.floor(cssWidth * dpr));
  const h = Math.max(1, Math.floor(cssHeight * dpr));
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  const aspect = w / h;
  const isPortrait = aspect < 0.95;

  // Target width & position matching the lower-right placement over the dark pants/jeans
  const targetNinjaWidth = isPortrait ? w * 0.52 : Math.min(w * 0.325, h * 0.66);
  const rightEdgeX = isPortrait ? w * 0.94 : w * 0.964;
  const baselineY = isPortrait ? h * 0.79 : h * 0.915;

  // Measure and scale NINJA (Montserrat weight 800 = 2x of Squad weight 400)
  const testSize = 200;
  ctx.font = `800 ${testSize}px "Montserrat", sans-serif`;
  const testMetrics = ctx.measureText('NINJA');
  const ninjaFontSize = Math.max(28, (targetNinjaWidth / Math.max(1, testMetrics.width)) * testSize);

  ctx.font = `800 ${ninjaFontSize}px "Montserrat", sans-serif`;
  const ninjaMetrics = ctx.measureText('NINJA');
  const ninjaDrawX = rightEdgeX - ninjaMetrics.width;

  // Optical left stem alignment for "Squad" above "NINJA"
  const ninjaLeftInk = ninjaDrawX - (ninjaMetrics.actualBoundingBoxLeft || 0);
  const ninjaAscent = ninjaMetrics.actualBoundingBoxAscent || ninjaFontSize * 0.73;

  // "Squad" uses exact half font-weight (400 vs 800) and refined smaller size above NINJA
  const squadFontSize = Math.max(14, ninjaFontSize * 0.305);
  ctx.font = `400 ${squadFontSize}px "Montserrat", sans-serif`;
  const squadMetrics = ctx.measureText('Squad');
  const squadDrawX = ninjaLeftInk + (squadMetrics.actualBoundingBoxLeft || 0);
  const verticalGap = ninjaFontSize * 0.095;
  const squadBaselineY = baselineY - ninjaAscent - verticalGap;

  // Draw "Squad" (weight 400, thinner & smaller, left-aligned above NINJA)
  ctx.save();
  ctx.font = `400 ${squadFontSize}px "Montserrat", sans-serif`;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.78)';
  ctx.shadowBlur = Math.max(8, 18 * dpr);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.max(2, 4 * dpr);
  ctx.fillText('Squad', squadDrawX, squadBaselineY);
  ctx.restore();

  // Draw "NINJA" (weight 800, uppercase, bold & heroic)
  ctx.save();
  ctx.font = `800 ${ninjaFontSize}px "Montserrat", sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.82)';
  ctx.shadowBlur = Math.max(12, 28 * dpr);
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = Math.max(3, 6 * dpr);
  ctx.fillText('NINJA', ninjaDrawX, baselineY);

  // Second crisp pass with tight shadow for sharp editorial legibility over light jeans
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = Math.max(4, 8 * dpr);
  ctx.fillText('NINJA', ninjaDrawX, baselineY);
  ctx.restore();
}

export const BlackHoleIntro: React.FC<BlackHoleIntroProps> = ({
  active,
  onCrossHorizon,
  onComplete,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [uiProgress, setUiProgress] = useState(0);
  const [imageReady, setImageReady] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(() => soundEngine.isUnlocked());
  const [nudgeUnlock, setNudgeUnlock] = useState(false);
  const [skipSoundGate, setSkipSoundGate] = useState(false);

  const audioUnlockedRef = useRef(audioUnlocked);
  const skipSoundGateRef = useRef(skipSoundGate);
  audioUnlockedRef.current = audioUnlocked;
  skipSoundGateRef.current = skipSoundGate;

  const onCrossRef = useRef(onCrossHorizon);
  const onCompleteRef = useRef(onComplete);
  onCrossRef.current = onCrossHorizon;
  onCompleteRef.current = onComplete;

  const autoPlungeRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return soundEngine.onUnlockChange((unlocked) => {
      setAudioUnlocked(unlocked);
      if (unlocked) setNudgeUnlock(false);
    });
  }, []);

  useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    setUiProgress(0);

    // ====================================================
    // 1. TRANSPARENT WEBGL OVERLAY SCENE (ORTHOGRAPHIC)
    // ====================================================
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const fallbackTex = new THREE.DataTexture(
      new Uint8Array([12, 14, 28, 255]),
      1,
      1,
      THREE.RGBAFormat,
    );
    fallbackTex.needsUpdate = true;

    // Create high-DPI Typography Canvas Texture ("Squad" + "NINJA") to warp inside the Black Hole!
    const textCanvas = document.createElement('canvas');
    renderSquadTitleOverlayCanvas(textCanvas, container.clientWidth, container.clientHeight, dpr);
    const textTexture = new THREE.CanvasTexture(textCanvas);
    textTexture.colorSpace = THREE.SRGBColorSpace;
    textTexture.minFilter = THREE.LinearFilter;
    textTexture.magFilter = THREE.LinearFilter;
    textTexture.premultiplyAlpha = false;
    textTexture.generateMipmaps = false;
    textTexture.needsUpdate = true;

    const refreshTypographyTexture = () => {
      if (!container) return;
      renderSquadTitleOverlayCanvas(
        textCanvas,
        container.clientWidth,
        container.clientHeight,
        dpr,
      );
      textTexture.needsUpdate = true;
    };

    // Re-render typography texture as soon as Montserrat weights 400 & 800 finish loading
    if (typeof document !== 'undefined' && document.fonts && document.fonts.load) {
      Promise.all([
        document.fonts.load('400 48px "Montserrat"'),
        document.fonts.load('800 160px "Montserrat"'),
      ])
        .then(() => {
          refreshTypographyTexture();
        })
        .catch(() => {});
    }

    const uniforms = {
      uTexture: { value: fallbackTex as THREE.Texture },
      uTextTex: { value: textTexture as THREE.Texture },
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uAspect: { value: container.clientWidth / Math.max(1, container.clientHeight) },
      uImageAspect: { value: 1.91 },
      uPointer: { value: new THREE.Vector2(0, 0) },
    };

    let loadedSquadTex: THREE.Texture | null = null;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      tex.needsUpdate = true;
      loadedSquadTex = tex;
      uniforms.uImageAspect.value = img.naturalWidth / Math.max(1, img.naturalHeight);
      uniforms.uTexture.value = tex;
      setImageReady(true);
    };
    img.src = squadImgSrc;

    // ====================================================
    // 2. RELATIVISTIC BLACK HOLE & VORTEX GLSL SHADER
    // ====================================================
    const quadGeo = new THREE.PlaneGeometry(2, 2);
    const quadMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: `
        precision highp float;

        uniform sampler2D uTexture;
        uniform sampler2D uTextTex;
        uniform float uProgress;
        uniform float uTime;
        uniform float uAspect;
        uniform float uImageAspect;
        uniform vec2 uPointer;

        varying vec2 vUv;

        float hash(vec2 p) {
          return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float amp = 0.5;
          for (int i = 0; i < 4; i++) {
            v += amp * noise(p);
            p *= 2.04;
            amp *= 0.5;
          }
          return v;
        }

        vec2 getCoverUv(vec2 uv, float screenAspect, float imgAspect) {
          if (screenAspect > imgAspect) {
            float ratio = imgAspect / screenAspect;
            return vec2(uv.x, (uv.y - 0.56) * ratio + 0.56);
          } else {
            float ratio = screenAspect / imgAspect;
            return vec2((uv.x - 0.5) * ratio + 0.5, uv.y);
          }
        }

        void main() {
          float prog = clamp(uProgress, 0.0, 1.0);

          vec2 scale = uAspect >= 1.0 ? vec2(uAspect, 1.0) : vec2(1.0, 1.0 / uAspect);
          float maxCornerR = length(vec2(0.5) * scale);

          float restFactor = 1.0 - smoothstep(0.0, 0.18, prog);
          vec2 centered = (vUv - vec2(0.5)) + uPointer * 0.008 * restFactor;
          vec2 p = centered * scale;
          float r = length(p);
          float angle = atan(p.y, p.x);

          float ehGrow = smoothstep(0.015, 0.42, prog);
          float ehCollapse = 1.0 - smoothstep(0.76, 0.96, prog);
          float ehRadius = 0.145 * ehGrow * ehCollapse;

          float suction = smoothstep(0.08, 0.84, prog);
          float spiralArms = fbm(vec2(angle * 3.0 + r * 5.0 - uTime * 2.2, r * 6.0 - prog * 5.0));
          float tendrilWave = (spiralArms - 0.5) * 0.16 * smoothstep(0.08, 0.45, prog) * (1.0 - suction * 0.65);
          float outerR = mix(maxCornerR * 1.16, ehRadius * 0.92, pow(suction, 1.08)) + tendrilWave;

          float warpMix = smoothstep(0.0, 0.16, prog);
          float tRad = clamp((r - ehRadius) / max(0.0001, outerR - ehRadius), 0.0, 1.0);

          float spaghettify = pow(tRad, mix(1.0, 0.54, smoothstep(0.04, 0.78, prog)));
          float srcR = mix(r, spaghettify * maxCornerR, warpMix);

          float swirlPower = pow(smoothstep(0.005, 0.86, prog), 1.32) * 12.5;
          float kepler = 1.0 / (tRad + 0.14);
          float twist = swirlPower * (kepler - 0.55) * warpMix;

          float chroma = (1.0 - tRad) * smoothstep(0.06, 0.55, prog) * 0.085;

          float angR = angle - twist * (1.0 + chroma);
          float angG = angle - twist;
          float angB = angle - twist * (1.0 - chroma);

          // Warped screen-space UVs (shared by BOTH the Squad Photo AND the "Squad / NINJA" title!)
          vec2 screenUvR = (vec2(cos(angR), sin(angR)) * srcR) / scale + vec2(0.5);
          vec2 screenUvG = (vec2(cos(angG), sin(angG)) * srcR) / scale + vec2(0.5);
          vec2 screenUvB = (vec2(cos(angB), sin(angB)) * srcR) / scale + vec2(0.5);

          vec2 uvR = getCoverUv(screenUvR, uAspect, uImageAspect);
          vec2 uvG = getCoverUv(screenUvG, uAspect, uImageAspect);
          vec2 uvB = getCoverUv(screenUvB, uAspect, uImageAspect);

          vec3 photoCol;
          photoCol.r = texture2D(uTexture, clamp(uvR, 0.001, 0.999)).r;
          photoCol.g = texture2D(uTexture, clamp(uvG, 0.001, 0.999)).g;
          photoCol.b = texture2D(uTexture, clamp(uvB, 0.001, 0.999)).b;

          // Subtle bottom vignette on the photo before compositing the crisp white title
          float bottomShade = smoothstep(0.28, 0.0, vUv.y) * 0.42 * restFactor;
          photoCol *= (1.0 - bottomShade);

          // Sample "Squad / NINJA" typography with identical Black Hole spaghettification + RGB dispersion!
          // Slight subtle counter-offset at rest gives the title a tactile 3D depth layer over the photo
          vec2 titleParallax = -uPointer * 0.0045 * restFactor;
          vec4 textR = texture2D(uTextTex, clamp(screenUvR + titleParallax, 0.0, 1.0));
          vec4 textG = texture2D(uTextTex, clamp(screenUvG + titleParallax, 0.0, 1.0));
          vec4 textB = texture2D(uTextTex, clamp(screenUvB + titleParallax, 0.0, 1.0));

          photoCol.r = mix(photoCol.r, textR.r, textR.a);
          photoCol.g = mix(photoCol.g, textG.g, textG.a);
          photoCol.b = mix(photoCol.b, textB.b, textB.a);

          float outerMask = 1.0 - smoothstep(outerR - 0.045 * warpMix, outerR + 0.015, r);
          float innerMask = smoothstep(ehRadius * 0.96, ehRadius + 0.022 * ehGrow, r);
          float photoMask = (prog < 0.004) ? 1.0 : (outerMask * innerMask);

          float innerHeat = smoothstep(0.32, 0.0, tRad) * smoothstep(0.04, 0.35, prog) * innerMask * outerMask;
          float outerRimGlow = smoothstep(0.06, 0.0, abs(r - outerR)) * smoothstep(0.12, 0.4, prog) * ehCollapse;
          vec3 plasmaGold = vec3(1.0, 0.68, 0.24);
          vec3 plasmaWhite = vec3(1.0, 0.94, 0.80);
          photoCol = mix(photoCol, plasmaGold * 1.35, innerHeat * 0.65);
          photoCol += plasmaWhite * pow(innerHeat, 2.2) * 0.75;

          float diskPresence = smoothstep(0.02, 0.22, prog) * (1.0 - smoothstep(0.82, 0.98, prog));
          float photonDist = abs(r - ehRadius * 1.04);
          float photonRing = exp(-photonDist * 68.0) * 1.45 * diskPresence;

          float diskZone = exp(-max(0.0, r - ehRadius) * 7.2) * smoothstep(ehRadius * 0.88, ehRadius * 1.06, r);
          float plasmaNoise = fbm(vec2(angle * 4.0 - uTime * 3.8 - 4.0 / (r + 0.08), r * 14.0 - uTime * 1.5));
          float accretion = diskZone * (0.55 + 0.85 * plasmaNoise) * diskPresence;

          float voidMask = (1.0 - smoothstep(ehRadius * 0.90, ehRadius * 1.03, r)) * diskPresence;

          float flashCurve = sin(clamp((prog - 0.74) / 0.24, 0.0, 1.0) * 3.14159265);
          float flashGlow = exp(-r * 5.2) * pow(max(0.0, flashCurve), 1.4) * 1.55;

          vec3 finalCol = photoCol * photoMask;
          finalCol = mix(finalCol, vec3(0.005, 0.005, 0.012), voidMask);

          vec3 diskColor = mix(vec3(0.96, 0.44, 0.12), vec3(1.0, 0.88, 0.58), clamp(photonRing + plasmaNoise * 0.5, 0.0, 1.0));
          finalCol += diskColor * (accretion * 1.25 + photonRing + outerRimGlow * 0.85);
          finalCol += vec3(1.0, 0.92, 0.72) * flashGlow;

          float finalAlpha = clamp(
            photoMask + voidMask + accretion * 0.95 + photonRing + outerRimGlow * 0.8 + flashGlow * 0.9,
            0.0,
            1.0
          );

          finalAlpha *= (1.0 - smoothstep(0.93, 1.0, prog));

          gl_FragColor = vec4(finalCol, finalAlpha);
        }
      `,
    });

    const quadMesh = new THREE.Mesh(quadGeo, quadMat);
    scene.add(quadMesh);

    // ====================================================
    // 3. INTERACTIVE SCROLL / TOUCH / KEYBOARD + REAL-TIME AUDIO
    // ====================================================
    let targetProgress = 0;
    let currentProgress = 0;
    let horizonTriggered = false;
    let completed = false;
    let autoPlunging = false;
    let lastTouchY = 0;
    let lastMousePos = { x: -1, y: -1 };

    const advanceScroll = (deltaProgress: number) => {
      if (completed) return;

      targetProgress = THREE.MathUtils.clamp(targetProgress + deltaProgress, 0, 1);

      if (targetProgress >= 0.76) {
        autoPlunging = true;
        targetProgress = 1;
      }
    };

    autoPlungeRef.current = () => {
      soundEngine.unlock(!audioUnlockedRef.current);
      autoPlunging = true;
      targetProgress = 1;
    };

    const handlePointerDown = () => {
      if (!soundEngine.isUnlocked()) {
        soundEngine.unlock(true);
      }
    };

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();

      if (!audioUnlockedRef.current && !skipSoundGateRef.current && !soundEngine.isMuted()) {
        setNudgeUnlock(true);
        return;
      }

      if (autoPlunging && e.deltaY > 0) return;
      const clampedDelta = THREE.MathUtils.clamp(e.deltaY, -140, 140);
      advanceScroll(clampedDelta * 0.00115);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (!soundEngine.isUnlocked()) {
        soundEngine.unlock(false);
      }
      if (e.touches.length > 0) {
        lastTouchY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 0) return;
      e.preventDefault();
      const currentY = e.touches[0].clientY;
      const dy = lastTouchY - currentY;
      lastTouchY = currentY;
      advanceScroll(dy * 0.0024);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (!soundEngine.isUnlocked()) {
        soundEngine.unlock(false);
      }
      if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
        e.preventDefault();
        advanceScroll(0.18);
      } else if (e.key === 'ArrowUp' && !autoPlunging) {
        e.preventDefault();
        advanceScroll(-0.14);
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = -((e.clientY / Math.max(1, window.innerHeight)) * 2 - 1);
      uniforms.uPointer.value.set(nx, ny);

      if (lastMousePos.x >= 0 && currentProgress < 0.12) {
        const speed = Math.hypot(e.clientX - lastMousePos.x, e.clientY - lastMousePos.y);
        soundEngine.playSquadParallaxBreath(speed, nx * 0.75);
      }
      lastMousePos = { x: e.clientX, y: e.clientY };
    };

    const domEl = container;
    domEl.addEventListener('pointerdown', handlePointerDown);
    domEl.addEventListener('wheel', handleWheel, { passive: false });
    domEl.addEventListener('touchstart', handleTouchStart, { passive: true });
    domEl.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousemove', handleMouseMove);

    // ====================================================
    // 4. 60 FPS RENDER LOOP + CONTINUOUS VORTEX SYNTH
    // ====================================================
    const clock = new THREE.Clock();
    let rafId = 0;

    const renderLoop = () => {
      rafId = requestAnimationFrame(renderLoop);
      const elapsed = clock.getElapsedTime();
      uniforms.uTime.value = elapsed;

      const prevProg = currentProgress;
      if (autoPlunging) {
        currentProgress = THREE.MathUtils.lerp(currentProgress, 1.0, 0.055);
        if (1.0 - currentProgress < 0.004) {
          currentProgress = 1.0;
        }
      } else {
        currentProgress = THREE.MathUtils.lerp(currentProgress, targetProgress, 0.095);
      }

      const frameDelta = currentProgress - prevProg;
      if (Math.abs(frameDelta) > 0.0012 && currentProgress > 0.005 && currentProgress < 0.79) {
        soundEngine.updateBlackHoleVortex(currentProgress, frameDelta * 60);
      }

      uniforms.uProgress.value = currentProgress;
      setUiProgress(currentProgress);

      if (!horizonTriggered && currentProgress >= 0.79) {
        horizonTriggered = true;
        soundEngine.playSingularityBreakthrough();
        onCrossRef.current();
      }

      if (!completed && currentProgress >= 0.995) {
        completed = true;
        soundEngine.stopBlackHoleVortex();
        onCompleteRef.current();
      }

      renderer.render(scene, camera);
    };

    renderLoop();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      uniforms.uAspect.value = w / h;
      renderer.setSize(w, h);
      refreshTypographyTexture();
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      soundEngine.stopBlackHoleVortex();
      domEl.removeEventListener('pointerdown', handlePointerDown);
      domEl.removeEventListener('wheel', handleWheel);
      domEl.removeEventListener('touchstart', handleTouchStart);
      domEl.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);

      quadGeo.dispose();
      quadMat.dispose();
      fallbackTex.dispose();
      textTexture.dispose();
      if (loadedSquadTex) loadedSquadTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [active]);

  if (!active) return null;

  const promptOpacity = Math.max(0, 1 - uiProgress * 6.5);
  const needsSoundClick = !audioUnlocked && !skipSoundGate && !soundEngine.isMuted();

  return (
    <div
      ref={containerRef}
      className={`fixed inset-0 z-50 w-full h-[100dvh] overflow-hidden select-none touch-none ${
        needsSoundClick ? 'cursor-pointer' : ''
      }`}
      aria-label="Tela inicial da Squad Ninja — Role para baixo para atravessar o buraco negro"
    >
      {/* Smooth fade-in veil while texture initializes */}
      <div
        className={`pointer-events-none absolute inset-0 bg-[#04050d] transition-opacity duration-500 ${
          imageReady ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {/* BOTTOM CALL-TO-ACTION OVER FULL-SCREEN SQUAD PHOTO */}
      {promptOpacity > 0.01 && (
        <div
          style={{ opacity: promptOpacity }}
          className="fixed inset-x-0 bottom-6 sm:bottom-9 z-50 flex flex-col items-center justify-center px-4 pointer-events-none"
        >
          {needsSoundClick ? (
            <div className="pointer-events-auto flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => soundEngine.unlock(true)}
                className={`group flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-black/75 hover:bg-black/88 border backdrop-blur-md shadow-[0_12px_40px_rgba(0,0,0,0.85),0_0_30px_rgba(251,191,36,0.35)] transition-all ${
                  nudgeUnlock
                    ? 'border-amber-300 scale-105 ring-4 ring-amber-400/35 animate-pulse'
                    : 'border-amber-300/60'
                }`}
              >
                <span className="w-7 h-7 rounded-full bg-amber-400/25 border border-amber-300/60 flex items-center justify-center shrink-0">
                  <Volume2 className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                </span>
                <span className="font-display text-[11px] sm:text-xs tracking-[0.15em] uppercase text-amber-50 font-semibold whitespace-nowrap">
                  {nudgeUnlock ? 'Clique na tela para liberar o som' : 'Clique para ativar o som'}
                </span>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSkipSoundGate(true);
                }}
                className="text-[10px] text-amber-100/60 hover:text-amber-100 underline underline-offset-4 transition-colors"
              >
                Continuar sem som
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => autoPlungeRef.current?.()}
              className="pointer-events-auto group flex flex-col items-center gap-2 focus:outline-none"
            >
              <div className="w-7 h-11 rounded-full border-2 border-amber-200/85 bg-black/45 backdrop-blur-md flex justify-center pt-2 shadow-[0_0_24px_rgba(251,146,60,0.45)] group-hover:border-amber-300 transition-colors">
                <span className="w-1.5 h-2.5 rounded-full bg-amber-300 animate-bounce shadow-[0_0_8px_#fcd34d]" />
              </div>

              <div className="flex items-center gap-2 px-5 py-2 rounded-full bg-black/65 hover:bg-black/80 border border-amber-300/45 backdrop-blur-md shadow-[0_10px_35px_rgba(0,0,0,0.8)] transition-all">
                <span className="font-display text-xs sm:text-sm tracking-[0.2em] uppercase text-amber-50 font-semibold">
                  Role para baixo
                </span>
                <ChevronsDown className="w-4 h-4 text-amber-300 animate-bounce" />
              </div>
            </button>
          )}
        </div>
      )}

      {/* Subtle gravitational progress hint while scrubbing mid-vortex */}
      {uiProgress >= 0.12 && uiProgress < 0.74 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-7 z-50 flex justify-center">
          <span className="px-4 py-1.5 rounded-full bg-black/55 border border-amber-400/30 backdrop-blur-md font-display text-[11px] tracking-[0.24em] uppercase text-amber-200/90 animate-pulse">
            Continue rolando para atravessar o horizonte...
          </span>
        </div>
      )}
    </div>
  );
};
