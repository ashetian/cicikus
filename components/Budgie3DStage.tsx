"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { fetchBudgieModelBuffer } from "@/lib/budgieModelCache";

export type Budgie3DAction =
  | "idle"
  | "dj_headbang"
  | "millet_frenzy"
  | "mirror_kiss"
  | "puff_shock"
  | "backflip";

export type BudgieColorway = "sky" | "lime" | "lutino" | "violet" | "coral";

export type BudgieAccessory = "none" | "sunglasses" | "crown" | "headphones";

export interface BudgieColorOption {
  id: BudgieColorway;
  label: string;
  hex: string;
  rimHex: number;
  targetHue: number;
  satBoost: number;
  lightBoost: number;
}

export interface BudgieAccessoryOption {
  id: BudgieAccessory;
  label: string;
}

export const BUDGIE_ACCESSORIES: BudgieAccessoryOption[] = [
  { id: "none", label: "Yok" },
  { id: "sunglasses", label: "Gözlük" },
  { id: "crown", label: "Taç" },
  { id: "headphones", label: "Kulaklık" },
];

export const BUDGIE_COLORWAYS: BudgieColorOption[] = [
  {
    id: "sky",
    label: "Maviş",
    hex: "#38BDF8",
    rimHex: 0x38bdf8,
    targetHue: 205,
    satBoost: 1.0,
    lightBoost: 1.0,
  },
  {
    id: "lime",
    label: "Fıstık",
    hex: "#A3E635",
    rimHex: 0xa3e635,
    targetHue: 88,
    satBoost: 1.18,
    lightBoost: 1.04,
  },
  {
    id: "lutino",
    label: "Limon",
    hex: "#FACC15",
    rimHex: 0xfacc15,
    targetHue: 48,
    satBoost: 1.25,
    lightBoost: 1.12,
  },
  {
    id: "violet",
    label: "Lila",
    hex: "#A78BFA",
    rimHex: 0xa78bfa,
    targetHue: 264,
    satBoost: 1.12,
    lightBoost: 1.04,
  },
  {
    id: "coral",
    label: "Şeftali",
    hex: "#FB7185",
    rimHex: 0xfb7185,
    targetHue: 348,
    satBoost: 1.18,
    lightBoost: 1.06,
  },
];

const COLORWAY_MAP: Record<BudgieColorway, BudgieColorOption> =
  BUDGIE_COLORWAYS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<BudgieColorway, BudgieColorOption>
  );

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;
  if (h < 60) [r1, g1, b1] = [c, x, 0];
  else if (h < 120) [r1, g1, b1] = [x, c, 0];
  else if (h < 180) [r1, g1, b1] = [0, c, x];
  else if (h < 240) [r1, g1, b1] = [0, x, c];
  else if (h < 300) [r1, g1, b1] = [x, 0, c];
  else [r1, g1, b1] = [c, 0, x];
  return [r1 + m, g1 + m, b1 + m];
}

