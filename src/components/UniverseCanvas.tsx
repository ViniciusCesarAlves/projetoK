import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { LetterItem } from '../data/letters';
import {
  SEAL_PALETTES,
  createEnvelopeBackPocketTexture,
  createEnvelopeFrontTexture,
  createFlapInnerLiningTexture,
  createFlapOuterTexture,
  createGrandEnvelopeBackPocketTexture,
  createGrandEnvelopeFrontTexture,
  createGrandFlapOuterTexture,
  createSealCrackGlowTexture,
  createStarGlowTexture,
  createWaxSealTexture,
} from '../utils/textureFactory';
import { soundEngine } from '../utils/soundEngine';

export type ExperienceStage = 'universe' | 'opening' | 'reading';

interface UniverseCanvasProps {
  letters: LetterItem[];
  finaleLetter?: LetterItem;
  finaleUnlocked?: boolean;
  recipientName: string;
  monogram: string;
  openedIds: Set<string>;
  activeLetterId: string | null;
  stage: ExperienceStage;
  replayKey: number;
  introHolding?: boolean;
  onHoverChange: (letter: LetterItem | null, pos: { x: number; y: number } | null) => void;
  onSelectLetter: (letter: LetterItem) => void;
  onPaperReadyToUnfold: () => void;
}

interface ShardItem {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  maxLife: number;
}

interface SparkBurst {
  points: THREE.Points;
  velocities: Float32Array;
  life: number;
  maxLife: number;
}

interface EnvelopeRigData {
  letter: LetterItem;
  index: number;
  group: THREE.Group;
  hitBox: THREE.Mesh;
  flapPivot: THREE.Group;
  waxSealGroup: THREE.Group;
  crackGlowMat: THREE.MeshBasicMaterial;
  innerCard: THREE.Mesh;
  innerLightSprite: THREE.Sprite;
  innerLightMat: THREE.SpriteMaterial;
  auraSprite: THREE.Sprite;
  auraMat: THREE.SpriteMaterial;
  shockwaveMesh: THREE.Mesh;
  shockwaveMat: THREE.MeshBasicMaterial;
  explosionGroup: THREE.Group;
  orbitBase: THREE.Vector3;
  orbitRadius: number;
  orbitAngle: number;
  orbitSpeed: number;
  bobPhase: number;
  bobAmp: number;
  tiltSeed: THREE.Vector3;
  arrived: boolean;
  hoverAmount: number;
  dimFactor: number;
  isGrandFinale: boolean;
  baseScale: number;
  spawned: boolean;
}

const ENV_W = 2.15;
const ENV_H = 1.42;