function buildRecoloredTexture(
  sourceTexture: THREE.Texture,
  colorway: BudgieColorway
): THREE.Texture {
  if (colorway === "sky") return sourceTexture;

  const img = sourceTexture.image as
    | HTMLImageElement
    | HTMLCanvasElement
    | ImageBitmap
    | undefined;
  if (!img || !("width" in img) || !("height" in img)) {
    return sourceTexture;
  }

  const w = Math.min(img.width, 1024);
  const h = Math.min(img.height, 1024);
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return sourceTexture;

  ctx.drawImage(img as CanvasImageSource, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const spec = COLORWAY_MAP[colorway];

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 255;
    const g = data[i + 1] / 255;
    const b = data[i + 2] / 255;

    const [hue, sat, light] = rgbToHsl(r, g, b);

    if (hue >= 165 && hue <= 260 && sat > 0.14 && light > 0.08 && light < 0.92) {
      const edgeFade =
        hue < 185
          ? (hue - 165) / 20
          : hue > 240
            ? (260 - hue) / 20
            : 1;
      const newHue = (spec.targetHue + (hue - 205) * 0.45 + 360) % 360;
      const newSat = Math.min(1, sat * spec.satBoost);
      const newLight = Math.min(0.88, light * spec.lightBoost);
      const [nr, ng, nb] = hslToRgb(newHue, newSat, newLight);

      data[i] = Math.round((r * (1 - edgeFade) + nr * edgeFade) * 255);
      data[i + 1] = Math.round((g * (1 - edgeFade) + ng * edgeFade) * 255);
      data[i + 2] = Math.round((b * (1 - edgeFade) + nb * edgeFade) * 255);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = sourceTexture.flipY;
  tex.wrapS = sourceTexture.wrapS;
  tex.wrapT = sourceTexture.wrapT;
  tex.needsUpdate = true;
  return tex;
}

function build3DAccessories() {
  const anchor = new THREE.Group();
  // Head center sits near y = +0.46 when budgie spans y = -0.72 .. +0.72
  anchor.position.set(0, 0.46, 0.04);

  const blackMat = new THREE.MeshStandardMaterial({
    color: 0x141413,
    roughness: 0.28,
    metalness: 0.12,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.85,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xfacc15,
    emissiveIntensity: 0.16,
    roughness: 0.22,
    metalness: 0.45,
  });
  const limeMat = new THREE.MeshStandardMaterial({
    color: 0xa3e635,
    emissive: 0xa3e635,
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.1,
  });
  const coralMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    roughness: 0.25,
    metalness: 0.15,
  });

  // 1. Brutalist 3D Sunglasses — clearly outside front face (bird front extends to z ≈ +0.55)
  const sunglasses = new THREE.Group();
  sunglasses.position.set(0, 0.02, 0.57);
  const frameGeo = new THREE.BoxGeometry(0.32, 0.17, 0.06);
  const leftFrame = new THREE.Mesh(frameGeo, blackMat);
  leftFrame.position.set(-0.19, 0, 0);
  const rightFrame = new THREE.Mesh(frameGeo, blackMat);
  rightFrame.position.set(0.19, 0, 0);
  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.055, 0.06),
    blackMat
  );
  bridge.position.set(0, 0.02, 0);
  const lensGeo = new THREE.BoxGeometry(0.25, 0.115, 0.075);
  const leftLens = new THREE.Mesh(lensGeo, lensMat);
  leftLens.position.set(-0.19, 0, 0.01);
  const rightLens = new THREE.Mesh(lensGeo, lensMat);
  rightLens.position.set(0.19, 0, 0.01);
  const armGeo = new THREE.BoxGeometry(0.045, 0.045, 0.54);
  const leftArm = new THREE.Mesh(armGeo, blackMat);
  leftArm.position.set(-0.34, 0.02, -0.26);
  const rightArm = new THREE.Mesh(armGeo, blackMat);
  rightArm.position.set(0.34, 0.02, -0.26);
  sunglasses.add(
    leftFrame,
    rightFrame,
    bridge,
    leftLens,
    rightLens,
    leftArm,
    rightArm
  );
  sunglasses.visible = false;
  anchor.add(sunglasses);

  // 2. Royal 3D Gold Crown — perched clearly on top of the head (top of head ≈ y +0.72)
  const crown = new THREE.Group();
  crown.position.set(0, 0.34, 0.04);
  crown.rotation.z = -0.14;
  const crownBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.23, 0.2, 6),
    goldMat
  );
  crownBase.castShadow = true;
  crown.add(crownBase);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.085, 0.22, 4),
      goldMat
    );
    spike.position.set(Math.cos(ang) * 0.22, 0.19, Math.sin(ang) * 0.22);
    spike.castShadow = true;
    crown.add(spike);

    const gem = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 10, 10),
      i % 2 === 0 ? limeMat : coralMat
    );
    gem.position.set(Math.cos(ang) * 0.26, 0.01, Math.sin(ang) * 0.26);
    crown.add(gem);
  }
  crown.visible = false;
  anchor.add(crown);

  // 3. Chunky Lime 3D DJ Headphones — wide arch & earcups clearly outside head width (x ≈ ±0.50)
  const headphones = new THREE.Group();
  headphones.position.set(0, 0.04, 0.04);
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.54, 0.06, 12, 36, Math.PI),
    blackMat
  );
  band.position.y = 0.02;
  headphones.add(band);
  [-1, 1].forEach((side) => {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.13, 20),
      limeMat
    );
    cup.rotation.z = Math.PI / 2;
    cup.position.set(side * 0.56, 0.01, 0.02);
    cup.castShadow = true;
    headphones.add(cup);

    const pad = new THREE.Mesh(
      new THREE.TorusGeometry(0.15, 0.05, 12, 24),
      blackMat
    );
    pad.rotation.y = Math.PI / 2;
    pad.position.set(side * 0.49, 0.01, 0.02);
    headphones.add(pad);
  });
  headphones.visible = false;
  anchor.add(headphones);

  return { anchor, sunglasses, crown, headphones };
}

export interface Budgie3DStageHandle {
  captureSnapshot: (caption: string) => string | null;
  getCanvas: () => HTMLCanvasElement | null;
}

interface Budgie3DStageProps {
  action: Budgie3DAction;
  djActive: boolean;
  colorway?: BudgieColorway;
  accessory?: BudgieAccessory;
  modelUrl?: string;
  background?: string;
  interactive?: boolean;
  yawOffset?: number;
  cameraZ?: number;
  rounded?: boolean;
}

const Budgie3DStage = forwardRef<Budgie3DStageHandle, Budgie3DStageProps>(
  function Budgie3DStage(
    {
      action,
      djActive,
      colorway = "sky",
      accessory = "none",
      modelUrl = "/models/budgie.gltf",
      background = "#F4F1EA",
      interactive = true,
      yawOffset = 0,
      cameraZ = 3.05,
      rounded = false,
    },
    ref
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const actionRef = useRef<Budgie3DAction>(action);
    const djActiveRef = useRef<boolean>(djActive);
    const yawOffsetRef = useRef<number>(yawOffset);
    const colorwayRef = useRef<BudgieColorway>(colorway);
    const accessoryRef = useRef<BudgieAccessory>(accessory);
    const applyColorwayRef = useRef<((cw: BudgieColorway) => void) | null>(null);
    const applyAccessoryRef = useRef<((acc: BudgieAccessory) => void) | null>(null);
    const actionStartRef = useRef<number>(0);
    const [loading, setLoading] = useState<boolean>(true);
    const [loadError, setLoadError] = useState<boolean>(false);

    useEffect(() => {
      actionRef.current = action;
      actionStartRef.current = performance.now() / 1000;
    }, [action]);

    useEffect(() => {
      djActiveRef.current = djActive;
    }, [djActive]);

    useEffect(() => {
      yawOffsetRef.current = yawOffset;
    }, [yawOffset]);

    useEffect(() => {
      colorwayRef.current = colorway;
      applyColorwayRef.current?.(colorway);
    }, [colorway]);

    useEffect(() => {
      accessoryRef.current = accessory;
      applyAccessoryRef.current?.(accessory);
    }, [accessory]);

    useImperativeHandle(ref, () => ({
      getCanvas: () => canvasRef.current,
      captureSnapshot: (caption: string) => {
        const glCanvas = canvasRef.current;
        if (!glCanvas) return null;

        const out = document.createElement("canvas");
        out.width = 960;
        out.height = 960;
        const ctx = out.getContext("2d");
        if (!ctx) return null;

        ctx.fillStyle = background === "transparent" ? "#F4F1EA" : background;
        ctx.fillRect(0, 0, out.width, out.height);

        const aspect = glCanvas.width / (glCanvas.height || 1);
        let drawW = out.width;
        let drawH = out.height;
        let dx = 0;
        let dy = 0;
        if (aspect > 1) {
          drawH = out.width / aspect;
          dy = (out.height - drawH) / 2;
        } else {
          drawW = out.height * aspect;
          dx = (out.width - drawW) / 2;
        }
        ctx.drawImage(glCanvas, dx, dy, drawW, drawH);

        ctx.fillStyle = "#141413";
        ctx.fillRect(28, 888, 904, 48);
        ctx.fillStyle = "#A3E635";
        ctx.font = "700 20px monospace";
        const colorName = COLORWAY_MAP[colorwayRef.current].label.toUpperCase();
        ctx.fillText(
          `CİCİ KUŞ 3D • ${colorName} • ${caption.toUpperCase()}`,
          48,
          919
        );

        return out.toDataURL("image/png");
      },
    }));

    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      const width = container.clientWidth || 360;
      const height = container.clientHeight || 360;

      const isTransparent = background === "transparent";
      const scene = new THREE.Scene();
      scene.background = isTransparent ? null : new THREE.Color(background);

      const initialAspect = width / (height || 1);
      const getEffectiveZ = (asp: number) =>
        asp < 1 ? cameraZ / Math.max(asp, 0.52) : cameraZ;

      const camera = new THREE.PerspectiveCamera(36, initialAspect, 0.1, 100);
      camera.position.set(0, 0.22, getEffectiveZ(initialAspect));

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: isTransparent,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
      if (isTransparent) {
        renderer.setClearColor(0x000000, 0);
      }
      const maxDpr = window.innerWidth < 768 ? 1.5 : 2;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, maxDpr));
      renderer.setSize(width, height);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.12;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;

      canvasRef.current = renderer.domElement;
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";
      renderer.domElement.style.touchAction = "pan-y";
      container.innerHTML = "";
      container.appendChild(renderer.domElement);

      // Studio 3-point lighting
      const hemi = new THREE.HemisphereLight(0xfffdf8, 0xd8d1c2, 1.48);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff8ea, 2.05);
      keyLight.position.set(2.8, 4.4, 3.6);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.78);
      fillLight.position.set(-3.0, 2.0, 2.2);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(
        COLORWAY_MAP[colorwayRef.current].rimHex,
        0.75
      );
      rimLight.position.set(-2.5, 2.2, -3.0);
      scene.add(rimLight);

      const discoLightA = new THREE.PointLight(0xa3e635, 0, 8);
      discoLightA.position.set(2.2, 1.8, 1.8);
      scene.add(discoLightA);

      const discoLightB = new THREE.PointLight(0xfacc15, 0, 8);
      discoLightB.position.set(-2.2, 1.5, 1.8);
      scene.add(discoLightB);

      const shadowGeo = new THREE.PlaneGeometry(6, 6);
      const shadowMat = new THREE.ShadowMaterial({ opacity: 0.16 });
      const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
      shadowPlane.rotation.x = -Math.PI / 2;
      shadowPlane.position.y = -0.74;
      shadowPlane.receiveShadow = true;
      scene.add(shadowPlane);

      // 3D golden millet spheres
      const milletGroup = new THREE.Group();
      const seedGeo = new THREE.SphereGeometry(0.068, 14, 14);
      const seedMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        roughness: 0.35,
        metalness: 0.05,
      });
      const seeds: { mesh: THREE.Mesh; phase: number }[] = [];
      for (let i = 0; i < 8; i++) {
        const mesh = new THREE.Mesh(seedGeo, seedMat);
        mesh.castShadow = true;
        const angle = (i / 8) * Math.PI * 2;
        const radius = 0.56 + (i % 3) * 0.18;
        mesh.position.set(
          Math.cos(angle) * radius,
          -0.9,
          Math.sin(angle) * radius * 0.6 + 0.3
        );
        milletGroup.add(mesh);
        seeds.push({ mesh, phase: i * 0.72 });
      }
      milletGroup.visible = false;
      scene.add(milletGroup);

      // 3D Lime Rhythm Ring
      const djRingGeo = new THREE.TorusGeometry(1.24, 0.05, 14, 56);
      const djRingMat = new THREE.MeshStandardMaterial({
        color: 0xa3e635,
        emissive: 0xa3e635,
        emissiveIntensity: 0.42,
        roughness: 0.25,
      });
      const djRing = new THREE.Mesh(djRingGeo, djRingMat);
      djRing.rotation.x = Math.PI / 2.15;
      djRing.position.y = -0.8;
      djRing.visible = false;
      scene.add(djRing);

      const controls = interactive
        ? new OrbitControls(camera, renderer.domElement)
        : null;
      if (controls) {
        controls.enableDamping = true;
        controls.dampingFactor = 0.07;
        controls.enableZoom = false;
        controls.enablePan = false;
        controls.minPolarAngle = Math.PI * 0.24;
        controls.maxPolarAngle = Math.PI * 0.66;
      }

      const birdPivot = new THREE.Group();
      scene.add(birdPivot);

      // Attach 3D accessories directly to birdPivot synced with head motion
      const accessories = build3DAccessories();
      birdPivot.add(accessories.anchor);

      const syncAccessories = (acc: BudgieAccessory) => {
        const isDj =
          djActiveRef.current || actionRef.current === "dj_headbang";
        const effective: BudgieAccessory =
          isDj && acc === "none" ? "headphones" : acc;
        accessories.sunglasses.visible = effective === "sunglasses";
        accessories.crown.visible = effective === "crown";
        accessories.headphones.visible = effective === "headphones";
        renderer.render(scene, camera);
      };
      applyAccessoryRef.current = syncAccessories;
      syncAccessories(accessoryRef.current);

      let headBone: THREE.Object3D | null = null;
      let spineBone: THREE.Object3D | null = null;
      const headBaseRot = new THREE.Euler();
      const spineBaseRot = new THREE.Euler();

      const trackedMaterials: {
        mat: THREE.MeshStandardMaterial;
        baseMap: THREE.Texture;
      }[] = [];
      const texCache = new Map<string, THREE.Texture>();

      const applyColorway = (cw: BudgieColorway) => {
        rimLight.color.setHex(COLORWAY_MAP[cw].rimHex);
        trackedMaterials.forEach(({ mat, baseMap }, idx) => {
          const cacheKey = `${idx}:${cw}`;
          let nextTex = texCache.get(cacheKey);
          if (!nextTex) {
            nextTex = buildRecoloredTexture(baseMap, cw);
            texCache.set(cacheKey, nextTex);
          }
          mat.map = nextTex;
          mat.needsUpdate = true;
        });
      };
      applyColorwayRef.current = applyColorway;

      let isMounted = true;
      const loader = new GLTFLoader();

      fetchBudgieModelBuffer(modelUrl)
        .then((buffer) => {
          if (!isMounted) return;
          loader.parse(
            buffer,
            "",
            (gltf) => {
              if (!isMounted) return;
              const model = gltf.scene;

              model.rotation.y = -Math.PI / 2;
              model.updateMatrixWorld(true);

              const box = new THREE.Box3().setFromObject(model);
              const size = new THREE.Vector3();
              const center = new THREE.Vector3();
              box.getSize(size);
              box.getCenter(center);

              const maxDim = Math.max(size.x, size.y, size.z) || 1;
              const scale = 1.44 / maxDim;
              model.scale.setScalar(scale);

              model.position.set(
                -center.x * scale,
                -box.min.y * scale - 0.72,
                -center.z * scale
              );

              model.traverse((child) => {
                if ((child as THREE.Mesh).isMesh) {
                  const mesh = child as THREE.Mesh;
                  mesh.castShadow = true;
                  mesh.receiveShadow = true;
                  const mats = Array.isArray(mesh.material)
                    ? mesh.material
                    : [mesh.material];
                  mats.forEach((m) => {
                    const std = m as THREE.MeshStandardMaterial;
                    if (std && std.map) {
                      trackedMaterials.push({ mat: std, baseMap: std.map });
                    }
                  });
                }
                if (child.name === "tripoHead_0") {
                  headBone = child;
                  headBaseRot.copy(child.rotation);
                } else if (child.name === "tripoSpine_0") {
                  spineBone = child;
                  spineBaseRot.copy(child.rotation);
                }
              });

              applyColorway(colorwayRef.current);
              birdPivot.add(model);
              birdPivot.rotation.y = yawOffsetRef.current;
              renderer.render(scene, camera);
              setLoading(false);
              setLoadError(false);
            },
            () => {
              if (!isMounted) return;
              setLoading(false);
              setLoadError(true);
            }
          );
        })
        .catch(() => {
          if (!isMounted) return;
          setLoading(false);
          setLoadError(true);
        });

      const pointer = { x: 0, y: 0 };
      const handlePointerMove = (e: PointerEvent) => {
        const rect = container.getBoundingClientRect();
        pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      };
      container.addEventListener("pointermove", handlePointerMove);

      const resizeObserver = new ResizeObserver(() => {
        if (!container) return;
        const w = container.clientWidth || 360;
        const h = container.clientHeight || 360;
        const asp = w / (h || 1);
        camera.aspect = asp;
        camera.position.z = getEffectiveZ(asp);
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        renderer.render(scene, camera);
      });
      resizeObserver.observe(container);

      let rafId = 0;
      let isVisible = true;
      const clock = new THREE.Clock();

      const visibilityObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isVisible = entry ? entry.isIntersecting : true;
          if (isVisible) {
            renderer.render(scene, camera);
          }
        },
        { rootMargin: "450px" }
      );
      visibilityObserver.observe(container);

      const animate = () => {
        rafId = window.requestAnimationFrame(animate);
        if (!isVisible) return;

        const t = clock.getElapsedTime();
        const act = actionRef.current;
        const isDj = djActiveRef.current || act === "dj_headbang";
        const activeAcc: BudgieAccessory =
          isDj && accessoryRef.current === "none"
            ? "headphones"
            : accessoryRef.current;

        accessories.sunglasses.visible = activeAcc === "sunglasses";
        accessories.crown.visible = activeAcc === "crown";
        accessories.headphones.visible = activeAcc === "headphones";

        let targetPosY = 0;
        let targetPosZ = 0;
        let targetRotX = 0;
        let targetRotY =
          yawOffsetRef.current + (interactive ? pointer.x * 0.22 : 0);
        let targetRotZ = 0;
        let targetScaleX = 1;
        let targetScaleY = 1;
        let targetScaleZ = 1;

        let headDeltaX = -pointer.y * 0.16;
        let headDeltaY = pointer.x * 0.28;
        let headDeltaZ = 0;
        let spineDeltaX = 0;

        if (act === "idle") {
          targetPosY = Math.sin(t * 2.2) * 0.03;
          targetScaleX = 1 + Math.sin(t * 2.2) * 0.018;
          targetScaleY = 1 + Math.cos(t * 2.2) * 0.02;
          targetScaleZ = 1 + Math.sin(t * 2.2) * 0.018;
          headDeltaZ = Math.sin(t * 1.4) * 0.18;
          headDeltaY += Math.sin(t * 0.9) * 0.14;
        } else if (act === "dj_headbang") {
          const beat = Math.sin(t * 13.2);
          const pulse = Math.abs(beat);
          targetPosY = (1 - pulse) * 0.16 - 0.04;
          targetRotY += Math.sin(t * 3.3) * 0.32;
          targetRotZ = Math.sin(t * 6.6) * 0.12;
          targetScaleX = 1 + (1 - pulse) * 0.09;
          targetScaleY = 1 - (1 - pulse) * 0.1 + pulse * 0.05;
          targetScaleZ = 1 + (1 - pulse) * 0.09;
          headDeltaX = beat * 0.35;
          headDeltaZ = Math.sin(t * 6.6) * 0.22;
          spineDeltaX = beat * 0.18;
        } else if (act === "millet_frenzy") {
          const peck = Math.max(0, Math.sin(t * 19.0));
          targetPosY = -peck * 0.16;
          targetRotX = 0.22 + peck * 0.28;
          targetRotY = Math.sin(t * 7.5) * 0.36;
          targetScaleX = 1 + peck * 0.06;
          targetScaleY = 1 - peck * 0.07;
          targetScaleZ = 1 + peck * 0.06;
          headDeltaX = 0.22 + peck * 0.36;
          spineDeltaX = peck * 0.22;
        } else if (act === "mirror_kiss") {
          const lean = 0.5 + 0.5 * Math.sin(t * 3.6);
          const tap = Math.max(0, Math.sin(t * 10.8)) * lean;
          targetPosZ = 0.62 * lean + 0.18 * tap;
          targetPosY = 0.06 * lean;
          targetRotX = 0.14 * lean + 0.12 * tap;
          targetScaleX = 1 + 0.07 * lean;
          targetScaleY = 1 + 0.07 * lean - 0.03 * tap;
          targetScaleZ = 1 + 0.07 * lean;
          headDeltaZ = Math.sin(t * 2.4) * 0.24;
          headDeltaX = 0.14 * tap;
        } else if (act === "puff_shock") {
          const elapsed = performance.now() / 1000 - actionStartRef.current;
          const env = Math.sin(Math.min(1, elapsed / 2.8) * Math.PI);
          const puff = Math.pow(Math.max(0, env), 0.55);
          const jitter = Math.sin(t * 46) * 0.06 * puff;
          targetPosY = 0.18 * puff;
          targetRotZ = jitter;
          targetScaleX = 1 + 0.36 * puff;
          targetScaleY = 1 + 0.28 * puff;
          targetScaleZ = 1 + 0.36 * puff;
          headDeltaX = -0.18 * puff;
        } else if (act === "backflip") {
          const elapsed = performance.now() / 1000 - actionStartRef.current;
          const cycle = (elapsed % 1.35) / 1.35;
          if (cycle < 0.14) {
            // Anticipation crouch before takeoff
            const crouch = Math.sin((cycle / 0.14) * Math.PI);
            targetPosY = -0.12 * crouch;
            targetScaleX = 1 + 0.14 * crouch;
            targetScaleY = 1 - 0.18 * crouch;
            targetScaleZ = 1 + 0.14 * crouch;
            targetRotX = 0.22 * crouch;
          } else if (cycle < 0.84) {
            // Full 360-degree airborne backflip
            const air = (cycle - 0.14) / 0.7;
            const easeAir =
              air < 0.5
                ? 2 * air * air
                : 1 - Math.pow(-2 * air + 2, 2) / 2;
            targetPosY = Math.sin(air * Math.PI) * 0.78;
            targetRotX = -easeAir * Math.PI * 2;
            targetScaleX = 0.94;
            targetScaleY = 1.08;
            targetScaleZ = 0.94;
          } else {
            // Bouncy landing squash
            const land = (cycle - 0.84) / 0.16;
            const bounce = Math.sin(land * Math.PI);
            targetPosY = -0.09 * bounce;
            targetScaleX = 1 + 0.16 * bounce;
            targetScaleY = 1 - 0.16 * bounce;
            targetScaleZ = 1 + 0.16 * bounce;
            targetRotX = 0;
          }
        }

        const lerp = 0.16;
        birdPivot.position.y += (targetPosY - birdPivot.position.y) * lerp;
        birdPivot.position.z += (targetPosZ - birdPivot.position.z) * lerp;
        if (act === "backflip") {
          birdPivot.rotation.x = targetRotX;
        } else {
          birdPivot.rotation.x += (targetRotX - birdPivot.rotation.x) * lerp;
        }
        birdPivot.rotation.y += (targetRotY - birdPivot.rotation.y) * lerp;
        birdPivot.rotation.z += (targetRotZ - birdPivot.rotation.z) * lerp;
        birdPivot.scale.x += (targetScaleX - birdPivot.scale.x) * lerp;
        birdPivot.scale.y += (targetScaleY - birdPivot.scale.y) * lerp;
        birdPivot.scale.z += (targetScaleZ - birdPivot.scale.z) * lerp;

        if (headBone) {
          headBone.rotation.x +=
            (headBaseRot.x + headDeltaX - headBone.rotation.x) * lerp;
          headBone.rotation.y +=
            (headBaseRot.y + headDeltaY - headBone.rotation.y) * lerp;
          headBone.rotation.z +=
            (headBaseRot.z + headDeltaZ - headBone.rotation.z) * lerp;
        }
        if (spineBone) {
          spineBone.rotation.x +=
            (spineBaseRot.x + spineDeltaX - spineBone.rotation.x) * lerp;
        }

        // Keep 3D accessories subtly locked with head movement
        accessories.anchor.rotation.x +=
          (headDeltaX * 0.55 - accessories.anchor.rotation.x) * lerp;
        accessories.anchor.rotation.y +=
          (headDeltaY * 0.45 - accessories.anchor.rotation.y) * lerp;
        accessories.anchor.rotation.z +=
          (headDeltaZ * 0.45 - accessories.anchor.rotation.z) * lerp;

        djRing.visible = isDj;
        if (isDj) {
          djRing.rotation.z = t * 2.5;
          const rs = 1 + Math.abs(Math.sin(t * 13.2)) * 0.12;
          djRing.scale.set(rs, rs, 1);
          discoLightA.intensity = 4.2;
          discoLightB.intensity = 4.2;
          discoLightA.position.x = Math.cos(t * 4) * 2.4;
          discoLightB.position.x = Math.sin(t * 4) * -2.4;
        } else {
          discoLightA.intensity += (0 - discoLightA.intensity) * 0.14;
          discoLightB.intensity += (0 - discoLightB.intensity) * 0.14;
        }

        milletGroup.visible = act === "millet_frenzy";
        if (milletGroup.visible) {
          seeds.forEach((s) => {
            const hop = Math.abs(Math.sin(t * 8.0 + s.phase));
            s.mesh.position.y = -0.9 + hop * 0.36;
          });
        }

        controls?.update();
        renderer.render(scene, camera);
      };

      animate();

      return () => {
        isMounted = false;
        applyColorwayRef.current = null;
        applyAccessoryRef.current = null;
        window.cancelAnimationFrame(rafId);
        visibilityObserver.disconnect();
        resizeObserver.disconnect();
        container.removeEventListener("pointermove", handlePointerMove);
        controls?.dispose();
        texCache.forEach((tex) => {
          if (!trackedMaterials.some((tm) => tm.baseMap === tex)) {
            tex.dispose();
          }
        });
        seedGeo.dispose();
        seedMat.dispose();
        djRingGeo.dispose();
        djRingMat.dispose();
        shadowGeo.dispose();
        shadowMat.dispose();
        renderer.dispose();
      };
    }, [modelUrl, background, interactive, cameraZ]);

    return (
      <div
        className={`relative w-full h-full overflow-hidden ${
          rounded ? "rounded-full" : ""
        }`}
        style={{
          backgroundColor:
            background === "transparent" ? "transparent" : background,
        }}
      >
        <div
          ref={containerRef}
          className={`w-full h-full ${
            interactive
              ? "cursor-grab active:cursor-grabbing"
              : "pointer-events-none"
          }`}
          aria-label="3D interaktif muhabbet kuşu modeli"
        />

        {loading && background !== "transparent" && (
          <div
            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"
            style={{ backgroundColor: background }}
          >
            <div className="w-12 h-12 border-4 border-[#141413]/20 border-t-[#141413] animate-spin" />
            <span className="mt-3 font-mono text-xs font-bold uppercase tracking-wider text-[#141413]">
              3D KUŞ YÜKLENİYOR
            </span>
          </div>
        )}

        {loadError && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#F4F1EA]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/ref_budgie.png"
              alt="Muhabbet kuşu"
              className="w-4/5 h-4/5 object-contain"
            />
          </div>
        )}
      </div>
    );
  }
);

export default Budgie3DStage;