export const UniverseCanvas: React.FC<UniverseCanvasProps> = ({
  letters,
  finaleLetter,
  finaleUnlocked = false,
  recipientName,
  monogram,
  openedIds,
  activeLetterId,
  stage,
  replayKey,
  introHolding = false,
  onHoverChange,
  onSelectLetter,
  onPaperReadyToUnfold,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const introHoldingRef = useRef(introHolding);
  introHoldingRef.current = introHolding;

  // Keep latest props in refs for the animation loop without tearing down WebGL
  const stageRef = useRef<ExperienceStage>(stage);
  const activeIdRef = useRef<string | null>(activeLetterId);
  const openedIdsRef = useRef<Set<string>>(openedIds);
  const onHoverRef = useRef(onHoverChange);
  const onSelectRef = useRef(onSelectLetter);
  const onReadyUnfoldRef = useRef(onPaperReadyToUnfold);

  stageRef.current = stage;
  activeIdRef.current = activeLetterId;
  openedIdsRef.current = openedIds;
  onHoverRef.current = onHoverChange;
  onSelectRef.current = onSelectLetter;
  onReadyUnfoldRef.current = onPaperReadyToUnfold;

  const sceneApiRef = useRef<{
    openEnvelope: (id: string) => void;
    closeActiveEnvelope: () => void;
    playEntranceComets: () => void;
    syncOpenedVisuals: () => void;
    parkForIntro: () => void;
    spawnGrandFinale: () => void;
    resetGrandFinale: () => void;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ==========================================
    // 1. SCENE, CAMERA, RENDERER
    // ==========================================
    const scene = new THREE.Scene();

    const getBaseCamDist = () => {
      const aspect = container.clientWidth / Math.max(1, container.clientHeight);
      if (aspect < 0.65) return 14.2;
      if (aspect < 1.0) return 12.0;
      return 9.6;
    };

    const camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      180,
    );
    camera.position.set(0, 0.4, getBaseCamDist());

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);

    // ==========================================
    // 2. CELESTIAL NEBULA SKY SHADER
    // ==========================================
    const skyGeo = new THREE.SphereGeometry(85, 40, 32);
    const skyUniforms = {
      uTime: { value: 0 },
    };
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = normalize(wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vWorldPos;

        float hash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        float noise(vec3 x) {
          vec3 i = floor(x);
          vec3 f = fract(x);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(mix(hash(i + vec3(0,0,0)), hash(i + vec3(1,0,0)), f.x),
                mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x),
                mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
            f.z
          );
        }

        void main() {
          vec3 dir = normalize(vWorldPos);
          float t = uTime * 0.04;
          float n1 = noise(dir * 2.6 + vec3(t, -t * 0.6, t * 0.4));
          float n2 = noise(dir * 5.4 - vec3(t * 0.8, t * 0.5, 0.0));
          float neb = smoothstep(0.28, 0.85, n1 * 0.68 + n2 * 0.35);

          vec3 deepSpace = vec3(0.015, 0.020, 0.052);
          vec3 royalIndigo = vec3(0.065, 0.088, 0.225);
          vec3 violetMist = vec3(0.145, 0.072, 0.235);
          vec3 warmGoldMist = vec3(0.24, 0.155, 0.065);

          vec3 col = mix(deepSpace, royalIndigo, neb);
          col = mix(col, violetMist, smoothstep(0.45, 0.92, n2) * 0.42);
          float horizonGlow = pow(max(0.0, 1.0 - abs(dir.y - 0.05)), 3.2);
          col += warmGoldMist * horizonGlow * neb * 0.48;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    const skyMesh = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyMesh);

    // ==========================================
    // 3. LIGHTING
    // ==========================================
    const ambientLight = new THREE.AmbientLight(0xdce4ff, 1.15);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff0d4, 2.1);
    keyLight.position.set(5, 8, 10);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x8aa8ff, 1.15);
    rimLight.position.set(-8, -4, -6);
    scene.add(rimLight);

    const heroGoldLight = new THREE.PointLight(0xffc966, 0, 12, 1.6);
    scene.add(heroGoldLight);

    // ==========================================
    // 4. MULTI-LAYER STARFIELD & GOLDEN BOKEH
    // ==========================================
    const starGlowTex = createStarGlowTexture();

    // 4A. Twinkling Deep Stars (Shader Points)
    const starCount = 1100;
    const starPositions = new Float32Array(starCount * 3);
    const starPhases = new Float32Array(starCount);
    const starSizes = new Float32Array(starCount);
    const starColors = new Float32Array(starCount * 3);

    const paletteStars = [
      new THREE.Color('#fff8e7'),
      new THREE.Color('#ffe2a6'),
      new THREE.Color('#c8dcff'),
      new THREE.Color('#ffd08a'),
    ];

    for (let i = 0; i < starCount; i++) {
      const r = 18 + Math.random() * 55;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPositions[i * 3 + 2] = r * Math.cos(phi);
      starPhases[i] = Math.random() * Math.PI * 2;
      starSizes[i] = 0.8 + Math.random() * 2.5;
      const c = paletteStars[i % paletteStars.length];
      starColors[i * 3] = c.r;
      starColors[i * 3 + 1] = c.g;
      starColors[i * 3 + 2] = c.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeo.setAttribute('aPhase', new THREE.BufferAttribute(starPhases, 1));
    starGeo.setAttribute('aSize', new THREE.BufferAttribute(starSizes, 1));
    starGeo.setAttribute('aColor', new THREE.BufferAttribute(starColors, 3));

    const starUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: renderer.getPixelRatio() },
    };

    const starMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: starUniforms,
      vertexShader: `
        attribute float aPhase;
        attribute float aSize;
        attribute vec3 aColor;
        uniform float uTime;
        uniform float uPixelRatio;
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = aColor;
          float twinkle = 0.55 + 0.45 * sin(uTime * 2.1 + aPhase);
          vAlpha = twinkle;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uPixelRatio * (55.0 / -mvPosition.z) * (0.75 + 0.45 * twinkle);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float strength = pow(1.0 - d * 2.0, 2.2);
          gl_FragColor = vec4(vColor, strength * vAlpha);
        }
      `,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);

    // 4B. Floating Golden Stardust Motes Near Envelopes
    const moteCount = 190;
    const motePos = new Float32Array(moteCount * 3);
    const moteBase = new Float32Array(moteCount * 3);
    for (let i = 0; i < moteCount; i++) {
      const x = (Math.random() - 0.5) * 18;
      const y = (Math.random() - 0.5) * 11;
      const z = (Math.random() - 0.5) * 14;
      motePos[i * 3] = x;
      motePos[i * 3 + 1] = y;
      motePos[i * 3 + 2] = z;
      moteBase[i * 3] = x;
      moteBase[i * 3 + 1] = y;
      moteBase[i * 3 + 2] = z;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
    const moteMat = new THREE.PointsMaterial({
      map: starGlowTex,
      size: 0.28,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffd782,
    });
    const motePoints = new THREE.Points(moteGeo, moteMat);
    scene.add(motePoints);

    // 4C. Dynamic Comet Trail Pool (for flying envelopes!)
    const trailMax = 380;
    const trailPositions = new Float32Array(trailMax * 3);
    const trailSizes = new Float32Array(trailMax);
    const trailLife = new Float32Array(trailMax);
    const trailVel = new Float32Array(trailMax * 3);
    let trailCursor = 0;

    for (let i = 0; i < trailMax; i++) {
      trailPositions[i * 3 + 1] = 9999;
      trailLife[i] = 0;
      trailSizes[i] = 0;
    }

    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    const trailMat = new THREE.PointsMaterial({
      map: starGlowTex,
      size: 0.42,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: 0xffe094,
    });
    const trailPoints = new THREE.Points(trailGeo, trailMat);
    scene.add(trailPoints);

    const spawnTrailParticle = (worldPos: THREE.Vector3, spread = 0.16) => {
      const idx = trailCursor;
      trailCursor = (trailCursor + 1) % trailMax;
      trailPositions[idx * 3] = worldPos.x + (Math.random() - 0.5) * spread;
      trailPositions[idx * 3 + 1] = worldPos.y + (Math.random() - 0.5) * spread;
      trailPositions[idx * 3 + 2] = worldPos.z + (Math.random() - 0.5) * spread;
      trailVel[idx * 3] = (Math.random() - 0.5) * 0.45;
      trailVel[idx * 3 + 1] = (Math.random() - 0.5) * 0.45 + 0.15;
      trailVel[idx * 3 + 2] = (Math.random() - 0.5) * 0.45;
      trailLife[idx] = 1.0;
    };

    // ==========================================
    // 5. SHARED ENVELOPE TEXTURES & GEOMETRIES
    // ==========================================
    const backPocketTex = createEnvelopeBackPocketTexture();
    const flapOuterTex = createFlapOuterTexture();
    const flapInnerTex = createFlapInnerLiningTexture();
    const crackGlowTex = createSealCrackGlowTexture();

    const frontPlaneGeo = new THREE.PlaneGeometry(ENV_W, ENV_H);
    const liningWallGeo = new THREE.PlaneGeometry(ENV_W - 0.03, ENV_H - 0.03);
    const innerCardGeo = new THREE.PlaneGeometry(ENV_W * 0.88, ENV_H * 0.84);
    const hitBoxGeo = new THREE.BoxGeometry(ENV_W * 1.08, ENV_H * 1.12, 0.24);

    // Custom Top Triangular Flap Geometry (hinged at y = 0, tip at y = -ENV_H * 0.60)
    const flapTipY = -ENV_H * 0.60;
    const flapOuterGeo = new THREE.BufferGeometry();
    const outerVerts = new Float32Array([
      -ENV_W / 2, 0, 0,
      0, flapTipY, 0.004,
      ENV_W / 2, 0, 0,
    ]);
    const outerUvs = new Float32Array([0, 1, 0.5, 0, 1, 1]);
    flapOuterGeo.setAttribute('position', new THREE.BufferAttribute(outerVerts, 3));
    flapOuterGeo.setAttribute('uv', new THREE.BufferAttribute(outerUvs, 2));
    flapOuterGeo.computeVertexNormals();

    const flapInnerGeo = new THREE.BufferGeometry();
    const innerVerts = new Float32Array([
      -ENV_W / 2, 0, -0.002,
      ENV_W / 2, 0, -0.002,
      0, flapTipY, 0.002,
    ]);
    const innerUvs = new Float32Array([0, 1, 1, 1, 0.5, 0]);
    flapInnerGeo.setAttribute('position', new THREE.BufferAttribute(innerVerts, 3));
    flapInnerGeo.setAttribute('uv', new THREE.BufferAttribute(innerUvs, 2));
    flapInnerGeo.computeVertexNormals();

    // Shared materials where possible
    const pocketMat = new THREE.MeshStandardMaterial({
      map: backPocketTex,
      transparent: true,
      alphaTest: 0.03,
      roughness: 0.72,
      metalness: 0.06,
    });
    const liningMat = new THREE.MeshStandardMaterial({
      map: flapInnerTex,
      roughness: 0.55,
      metalness: 0.22,
    });
    const flapOuterMat = new THREE.MeshStandardMaterial({
      map: flapOuterTex,
      roughness: 0.72,
      metalness: 0.06,
      side: THREE.FrontSide,
    });
    const flapInnerMat = new THREE.MeshStandardMaterial({
      map: flapInnerTex,
      roughness: 0.52,
      metalness: 0.25,
      side: THREE.FrontSide,
    });

    // Subtle cream parchment texture for the physical 3D inner card
    const createInnerCardMaterial = () => {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 360;
      const ctx = c.getContext('2d')!;
      const g = ctx.createLinearGradient(0, 0, 0, 360);
      g.addColorStop(0, '#fffaf0');
      g.addColorStop(1, '#f0dfc0');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 360);
      ctx.strokeStyle = 'rgba(189, 140, 58, 0.65)';
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 18, 476, 324);

      // Decorative faint ink lines suggesting handwritten text
      ctx.strokeStyle = 'rgba(110, 78, 36, 0.25)';
      ctx.lineWidth = 2.5;
      for (let row = 0; row < 6; row++) {
        const y = 78 + row * 34;
        const pad = row === 0 ? 110 : row === 5 ? 160 : 58;
        ctx.beginPath();
        ctx.moveTo(pad, y);
        ctx.lineTo(512 - 58, y);
        ctx.stroke();
      }

      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({
        map: t,
        roughness: 0.62,
        metalness: 0.05,
        emissive: new THREE.Color(0xffdfa0),
        emissiveIntensity: 0.14,
        side: THREE.DoubleSide,
      });
    };
    const innerCardMat = createInnerCardMaterial();

    // ==========================================
    // 6. BUILD FLOATING 3D ENVELOPES IN SPACE
    // ==========================================
    const envelopeRigs: EnvelopeRigData[] = [];
    const hitMeshes: THREE.Object3D[] = [];
    const activeShards: ShardItem[] = [];
    const activeBursts: SparkBurst[] = [];
    const disposableTextures: THREE.Texture[] = [
      starGlowTex,
      backPocketTex,
      flapOuterTex,
      flapInnerTex,
      crackGlowTex,
    ];

    const total = letters.length;

    letters.forEach((letter, idx) => {
      const group = new THREE.Group();

      // Distribute harmoniously in a 3D celestial spiral/ring so none overlap even as more letters are added
      const goldenAngle = idx * ((Math.PI * 2) / Math.max(1, total));
      const ringRadius = total <= 4 ? 3.2 : 3.85 + (idx % 3) * 0.92;
      const ySpread = ((idx % 3) - 1) * 1.42 + Math.sin(idx * 2.1) * 0.38;
      const orbitBase = new THREE.Vector3(
        Math.cos(goldenAngle) * ringRadius,
        ySpread,
        Math.sin(goldenAngle) * (ringRadius * 0.74),
      );

      // 1. Address Front Face (-Z normal)
      const frontTex = createEnvelopeFrontTexture(letter, recipientName);
      disposableTextures.push(frontTex);
      const frontMat = new THREE.MeshStandardMaterial({
        map: frontTex,
        roughness: 0.7,
        metalness: 0.08,
      });
      const frontMesh = new THREE.Mesh(frontPlaneGeo, frontMat);
      frontMesh.position.z = -0.022;
      frontMesh.rotation.y = Math.PI;
      group.add(frontMesh);

      // 2. Inner Midnight-Gold Constellation Wall (+Z normal)
      const liningWall = new THREE.Mesh(liningWallGeo, liningMat);
      liningWall.position.z = -0.017;
      group.add(liningWall);

      // 3. Physical 3D Parchment Card tucked inside the envelope!
      const innerCard = new THREE.Mesh(innerCardGeo, innerCardMat);
      innerCard.position.set(0, -0.03, -0.005);
      group.add(innerCard);

      // 4. Inner Volumetric Golden Glow Sprite
      const innerLightMat = new THREE.SpriteMaterial({
        map: starGlowTex,
        color: 0xffd275,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const innerLightSprite = new THREE.Sprite(innerLightMat);
      innerLightSprite.position.set(0, 0.35, 0.02);
      innerLightSprite.scale.set(3.4, 2.8, 1);
      group.add(innerLightSprite);

      // 5. Back Folded Paper Pocket (+Z normal, transparent top V cutout)
      const pocketMesh = new THREE.Mesh(frontPlaneGeo, pocketMat);
      pocketMesh.position.z = 0.012;
      group.add(pocketMesh);

      // 6. Articulated Top Triangular Flap (hinged at top edge y = +ENV_H / 2)
      const flapPivot = new THREE.Group();
      flapPivot.position.set(0, ENV_H / 2, 0.015);
      const flapOuterMesh = new THREE.Mesh(flapOuterGeo, flapOuterMat);
      const flapInnerMesh = new THREE.Mesh(flapInnerGeo, flapInnerMat);
      flapPivot.add(flapOuterMesh);
      flapPivot.add(flapInnerMesh);
      group.add(flapPivot);

      // 7. 3D Embossed Wax Seal at the tip of the closed flap
      const palette = letter.sealPalette || 'crimson';
      const sealTex = createWaxSealTexture(monogram, palette);
      disposableTextures.push(sealTex);

      const waxSealGroup = new THREE.Group();
      const sealY = ENV_H / 2 + flapTipY + 0.04; // ~ -0.10
      waxSealGroup.position.set(0, sealY, 0.026);

      const sealBaseGeo = new THREE.CylinderGeometry(0.23, 0.245, 0.022, 32);
      sealBaseGeo.rotateX(Math.PI / 2);
      const sealBaseMat = new THREE.MeshStandardMaterial({
        color: SEAL_PALETTES[palette].hex,
        roughness: 0.42,
        metalness: 0.18,
      });
      const sealBaseMesh = new THREE.Mesh(sealBaseGeo, sealBaseMat);
      waxSealGroup.add(sealBaseMesh);

      const sealCapGeo = new THREE.PlaneGeometry(0.52, 0.52);
      const sealCapMat = new THREE.MeshStandardMaterial({
        map: sealTex,
        transparent: true,
        alphaTest: 0.04,
        roughness: 0.36,
        metalness: 0.22,
      });
      const sealCapMesh = new THREE.Mesh(sealCapGeo, sealCapMat);
      sealCapMesh.position.z = 0.013;
      waxSealGroup.add(sealCapMesh);

      // Glowing golden fissures right before seal breaks
      const crackGlowMat = new THREE.MeshBasicMaterial({
        map: crackGlowTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const crackMesh = new THREE.Mesh( new THREE.PlaneGeometry(0.68, 0.68), crackGlowMat );
      crackMesh.position.z = 0.018;
      waxSealGroup.add(crackMesh);

      group.add(waxSealGroup);

      // 8. Shockwave Ring + Explosion Anchor for Wax Shards
      const explosionGroup = new THREE.Group();
      explosionGroup.position.set(0, sealY, 0.035);
      group.add(explosionGroup);

      const shockwaveGeo = new THREE.RingGeometry(0.18, 0.26, 48);
      const shockwaveMat = new THREE.MeshBasicMaterial({
        color: 0xffdf8e,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const shockwaveMesh = new THREE.Mesh(shockwaveGeo, shockwaveMat);
      explosionGroup.add(shockwaveMesh);

      // 9. Ambient Halo Sprite behind Envelope
      const auraMat = new THREE.SpriteMaterial({
        map: starGlowTex,
        color: 0xffca63,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const auraSprite = new THREE.Sprite(auraMat);
      auraSprite.position.set(0, 0, -0.12);
      auraSprite.scale.set(3.8, 2.7, 1);
      group.add(auraSprite);

      // 10. Invisible Raycast HitBox
      const hitMat = new THREE.MeshBasicMaterial({ visible: false });
      const hitBox = new THREE.Mesh(hitBoxGeo, hitMat);
      hitBox.userData = { letterId: letter.id };
      group.add(hitBox);
      hitMeshes.push(hitBox);

      scene.add(group);

      envelopeRigs.push({
        letter,
        index: idx,
        group,
        hitBox,
        flapPivot,
        waxSealGroup,
        crackGlowMat,
        innerCard,
        innerLightSprite,
        innerLightMat,
        auraSprite,
        auraMat,
        shockwaveMesh,
        shockwaveMat,
        explosionGroup,
        orbitBase,
        orbitRadius: ringRadius,
        orbitAngle: goldenAngle,
        orbitSpeed: 0.072,
        bobPhase: idx * 1.15,
        bobAmp: 0.16 + (idx % 2) * 0.06,
        tiltSeed: new THREE.Vector3(
          (Math.random() - 0.5) * 0.25,
          (Math.random() - 0.5) * 0.35,
          (Math.random() - 0.5) * 0.18,
        ),
        arrived: false,
        hoverAmount: 0,
        dimFactor: 1,
        isGrandFinale: false,
        baseScale: 1.0,
        spawned: true,
      });
    });

    // ==========================================
    // 6B. BUILD ROYAL GIANT SQUAD FINALE ENVELOPE (HIDDEN UNTIL ALL REGULAR LETTERS OPENED!)
    // ==========================================
    let finaleRig: EnvelopeRigData | null = null;
    if (finaleLetter) {
      const fGroup = new THREE.Group();
      fGroup.position.set(0, 9999, -9999);
      fGroup.scale.setScalar(0.001);
      fGroup.visible = false;

      const grandFrontTex = createGrandEnvelopeFrontTexture(recipientName);
      const grandPocketTex = createGrandEnvelopeBackPocketTexture();
      const grandFlapTex = createGrandFlapOuterTexture();
      const grandSealTex = createWaxSealTexture(monogram, 'gold');
      disposableTextures.push(grandFrontTex, grandPocketTex, grandFlapTex, grandSealTex);

      const gFrontMat = new THREE.MeshStandardMaterial({
        map: grandFrontTex,
        roughness: 0.45,
        metalness: 0.28,
      });
      const gFrontMesh = new THREE.Mesh(frontPlaneGeo, gFrontMat);
      gFrontMesh.position.z = -0.022;
      gFrontMesh.rotation.y = Math.PI;
      fGroup.add(gFrontMesh);

      const gLiningWall = new THREE.Mesh(liningWallGeo, liningMat);
      gLiningWall.position.z = -0.017;
      fGroup.add(gLiningWall);

      const gInnerCard = new THREE.Mesh(innerCardGeo, innerCardMat);
      gInnerCard.position.set(0, -0.03, -0.005);
      fGroup.add(gInnerCard);

      const gInnerLightMat = new THREE.SpriteMaterial({
        map: starGlowTex,
        color: 0xffe08a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const gInnerLightSprite = new THREE.Sprite(gInnerLightMat);
      gInnerLightSprite.position.set(0, 0.35, 0.02);
      gInnerLightSprite.scale.set(3.8, 3.1, 1);
      fGroup.add(gInnerLightSprite);

      const gPocketMat = new THREE.MeshStandardMaterial({
        map: grandPocketTex,
        transparent: true,
        alphaTest: 0.03,
        roughness: 0.48,
        metalness: 0.25,
      });
      const gPocketMesh = new THREE.Mesh(frontPlaneGeo, gPocketMat);
      gPocketMesh.position.z = 0.012;
      fGroup.add(gPocketMesh);

      const gFlapPivot = new THREE.Group();
      gFlapPivot.position.set(0, ENV_H / 2, 0.015);
      const gFlapOuterMat = new THREE.MeshStandardMaterial({
        map: grandFlapTex,
        roughness: 0.48,
        metalness: 0.25,
        side: THREE.FrontSide,
      });
      gFlapPivot.add(new THREE.Mesh(flapOuterGeo, gFlapOuterMat));
      gFlapPivot.add(new THREE.Mesh(flapInnerGeo, flapInnerMat));
      fGroup.add(gFlapPivot);

      const sealY = ENV_H / 2 + flapTipY + 0.04;
      const gWaxSealGroup = new THREE.Group();
      gWaxSealGroup.position.set(0, sealY, 0.026);

      const gSealBaseGeo = new THREE.CylinderGeometry(0.26, 0.275, 0.026, 36);
      gSealBaseGeo.rotateX(Math.PI / 2);
      const gSealBaseMat = new THREE.MeshStandardMaterial({
        color: SEAL_PALETTES.gold.hex,
        roughness: 0.32,
        metalness: 0.42,
      });
      gWaxSealGroup.add(new THREE.Mesh(gSealBaseGeo, gSealBaseMat));

      const gSealCapMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.58, 0.58),
        new THREE.MeshStandardMaterial({
          map: grandSealTex,
          transparent: true,
          alphaTest: 0.04,
          roughness: 0.3,
          metalness: 0.38,
        }),
      );
      gSealCapMesh.position.z = 0.014;
      gWaxSealGroup.add(gSealCapMesh);

      const gCrackGlowMat = new THREE.MeshBasicMaterial({
        map: crackGlowTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const gCrackMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.74), gCrackGlowMat);
      gCrackMesh.position.z = 0.019;
      gWaxSealGroup.add(gCrackMesh);
      fGroup.add(gWaxSealGroup);

      const gExplosionGroup = new THREE.Group();
      gExplosionGroup.position.set(0, sealY, 0.035);
      fGroup.add(gExplosionGroup);

      const gShockwaveMat = new THREE.MeshBasicMaterial({
        color: 0xffe89e,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const gShockwaveMesh = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 48), gShockwaveMat);
      gExplosionGroup.add(gShockwaveMesh);

      const gAuraMat = new THREE.SpriteMaterial({
        map: starGlowTex,
        color: 0xffd770,
        transparent: true,
        opacity: 0.82,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const gAuraSprite = new THREE.Sprite(gAuraMat);
      gAuraSprite.position.set(0, 0, -0.15);
      gAuraSprite.scale.set(4.8, 3.5, 1);
      fGroup.add(gAuraSprite);

      const gHitBox = new THREE.Mesh(hitBoxGeo, new THREE.MeshBasicMaterial({ visible: false }));
      gHitBox.userData = { letterId: finaleLetter.id };
      fGroup.add(gHitBox);
      hitMeshes.push(gHitBox);

      scene.add(fGroup);

      finaleRig = {
        letter: finaleLetter,
        index: letters.length,
        group: fGroup,
        hitBox: gHitBox,
        flapPivot: gFlapPivot,
        waxSealGroup: gWaxSealGroup,
        crackGlowMat: gCrackGlowMat,
        innerCard: gInnerCard,
        innerLightSprite: gInnerLightSprite,
        innerLightMat: gInnerLightMat,
        auraSprite: gAuraSprite,
        auraMat: gAuraMat,
        shockwaveMesh: gShockwaveMesh,
        shockwaveMat: gShockwaveMat,
        explosionGroup: gExplosionGroup,
        orbitBase: new THREE.Vector3(0, 0.08, 1.15),
        orbitRadius: 0,
        orbitAngle: 0,
        orbitSpeed: 0,
        bobPhase: 0,
        bobAmp: 0.14,
        tiltSeed: new THREE.Vector3(0, 0, 0),
        arrived: false,
        hoverAmount: 0,
        dimFactor: 1,
        isGrandFinale: true,
        baseScale: 1.62,
        spawned: false,
      };
      envelopeRigs.push(finaleRig);
    }

    // Sync visuals for already-opened vs unread envelopes
      const syncOpenedVisuals = () => {
      envelopeRigs.forEach((rig) => {
        if (!rig.spawned || rig.letter.id === activeIdRef.current) return;
        const isOpened = openedIdsRef.current.has(rig.letter.id);
        if (isOpened) {
          rig.waxSealGroup.visible = false;
          rig.flapPivot.rotation.x = -Math.PI * 0.78;
          rig.innerCard.position.set(0, 0.16, -0.005);
          rig.innerCard.scale.set(1, 1, 1);
          rig.auraMat.color.setHex(rig.isGrandFinale ? 0xffd770 : 0x9ec0ff);
          rig.auraMat.opacity = rig.isGrandFinale ? 0.65 : 0.26;
        } else {
          rig.waxSealGroup.visible = true;
          rig.waxSealGroup.scale.set(1, 1, 1);
          rig.flapPivot.rotation.x = 0;
          rig.innerCard.position.set(0, -0.03, -0.005);
          rig.innerCard.scale.set(1, 1, 1);
          rig.auraMat.color.setHex(rig.isGrandFinale ? 0xffd770 : 0xffca63);
          rig.auraMat.opacity = rig.isGrandFinale ? 0.85 : 0.52;
        }
      });
    };

    // ==========================================
    // 7. WAX SEAL EXPLOSION GENERATOR
    // ==========================================
    const triggerWaxSealShatter = (rig: EnvelopeRigData) => {
      const palette = rig.letter.sealPalette || 'crimson';
      const sealHex = SEAL_PALETTES[palette].hex;

      // 1. 16 Physical 3D Wax Shards flying toward the screen!
      const shardCount = 16;
      for (let i = 0; i < shardCount; i++) {
        const radius = 0.045 + Math.random() * 0.055;
        const shardGeo = new THREE.CylinderGeometry(radius * 0.7, radius, 0.024, 5);
        const shardMat = new THREE.MeshStandardMaterial({
          color: i % 4 === 0 ? 0xf5cf76 : sealHex,
          roughness: 0.35,
          metalness: 0.28,
          transparent: true,
          opacity: 1,
        });
        const mesh = new THREE.Mesh(shardGeo, shardMat);
        const angle = (i / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        mesh.position.set(Math.cos(angle) * 0.08, Math.sin(angle) * 0.08, 0.02);
        mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
        rig.explosionGroup.add(mesh);

        const speed = 1.4 + Math.random() * 2.2;
        activeShards.push({
          mesh,
          vel: new THREE.Vector3(
            Math.cos(angle) * speed,
            Math.sin(angle) * speed + 0.55,
            1.2 + Math.random() * 2.0,
          ),
          rotVel: new THREE.Vector3(
            (Math.random() - 0.5) * 14,
            (Math.random() - 0.5) * 14,
            (Math.random() - 0.5) * 14,
          ),
          life: 0,
          maxLife: 1.15 + Math.random() * 0.35,
        });
      }

      // 2. 150 Golden Starburst Sparks
      const sparkCount = 150;
      const sPos = new Float32Array(sparkCount * 3);
      const sVel = new Float32Array(sparkCount * 3);
      for (let i = 0; i < sparkCount; i++) {
        sPos[i * 3] = 0;
        sPos[i * 3 + 1] = 0;
        sPos[i * 3 + 2] = 0.02;

        const theta = Math.random() * Math.PI * 2;
        const spd = 0.8 + Math.random() * 3.8;
        sVel[i * 3] = Math.cos(theta) * spd;
        sVel[i * 3 + 1] = Math.sin(theta) * spd + 0.35;
        sVel[i * 3 + 2] = 0.6 + Math.random() * 2.8;
      }
      const bGeo = new THREE.BufferGeometry();
      bGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
      const bMat = new THREE.PointsMaterial({
        map: starGlowTex,
        size: 0.22,
        color: 0xffe49c,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const points = new THREE.Points(bGeo, bMat);
      rig.explosionGroup.add(points);
      activeBursts.push({
        points,
        velocities: sVel,
        life: 0,
        maxLife: 1.25,
      });

      // 3. Shockwave Ring Expansion
      rig.shockwaveMesh.scale.set(0.2, 0.2, 1);
      rig.shockwaveMat.opacity = 0.95;
      gsap.to(rig.shockwaveMesh.scale, {
        x: 6.5,
        y: 6.5,
        duration: 0.72,
        ease: 'power2.out',
      });
      gsap.to(rig.shockwaveMat, {
        opacity: 0,
        duration: 0.72,
        ease: 'power2.out',
      });
    };

    // ==========================================
    // 8. ENTRANCE COMET FLY-IN SEQUENCE
    // ==========================================
    let entranceTweens: gsap.core.Tween[] = [];

    const playEntranceComets = () => {
      entranceTweens.forEach((tw) => tw.kill());
      entranceTweens = [];

      const elapsedNow = clock.getElapsedTime();

      envelopeRigs.forEach((rig, idx) => {
        if (rig.isGrandFinale) return;
        rig.arrived = false;

        // Compute destination in current orbit
        const curAngle = rig.orbitAngle + elapsedNow * rig.orbitSpeed;
        const targetPos = new THREE.Vector3(
          Math.cos(curAngle) * rig.orbitRadius,
          rig.orbitBase.y + Math.sin(elapsedNow * 1.1 + rig.bobPhase) * rig.bobAmp,
          Math.sin(curAngle) * (rig.orbitRadius * 0.72),
        );

        // Start far out in deep cosmos along sweeping arc
        const startAngle = curAngle - 1.9;
        const startPos = new THREE.Vector3(
          Math.cos(startAngle) * 24,
          targetPos.y + 9 + (idx % 3) * 2.5,
          -28 - idx * 3.5,
        );
        const ctrlPos = new THREE.Vector3(
          Math.cos(curAngle - 0.8) * 11,
          targetPos.y + 3.2,
          targetPos.z + 4.5,
        );

        rig.group.position.copy(startPos);
        rig.group.scale.setScalar(0.15);

        const proxy = { t: 0 };
        const delay = 0.12 + idx * 0.14;
        const stereoPan = THREE.MathUtils.clamp(targetPos.x / 5.2, -0.85, 0.85);
        soundEngine.playCometArrival(delay, stereoPan);

        const tw = gsap.to(proxy, {
          t: 1,
          delay,
          duration: 1.55,
          ease: 'power3.out',
          onUpdate: () => {
            const u = proxy.t;
            const inv = 1 - u;
            // Quadratic Bezier curve in 3D
            rig.group.position.set(
              inv * inv * startPos.x + 2 * inv * u * ctrlPos.x + u * u * targetPos.x,
              inv * inv * startPos.y + 2 * inv * u * ctrlPos.y + u * u * targetPos.y,
              inv * inv * startPos.z + 2 * inv * u * ctrlPos.z + u * u * targetPos.z,
            );
            const s = THREE.MathUtils.lerp(0.15, 1.0, Math.min(1, u * 1.25));
            rig.group.scale.setScalar(s);
            rig.group.rotation.set(
              (1 - u) * 0.8,
              Math.PI + (1 - u) * Math.PI * 1.5,
              (1 - u) * -0.45,
            );

            // Emit golden comet trail
            spawnTrailParticle(rig.group.position, 0.22);
            if (Math.random() > 0.35) {
              spawnTrailParticle(rig.group.position, 0.34);
            }
          },
          onComplete: () => {
            rig.arrived = true;
          },
        });
        entranceTweens.push(tw);
      });
    };

    // ==========================================
    // 9. HERO ENVELOPE OPENING CHOREOGRAPHY
    // ==========================================
    let activeTimeline: gsap.core.Timeline | null = null;
    let heroRig: EnvelopeRigData | null = null;

    const openEnvelope = (id: string) => {
      const rig = envelopeRigs.find((r) => r.letter.id === id);
      if (!rig) return;

      if (activeTimeline) {
        activeTimeline.kill();
        activeTimeline = null;
      }

      // If switching directly from another open envelope, reset previous one cleanly
      if (heroRig && heroRig.letter.id !== id) {
        heroRig.arrived = true;
        heroRig.innerLightMat.opacity = 0;
        heroRig.group.scale.setScalar(heroRig.baseScale);
      }

      heroRig = rig;
      rig.arrived = false; // Detach from passive orbit loop

      // Reset envelope pieces so even re-opening an already-read letter plays the full magic!
      rig.waxSealGroup.visible = true;
      rig.waxSealGroup.scale.set(1, 1, 1);
      rig.crackGlowMat.opacity = 0;
      rig.flapPivot.rotation.x = 0;
      rig.innerCard.position.set(0, -0.03, -0.005);
      rig.innerCard.rotation.set(0, 0, 0);
      rig.innerCard.scale.set(1, 1, 1);
      rig.innerLightMat.opacity = 0;

      // Compute exact camera-locked hero position so it ALWAYS lands center-screen!
      const camForward = new THREE.Vector3();
      camera.getWorldDirection(camForward);
      const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      const camRight = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);

      const aspect = container.clientWidth / Math.max(1, container.clientHeight);
      const baseHeroDist = aspect < 0.68 ? 4.35 : aspect < 1.0 ? 3.75 : 3.25;
      const heroDist = rig.isGrandFinale ? baseHeroDist * 1.28 : baseHeroDist;
      const heroCenter = camera.position.clone().addScaledVector(camForward, heroDist);

      const startPos = rig.group.position.clone();
      const midCtrl = startPos
        .clone()
        .lerp(heroCenter, 0.5)
        .addScaledVector(camUp, 0.85)
        .addScaledVector(camRight, 0.55);

      const startQuat = rig.group.quaternion.clone();
      const targetCamQuat = camera.quaternion.clone();
      const yAxis = new THREE.Vector3(0, 1, 0);
      const zAxis = new THREE.Vector3(0, 0, 1);

      // Position golden hero point light right in front of envelope
      heroGoldLight.position
        .copy(heroCenter)
        .addScaledVector(camForward, -1.1)
        .addScaledVector(camUp, 0.5);

      // Dim & push back background envelopes
      envelopeRigs.forEach((other) => {
        if (other.letter.id !== id) {
          gsap.to(other, { dimFactor: 0.45, duration: 0.7, ease: 'power2.out' });
        } else {
          other.dimFactor = 1;
        }
      });

      soundEngine.playSummonFlight();

      const animState = {
        flight: 0,
        spinY: Math.PI * 1.15,
        tremor: 0,
        dipY: 0,
      };

      const tl = gsap.timeline();
      activeTimeline = tl;

      // STAGE 1: Sweeping 3D Flight & Pirouette toward Camera (0.00s -> 0.82s)
      tl.to(
        animState,
        {
          flight: 1,
          spinY: 0,
          duration: 0.82,
          ease: 'power3.inOut',
          onUpdate: () => {
            const u = animState.flight;
            const inv = 1 - u;
            rig.group.position.set(
              inv * inv * startPos.x + 2 * inv * u * midCtrl.x + u * u * heroCenter.x,
              inv * inv * startPos.y + 2 * inv * u * midCtrl.y + u * u * heroCenter.y,
              inv * inv * startPos.z + 2 * inv * u * midCtrl.z + u * u * heroCenter.z,
            );

            const spinQ = new THREE.Quaternion().setFromAxisAngle(yAxis, animState.spinY);
            const desiredQ = targetCamQuat.clone().multiply(spinQ);
            rig.group.quaternion.slerpQuaternions(startQuat, desiredQ, Math.min(1, u * 1.35));

            spawnTrailParticle(rig.group.position, 0.25);
          },
        },
        0,
      );

      tl.to(
        heroGoldLight,
        {
          intensity: 3.4,
          duration: 0.8,
          ease: 'power2.out',
        },
        0.1,
      );

      // STAGE 2: Wax Seal Ignites with Golden Fissures & Trembles (0.78s -> 1.24s)
      tl.call(
        () => {
          soundEngine.playSealCrackingTension();
        },
        [],
        0.78,
      );

      tl.to(
        rig.crackGlowMat,
        {
          opacity: 1,
          duration: 0.44,
          ease: 'power2.in',
        },
        0.78,
      );

      tl.to(
        rig.waxSealGroup.scale,
        {
          x: 1.16,
          y: 1.16,
          z: 1.16,
          duration: 0.44,
          ease: 'power2.in',
        },
        0.78,
      );

      tl.to(
        animState,
        {
          tremor: 1,
          duration: 0.44,
          ease: 'power2.in',
          onUpdate: () => {
            const shake = animState.tremor * 0.022;
            rig.group.position
              .copy(heroCenter)
              .addScaledVector(camRight, (Math.random() - 0.5) * shake * 2)
              .addScaledVector(camUp, (Math.random() - 0.5) * shake * 2);
            const tiltQ = new THREE.Quaternion().setFromAxisAngle(
              zAxis,
              (Math.random() - 0.5) * animState.tremor * 0.035,
            );
            rig.group.quaternion.copy(targetCamQuat).multiply(tiltQ);
          },
        },
        0.78,
      );

      // STAGE 3: WAX SEAL SHATTERS INTO 3D SHARDS + SPARKS! (1.24s)
      tl.call(
        () => {
          rig.group.position.copy(heroCenter);
          rig.group.quaternion.copy(targetCamQuat);
          rig.waxSealGroup.visible = false;
          rig.crackGlowMat.opacity = 0;
          soundEngine.playWaxSealShatter();
          triggerWaxSealShatter(rig);
        },
        [],
        1.24,
      );

      tl.to(
        heroGoldLight,
        {
          intensity: 6.5,
          duration: 0.16,
          yoyo: true,
          repeat: 1,
        },
        1.24,
      );

      // STAGE 4: 3D Top Flap Swings Open + Inner Starry Glow Erupts (1.30s -> 1.86s)
      tl.call(
        () => {
          soundEngine.playEnvelopeFlapOpen();
        },
        [],
        1.30,
      );

      tl.to(
        rig.flapPivot.rotation,
        {
          x: -Math.PI * 0.94,
          duration: 0.58,
          ease: 'back.out(1.4)',
        },
        1.30,
      );

      tl.to(
        rig.innerLightMat,
        {
          opacity: 0.92,
          duration: 0.48,
          ease: 'power2.out',
        },
        1.34,
      );

      // STAGE 5: Physical 3D Parchment Rises Out of Pocket & Sweeps Toward Screen! (1.68s -> 2.35s)
      tl.call(
        () => {
          soundEngine.playPaperUnfold();
        },
        [],
        1.70,
      );

      tl.to(
        rig.innerCard.position,
        {
          y: 0.96,
          z: 0.16,
          duration: 0.42,
          ease: 'power2.out',
        },
        1.68,
      );

      tl.to(
        animState,
        {
          dipY: -0.78,
          duration: 0.58,
          ease: 'power2.inOut',
          onUpdate: () => {
            rig.group.position.copy(heroCenter).addScaledVector(camUp, animState.dipY);
          },
        },
        1.82,
      );

      tl.to(
        rig.innerCard.position,
        {
          y: 0.72,
          z: 1.35,
          duration: 0.48,
          ease: 'power3.inOut',
        },
        1.96,
      );

      tl.to(
        rig.innerCard.scale,
        {
          x: 1.48,
          y: 1.48,
          duration: 0.48,
          ease: 'power3.inOut',
        },
        1.96,
      );

      // Hand off seamlessly to the 3D Trifold Parchment Unfolding Overlay!
      tl.call(
        () => {
          onReadyUnfoldRef.current();
        },
        [],
        2.12,
      );

      tl.to(
        rig.innerLightMat,
        {
          opacity: 0.35,
          duration: 0.5,
        },
        2.15,
      );
    };

    const closeActiveEnvelope = () => {
      if (activeTimeline) {
        activeTimeline.kill();
        activeTimeline = null;
      }

      gsap.to(heroGoldLight, { intensity: 0, duration: 0.55 });

      envelopeRigs.forEach((other) => {
        gsap.to(other, { dimFactor: 1, duration: 0.65, ease: 'power2.out' });
      });

      if (!heroRig) return;
      const rig = heroRig;
      heroRig = null;

      soundEngine.playFoldClose();

      const elapsedNow = clock.getElapsedTime();
      const targetAngle = rig.orbitAngle + (elapsedNow + 0.75) * rig.orbitSpeed;
      const destPos = rig.isGrandFinale
        ? rig.orbitBase.clone()
        : new THREE.Vector3(
            Math.cos(targetAngle) * rig.orbitRadius,
            rig.orbitBase.y + Math.sin((elapsedNow + 0.75) * 1.1 + rig.bobPhase) * rig.bobAmp,
            Math.sin(targetAngle) * (rig.orbitRadius * 0.72),
          );

      gsap.to(rig.innerLightMat, { opacity: 0, duration: 0.35 });
      gsap.to(rig.innerCard.scale, { x: 1, y: 1, duration: 0.45, ease: 'power2.out' });
      gsap.to(rig.innerCard.position, {
        x: 0,
        y: 0.16,
        z: -0.005,
        duration: 0.5,
        ease: 'power2.inOut',
      });
      gsap.to(rig.flapPivot.rotation, {
        x: -Math.PI * 0.78,
        duration: 0.55,
        ease: 'power2.out',
      });

      gsap.to(rig.group.position, {
        x: destPos.x,
        y: destPos.y,
        z: destPos.z,
        duration: 0.78,
        ease: 'power3.inOut',
        onComplete: () => {
          rig.arrived = true;
          syncOpenedVisuals();
        },
      });
    };

    const spawnGrandFinale = () => {
      if (!finaleRig || finaleRig.spawned) return;
      finaleRig.spawned = true;
      finaleRig.arrived = false;
      finaleRig.group.visible = true;

      soundEngine.playGrandFinaleArrival();

      // Expand outer ring of regular letters gracefully to crown the center stage!
      envelopeRigs.forEach((r) => {
        if (!r.isGrandFinale) {
          gsap.to(r, {
            orbitRadius: r.orbitRadius * 1.18,
            duration: 1.5,
            ease: 'power2.out',
          });
        }
      });

      const startPos = new THREE.Vector3(0, 6.2, -26);
      const ctrlPos = new THREE.Vector3(3.2, 2.2, -6);
      const destPos = finaleRig.orbitBase.clone();
      finaleRig.group.position.copy(startPos);
      finaleRig.group.scale.setScalar(0.12);

      const proxy = { t: 0 };
      gsap.to(proxy, {
        t: 1,
        duration: 1.85,
        ease: 'power3.out',
        onUpdate: () => {
          if (!finaleRig) return;
          const u = proxy.t;
          const inv = 1 - u;
          finaleRig.group.position.set(
            inv * inv * startPos.x + 2 * inv * u * ctrlPos.x + u * u * destPos.x,
            inv * inv * startPos.y + 2 * inv * u * ctrlPos.y + u * u * destPos.y,
            inv * inv * startPos.z + 2 * inv * u * ctrlPos.z + u * u * destPos.z,
          );
          const sc = THREE.MathUtils.lerp(0.12, finaleRig.baseScale, Math.min(1, u * 1.15));
          finaleRig.group.scale.setScalar(sc);
          finaleRig.group.rotation.set((1 - u) * 0.5, Math.PI + (1 - u) * Math.PI * 2, 0);

          spawnTrailParticle(finaleRig.group.position, 0.42);
          spawnTrailParticle(finaleRig.group.position, 0.65);
        },
        onComplete: () => {
          if (!finaleRig) return;
          finaleRig.arrived = true;
          finaleRig.shockwaveMesh.scale.set(0.25, 0.25, 1);
          finaleRig.shockwaveMat.opacity = 0.9;
          gsap.to(finaleRig.shockwaveMesh.scale, { x: 8, y: 8, duration: 0.9, ease: 'power2.out' });
          gsap.to(finaleRig.shockwaveMat, { opacity: 0, duration: 0.9, ease: 'power2.out' });
        },
      });
    };

    const resetGrandFinale = () => {
      if (!finaleRig) return;
      finaleRig.spawned = false;
      finaleRig.arrived = false;
      finaleRig.group.visible = false;
      finaleRig.group.position.set(0, 9999, -9999);
      finaleRig.group.scale.setScalar(0.001);
    };

    const parkForIntro = () => {
      entranceTweens.forEach((tw) => tw.kill());
      entranceTweens = [];
      envelopeRigs.forEach((rig) => {
        if (rig.isGrandFinale) return;
        rig.arrived = false;
        rig.group.position.set(0, 0, -45);
        rig.group.scale.setScalar(0.001);
      });
    };

    sceneApiRef.current = {
      openEnvelope,
      closeActiveEnvelope,
      playEntranceComets,
      syncOpenedVisuals,
      parkForIntro,
      spawnGrandFinale,
      resetGrandFinale,
    };

    // ==========================================
    // 10. INTERACTIVE ORBIT, HOVER & CLICK RAYCASTING
    // ==========================================
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2(-99, -99);
    let hoveredId: string | null = null;

    let isDragging = false;
    let pointerDownPos = { x: 0, y: 0 };
    let lastPointerPos = { x: 0, y: 0 };
    let targetAzimuth = 0;
    let currentAzimuth = 0;
    let targetElevation = 0.06;
    let currentElevation = 0.06;
    let targetZoomOffset = 0;
    let currentZoomOffset = 0;
    let mouseParallaxX = 0;
    let mouseParallaxY = 0;

    const updatePointerNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      mouseParallaxX = pointerNDC.x * 0.38;
      mouseParallaxY = pointerNDC.y * 0.24;
    };

    const handlePointerDown = (e: PointerEvent) => {
      soundEngine.unlock();
      if (stageRef.current !== 'universe') return;
      isDragging = true;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      lastPointerPos = { x: e.clientX, y: e.clientY };
      updatePointerNDC(e.clientX, e.clientY);
    };

    const handlePointerMove = (e: PointerEvent) => {
      updatePointerNDC(e.clientX, e.clientY);

      if (isDragging && stageRef.current === 'universe') {
        const dx = e.clientX - lastPointerPos.x;
        const dy = e.clientY - lastPointerPos.y;
        lastPointerPos = { x: e.clientX, y: e.clientY };
        targetAzimuth -= dx * 0.0055;
        targetElevation = THREE.MathUtils.clamp(targetElevation + dy * 0.0042, -0.52, 0.58);
        soundEngine.playOrbitDragWhoosh(Math.hypot(dx, dy), pointerNDC.x * 0.8);
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (stageRef.current !== 'universe') return;

      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved < 9) {
        updatePointerNDC(e.clientX, e.clientY);
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(hitMeshes, false);
        if (hits.length > 0) {
          const hitId = hits[0].object.userData.letterId as string;
          const found = envelopeRigs.find((r) => r.letter.id === hitId);
          if (found) {
            onHoverRef.current(null, null);
            onSelectRef.current(found.letter);
          }
        }
      }
    };

    const handleWheel = (e: WheelEvent) => {
      if (stageRef.current !== 'universe') return;
      soundEngine.playZoomPulse(e.deltaY < 0);
      targetZoomOffset = THREE.MathUtils.clamp(targetZoomOffset + e.deltaY * 0.004, -2.6, 4.2);
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    domEl.addEventListener('wheel', handleWheel, { passive: true });

    // ==========================================
    // 11. ANIMATION LOOP (60 FPS)
    // ==========================================
    const clock = new THREE.Clock();
    let prevTime = 0;
    let rafId = 0;
    const projVec = new THREE.Vector3();

    // Hold envelopes deep beyond the singularity while on the Squad Photo intro;
    // as soon as the Black Hole crosses the horizon (replayKey > 0), they streak in as comets!
    syncOpenedVisuals();
    if (introHoldingRef.current) {
      envelopeRigs.forEach((rig) => {
        rig.arrived = false;
        rig.group.position.set(0, 0, -45);
        rig.group.scale.setScalar(0.001);
      });
    } else {
      playEntranceComets();
    }

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const dt = Math.min(0.05, elapsed - prevTime);
      prevTime = elapsed;

      skyUniforms.uTime.value = elapsed;
      starUniforms.uTime.value = elapsed;

      // 1. Camera smooth damping in universe mode
      if (stageRef.current === 'universe') {
        currentAzimuth = THREE.MathUtils.lerp(currentAzimuth, targetAzimuth, 0.065);
        currentElevation = THREE.MathUtils.lerp(currentElevation, targetElevation, 0.065);
        currentZoomOffset = THREE.MathUtils.lerp(currentZoomOffset, targetZoomOffset, 0.075);

        const dist = getBaseCamDist() + currentZoomOffset;
        const cx = Math.sin(currentAzimuth) * Math.cos(currentElevation) * dist + mouseParallaxX;
        const cy = Math.sin(currentElevation) * dist + mouseParallaxY;
        const cz = Math.cos(currentAzimuth) * Math.cos(currentElevation) * dist;

        camera.position.lerp(new THREE.Vector3(cx, cy, cz), 0.12);
        camera.lookAt(0, 0, 0);
      }

      // 2. Raycast hover in universe mode
      if (stageRef.current === 'universe' && !isDragging) {
        raycaster.setFromCamera(pointerNDC, camera);
        const hits = raycaster.intersectObjects(hitMeshes, false);
        const newHoverId = hits.length > 0 ? (hits[0].object.userData.letterId as string) : null;

        if (newHoverId !== hoveredId) {
          hoveredId = newHoverId;
          domEl.style.cursor = hoveredId ? 'pointer' : 'grab';
          if (hoveredId) {
            const hRigSound = envelopeRigs.find((r) => r.letter.id === hoveredId);
            let hoverPan = 0;
            if (hRigSound) {
              projVec.copy(hRigSound.group.position).project(camera);
              hoverPan = THREE.MathUtils.clamp(projVec.x * 0.85, -0.85, 0.85);
            }
            soundEngine.playHoverShimmer(hoverPan);
          } else {
            onHoverRef.current(null, null);
          }
        }

        if (hoveredId) {
          const hRig = envelopeRigs.find((r) => r.letter.id === hoveredId);
          if (hRig) {
            projVec.copy(hRig.group.position);
            projVec.project(camera);
            const rect = domEl.getBoundingClientRect();
            const sx = (projVec.x * 0.5 + 0.5) * rect.width;
            const sy = (-projVec.y * 0.5 + 0.5) * rect.height;
            onHoverRef.current(hRig.letter, { x: sx, y: sy });
          }
        }
      } else if (isDragging && stageRef.current === 'universe') {
        domEl.style.cursor = 'grabbing';
      } else {
        domEl.style.cursor = 'default';
      }

      // 3. Update Floating Envelopes in Orbit
      envelopeRigs.forEach((rig) => {
        if (!rig.spawned) return;
        const isHovered = stageRef.current === 'universe' && hoveredId === rig.letter.id;
        rig.hoverAmount = THREE.MathUtils.lerp(rig.hoverAmount, isHovered ? 1 : 0, 0.12);

        if (rig.arrived && rig.letter.id !== activeIdRef.current) {
          let ox: number, oy: number, oz: number;
          if (rig.isGrandFinale) {
            ox = rig.orbitBase.x;
            oy = rig.orbitBase.y + Math.sin(elapsed * 1.45) * rig.bobAmp;
            oz = rig.orbitBase.z;
          } else {
            const ang = rig.orbitAngle + elapsed * rig.orbitSpeed;
            ox = Math.cos(ang) * rig.orbitRadius;
            oy = rig.orbitBase.y + Math.sin(elapsed * 1.15 + rig.bobPhase) * rig.bobAmp;
            oz = Math.sin(ang) * (rig.orbitRadius * 0.72);
          }

          // Pull slightly closer toward camera on hover
          const targetPos = new THREE.Vector3(ox, oy + rig.hoverAmount * 0.18, oz);
          if (rig.hoverAmount > 0.01) {
            targetPos.lerp(camera.position, rig.hoverAmount * 0.08);
          }
          // Push outward softly when another letter is open
          if (rig.dimFactor < 0.99) {
            targetPos.multiplyScalar(1 + (1 - rig.dimFactor) * 0.35);
          }

          rig.group.position.lerp(targetPos, 0.09);

          // Face the front address side (-Z) mostly toward the camera with gentle floating tilt!
          const dummy = new THREE.Object3D();
          dummy.position.copy(rig.group.position);
          dummy.lookAt(camera.position);
          dummy.rotateY(
            Math.PI +
              Math.sin(elapsed * 0.7 + rig.bobPhase) *
                (rig.isGrandFinale ? 0.12 : 0.24) *
                (1 - rig.hoverAmount * 0.7),
          );
          dummy.rotateX(
            Math.cos(elapsed * 0.6 + rig.index) *
              (rig.isGrandFinale ? 0.06 : 0.12) *
              (1 - rig.hoverAmount * 0.7),
          );
          dummy.rotateZ(
            Math.sin(elapsed * 0.5 + rig.index * 1.3) *
              (rig.isGrandFinale ? 0.04 : 0.09) *
              (1 - rig.hoverAmount * 0.8),
          );

          rig.group.quaternion.slerp(dummy.quaternion, 0.08);

          const targetScale = rig.baseScale * (1 + rig.hoverAmount * 0.12) * rig.dimFactor;
          rig.group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12);

          // Pulse aura softly
          const isOpened = openedIdsRef.current.has(rig.letter.id);
          const baseOp = rig.isGrandFinale
            ? 0.72 + Math.sin(elapsed * 2.8) * 0.18
            : isOpened
              ? 0.24
              : 0.48 + Math.sin(elapsed * 2.4 + rig.bobPhase) * 0.12;
          rig.auraMat.opacity = (baseOp + rig.hoverAmount * 0.35) * rig.dimFactor;

          if ((isHovered && Math.random() > 0.68) || (rig.isGrandFinale && Math.random() > 0.82)) {
            spawnTrailParticle(rig.group.position, rig.isGrandFinale ? 1.8 : 1.3);
          }
        }
      });

      // 4. Drift Golden Motes
      const mArr = moteGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < moteCount; i++) {
        mArr[i * 3] = moteBase[i * 3] + Math.sin(elapsed * 0.35 + i) * 0.45;
        mArr[i * 3 + 1] = moteBase[i * 3 + 1] + Math.cos(elapsed * 0.42 + i * 0.7) * 0.55;
      }
      moteGeo.attributes.position.needsUpdate = true;

      // 5. Update Comet Trail Particles
      let trailDirty = false;
      for (let i = 0; i < trailMax; i++) {
        if (trailLife[i] > 0) {
          trailDirty = true;
          trailLife[i] -= dt * 1.55;
          if (trailLife[i] <= 0) {
            trailPositions[i * 3 + 1] = 9999;
          } else {
            trailPositions[i * 3] += trailVel[i * 3] * dt;
            trailPositions[i * 3 + 1] += trailVel[i * 3 + 1] * dt;
            trailPositions[i * 3 + 2] += trailVel[i * 3 + 2] * dt;
          }
        }
      }
      if (trailDirty) {
        trailGeo.attributes.position.needsUpdate = true;
      }

      // 6. Update Shattered 3D Wax Shards
      for (let i = activeShards.length - 1; i >= 0; i--) {
        const s = activeShards[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          s.mesh.parent?.remove(s.mesh);
          s.mesh.geometry.dispose();
          (s.mesh.material as THREE.Material).dispose();
          activeShards.splice(i, 1);
        } else {
          s.vel.y -= 3.6 * dt; // Gravity
          s.mesh.position.addScaledVector(s.vel, dt);
          s.mesh.rotation.x += s.rotVel.x * dt;
          s.mesh.rotation.y += s.rotVel.y * dt;
          s.mesh.rotation.z += s.rotVel.z * dt;
          (s.mesh.material as THREE.MeshStandardMaterial).opacity =
            1 - Math.pow(s.life / s.maxLife, 1.8);
        }
      }

      // 7. Update Golden Starburst Sparks
      for (let i = activeBursts.length - 1; i >= 0; i--) {
        const b = activeBursts[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          b.points.parent?.remove(b.points);
          b.points.geometry.dispose();
          (b.points.material as THREE.Material).dispose();
          activeBursts.splice(i, 1);
        } else {
          const arr = b.points.geometry.attributes.position.array as Float32Array;
          const count = arr.length / 3;
          for (let p = 0; p < count; p++) {
            b.velocities[p * 3] *= 0.96;
            b.velocities[p * 3 + 1] = b.velocities[p * 3 + 1] * 0.96 - 1.2 * dt;
            b.velocities[p * 3 + 2] *= 0.96;
            arr[p * 3] += b.velocities[p * 3] * dt;
            arr[p * 3 + 1] += b.velocities[p * 3 + 1] * dt;
            arr[p * 3 + 2] += b.velocities[p * 3 + 2] * dt;
          }
          b.points.geometry.attributes.position.needsUpdate = true;
          (b.points.material as THREE.PointsMaterial).opacity = 1 - b.life / b.maxLife;
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    // ==========================================
    // 12. RESIZE & CLEANUP
    // ==========================================
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      entranceTweens.forEach((tw) => tw.kill());
      if (activeTimeline) activeTimeline.kill();
      window.removeEventListener('resize', handleResize);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      domEl.removeEventListener('wheel', handleWheel);

      disposableTextures.forEach((t) => t.dispose());
      skyGeo.dispose();
      skyMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      trailGeo.dispose();
      trailMat.dispose();
      frontPlaneGeo.dispose();
      liningWallGeo.dispose();
      innerCardGeo.dispose();
      hitBoxGeo.dispose();
      flapOuterGeo.dispose();
      flapInnerGeo.dispose();
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [letters, recipientName, monogram]);

  // Trigger open / close animations when activeLetterId changes
  useEffect(() => {
    if (!sceneApiRef.current) return;
    if (activeLetterId) {
      sceneApiRef.current.openEnvelope(activeLetterId);
    } else {
      sceneApiRef.current.closeActiveEnvelope();
    }
  }, [activeLetterId]);

  // Sync opened visual state
  useEffect(() => {
    sceneApiRef.current?.syncOpenedVisuals();
  }, [openedIds]);

  // Trigger entrance comet replay on demand
  useEffect(() => {
    if (replayKey > 0) {
      sceneApiRef.current?.playEntranceComets();
    }
  }, [replayKey]);

  // Park envelopes behind singularity whenever returning to the Squad Intro
  useEffect(() => {
    if (introHolding) {
      sceneApiRef.current?.parkForIntro();
    }
  }, [introHolding]);

  // Spawn or reset the Giant Squad Finale Envelope when all individual letters are opened!
  useEffect(() => {
    if (finaleUnlocked) {
      sceneApiRef.current?.spawnGrandFinale();
    } else {
      sceneApiRef.current?.resetGrandFinale();
    }
  }, [finaleUnlocked]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-full h-full select-none touch-none"
      aria-label="Universo interativo de cartas 3D"
    />
  );
};
