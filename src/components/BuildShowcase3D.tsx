import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Building2, Home, X } from 'lucide-react';
import { BOARD_TILES, COLOR_GROUP_META } from '../shared/boardData.ts';

export interface BuildAnimationEvent {
  id: string;
  tileId: number;
  newLevel: number; // 1..4 = house, 5 = hotel
  ownerName: string;
  ownerColor: string;
}

interface BuildShowcase3DProps {
  event: BuildAnimationEvent | null;
  onComplete: () => void;
}

// Module-scope reusable math helpers (zero GC inside animation loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeOutCubic(t: number): number {
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3);
}

function createDeedCanvasTexture(
  streetName: string,
  colorHex: string,
  priceText: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Warm parchment tile surface
  ctx.fillStyle = '#F6F0E1';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle linen border
  ctx.strokeStyle = '#C5B48D';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 488, 488);

  // Inner brass hairline
  ctx.strokeStyle = '#D4AF37';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, 464, 464);

  // Iconic Monopoly Color Band on top edge of tile
  ctx.fillStyle = colorHex;
  ctx.fillRect(24, 24, 464, 130);

  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  ctx.fillRect(24, 146, 464, 8);

  // Street title on parchment below color band
  ctx.fillStyle = '#12261E';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(streetName.toUpperCase(), 256, 360, 420);

  ctx.fillStyle = '#53645B';
  ctx.font = '600 26px monospace';
  ctx.fillText(priceText, 256, 420);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

interface HouseParts {
  root: THREE.Group;
  foundation: THREE.Group;
  walls: THREE.Group;
  roof: THREE.Group;
}

function createHouseModel(castShadow: boolean): HouseParts {
  const root = new THREE.Group();
  const foundation = new THREE.Group();
  const walls = new THREE.Group();
  const roof = new THREE.Group();
  root.add(foundation, walls, roof);

  const matStone = new THREE.MeshStandardMaterial({
    color: 0xd8d0be,
    roughness: 0.88,
    metalness: 0.05,
  });
  const matWall = new THREE.MeshStandardMaterial({
    color: 0x1c7c4e,
    roughness: 0.52,
    metalness: 0.08,
  });
  const matTrim = new THREE.MeshStandardMaterial({
    color: 0xf4ecd8,
    roughness: 0.45,
    metalness: 0.1,
  });
  const matRoof = new THREE.MeshStandardMaterial({
    color: 0x134e32,
    roughness: 0.35,
    metalness: 0.18,
  });
  const matBrass = new THREE.MeshStandardMaterial({
    color: 0xd9b44a,
    roughness: 0.22,
    metalness: 0.88,
  });
  const matWindow = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.65,
    roughness: 0.18,
    metalness: 0.1,
  });
  const matDoor = new THREE.MeshStandardMaterial({
    color: 0x5c3620,
    roughness: 0.68,
    metalness: 0.05,
  });

  // 1. Stone foundation + entry step (bottom-center pivoted at y=0)
  const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.82), matStone);
  basePlinth.position.y = 0.07;
  basePlinth.castShadow = castShadow;
  basePlinth.receiveShadow = true;
  foundation.add(basePlinth);

  const step = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.16), matStone);
  step.position.set(0, 0.03, 0.46);
  step.castShadow = castShadow;
  foundation.add(step);

  // 2. Main house body + corner trim + windows + door
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 0.72), matWall);
  body.position.y = 0.14 + 0.28;
  body.castShadow = castShadow;
  body.receiveShadow = true;
  walls.add(body);

  const cornice = new THREE.Mesh(new THREE.BoxGeometry(0.89, 0.05, 0.77), matTrim);
  cornice.position.y = 0.71;
  cornice.castShadow = castShadow;
  walls.add(cornice);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.3, 0.04), matDoor);
  door.position.set(0, 0.29, 0.365);
  walls.add(door);

  const doorTrim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.06), matBrass);
  doorTrim.position.set(0, 0.45, 0.37);
  walls.add(doorTrim);

  // Front & side illuminated windows
  const winGeo = new THREE.BoxGeometry(0.16, 0.16, 0.04);
  const frameGeo = new THREE.BoxGeometry(0.2, 0.2, 0.025);
  for (const xOff of [-0.25, 0.25]) {
    const fFrame = new THREE.Mesh(frameGeo, matTrim);
    fFrame.position.set(xOff, 0.45, 0.36);
    const fWin = new THREE.Mesh(winGeo, matWindow);
    fWin.position.set(xOff, 0.45, 0.368);
    walls.add(fFrame, fWin);
  }
  for (const side of [-1, 1]) {
    const sWin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.18), matWindow);
    sWin.position.set(side * 0.425, 0.45, 0);
    walls.add(sWin);
  }

  // 3. Pitched Extruded Roof + Chimney + Brass Ridge Finial
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-0.5, 0);
  roofShape.lineTo(0, 0.4);
  roofShape.lineTo(0.5, 0);
  roofShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 0.82,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  roofGeo.translate(0, 0, -0.41);
  const roofMesh = new THREE.Mesh(roofGeo, matRoof);
  roofMesh.position.y = 0.72;
  roofMesh.castShadow = castShadow;
  roofMesh.receiveShadow = true;
  roof.add(roofMesh);

  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.88, 12), matBrass);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.y = 1.13;
  roof.add(ridge);

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.34, 0.14), matStone);
  chimney.position.set(0.24, 0.98, -0.15);
  chimney.castShadow = castShadow;
  roof.add(chimney);

  const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.18), matBrass);
  chimneyCap.position.set(0.24, 1.16, -0.15);
  roof.add(chimneyCap);

  return { root, foundation, walls, roof };
}

interface HotelParts {
  root: THREE.Group;
  podium: THREE.Group;
  tower: THREE.Group;
  crown: THREE.Group;
}

function createHotelModel(castShadow: boolean): HotelParts {
  const root = new THREE.Group();
  const podium = new THREE.Group();
  const tower = new THREE.Group();
  const crown = new THREE.Group();
  root.add(podium, tower, crown);

  const matMarble = new THREE.MeshStandardMaterial({
    color: 0xeee6d3,
    roughness: 0.42,
    metalness: 0.06,
  });
  const matCrimson = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    roughness: 0.46,
    metalness: 0.14,
  });
  const matCrimsonDark = new THREE.MeshStandardMaterial({
    color: 0x6f1111,
    roughness: 0.38,
    metalness: 0.2,
  });
  const matGold = new THREE.MeshStandardMaterial({
    color: 0xd9b344,
    roughness: 0.2,
    metalness: 0.92,
  });
  const matWindow = new THREE.MeshStandardMaterial({
    color: 0xfffaeb,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.8,
    roughness: 0.15,
    metalness: 0.1,
  });

  // 1. Grand Marble Podium + Art Deco Entrance Canopy
  const baseStep = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 1.35), matMarble);
  baseStep.position.y = 0.08;
  baseStep.castShadow = castShadow;
  baseStep.receiveShadow = true;
  podium.add(baseStep);

  const lobby = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.48, 1.1), matCrimsonDark);
  lobby.position.y = 0.4;
  lobby.castShadow = castShadow;
  lobby.receiveShadow = true;
  podium.add(lobby);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.34), matGold);
  canopy.position.set(0, 0.48, 0.65);
  canopy.castShadow = castShadow;
  podium.add(canopy);

  const lobbyGlow = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.3, 0.04), matWindow);
  lobbyGlow.position.set(0, 0.31, 0.56);
  podium.add(lobbyGlow);

  // 2. Stepped Art Deco Tower Body + Side Wings + Pilasters + Illuminated Windows
  const mainTower = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.38, 0.94), matCrimson);
  mainTower.position.y = 0.64 + 0.69;
  mainTower.castShadow = castShadow;
  mainTower.receiveShadow = true;
  tower.add(mainTower);

  for (const side of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.92, 0.82), matCrimson);
    wing.position.set(side * 0.78, 0.64 + 0.46, 0);
    wing.castShadow = castShadow;
    tower.add(wing);

    const wingCap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.86), matGold);
    wingCap.position.set(side * 0.78, 1.58, 0);
    tower.add(wingCap);
  }

  // Brushed gold vertical Art Deco ribs
  for (const xRib of [-0.52, -0.18, 0.18, 0.52]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.4, 0.98), matGold);
    rib.position.set(xRib, 1.33, 0);
    tower.add(rib);
  }

  // Window rows (front and back)
  const wGeo = new THREE.BoxGeometry(0.14, 0.16, 0.04);
  for (let row = 0; row < 4; row++) {
    const y = 0.84 + row * 0.28;
    for (const x of [-0.35, 0, 0.35]) {
      const wf = new THREE.Mesh(wGeo, matWindow);
      wf.position.set(x, y, 0.475);
      const wb = new THREE.Mesh(wGeo, matWindow);
      wb.position.set(x, y, -0.475);
      tower.add(wf, wb);
    }
  }

  // 3. Crown Penthouse + Art Deco Spire
  const corniceBand = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.02), matGold);
  corniceBand.position.y = 2.04;
  crown.add(corniceBand);

  const penthouse = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.68), matCrimsonDark);
  penthouse.position.y = 2.28;
  penthouse.castShadow = castShadow;
  crown.add(penthouse);

  const crownRim = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.07, 0.74), matGold);
  crownRim.position.y = 2.51;
  crown.add(crownRim);

  const spireBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.28, 0.24, 8), matGold);
  spireBase.position.y = 2.66;
  crown.add(spireBase);

  const spireNeedle = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.52, 8), matGold);
  spireNeedle.position.y = 3.02;
  crown.add(spireNeedle);

  const spireOrb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), matGold);
  spireOrb.position.y = 3.28;
  crown.add(spireOrb);

  return { root, podium, tower, crown };
}

export function BuildShowcase3D({ event, onComplete }: BuildShowcase3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    if (!event || !containerRef.current) return;

    const mount = containerRef.current;
    const tile = BOARD_TILES[event.tileId];
    const colorHex = tile?.colorGroup ? COLOR_GROUP_META[tile.colorGroup].hex : '#1F7A4D';
    const isHotel = event.newLevel === 5;
    const isSoftwareGl = detectSoftwareGl();

    const width = mount.clientWidth || 720;
    const height = mount.clientHeight || 480;

    // Scene & Atmosphere
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0B1D17');
    scene.fog = new THREE.FogExp2('#0B1D17', 0.048);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 60);
    // Start high overhead matching board view, then swoop dynamically into 3D hero closeup
    camera.position.set(0.2, 8.8, 2.2);
    camera.lookAt(0, 0.4, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    mount.appendChild(renderer.domElement);

    // Mandatory studio environment map for PBR brass & specular highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmremGenerator.dispose();

    // Balanced 3-point warm/cool studio lighting
    const hemi = new THREE.HemisphereLight(0xd9efff, 0x162b22, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.1);
    keyLight.position.set(5.5, 9.5, 6.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x8fd6ff, 0.75);
    rimLight.position.set(-6, 4.5, -5);
    scene.add(rimLight);

    // Tabletop Ground Extension (no floating box in void)
    const tablePlane = new THREE.Mesh(
      new THREE.CircleGeometry(24, 48),
      new THREE.MeshStandardMaterial({
        color: 0x0e2920,
        roughness: 0.92,
        metalness: 0.04,
      })
    );
    tablePlane.rotation.x = -Math.PI / 2;
    tablePlane.position.y = -0.26;
    tablePlane.receiveShadow = true;
    scene.add(tablePlane);

    // Walnut tabletop rim ring
    const brassRing = new THREE.Mesh(
      new THREE.RingGeometry(3.6, 3.72, 64),
      new THREE.MeshStandardMaterial({
        color: 0xd4af37,
        roughness: 0.28,
        metalness: 0.85,
      })
    );
    brassRing.rotation.x = -Math.PI / 2;
    brassRing.position.y = -0.24;
    scene.add(brassRing);

    // 3D Property Parcel Tile Plinth with Procedural Deed Texture
    const deedTex = createDeedCanvasTexture(
      tile?.shortName || 'Propiedad',
      colorHex,
      tile?.price ? `$${tile.price}` : '',
      renderer.capabilities.getMaxAnisotropy()
    );
    const tileSideMat = new THREE.MeshStandardMaterial({
      color: 0x2c1e15,
      roughness: 0.55,
      metalness: 0.15,
    });
    const tileTopMat = new THREE.MeshStandardMaterial({
      map: deedTex,
      roughness: 0.62,
      metalness: 0.04,
    });
    const plotMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.26, 4.4),
      [tileSideMat, tileSideMat, tileTopMat, tileSideMat, tileSideMat, tileSideMat]
    );
    plotMesh.position.y = -0.13;
    plotMesh.receiveShadow = true;
    plotMesh.castShadow = !isSoftwareGl;
    scene.add(plotMesh);

    // Soft contact shadow plane on top of tile
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(1.9, 32),
      new THREE.MeshBasicMaterial({
        color: 0x000000,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.set(0, 0.015, -0.45);
    scene.add(shadowDisc);

    // House slot positions neatly aligned along the property's color band
    const houseSlotsX = [-1.42, -0.47, 0.47, 1.42];
    const houseSlotZ = -0.82;

    const existingHouses: HouseParts[] = [];
    let newHouse: HouseParts | null = null;
    let newHotel: HotelParts | null = null;

    if (!isHotel) {
      // Render previously built houses (already seated)
      for (let i = 0; i < event.newLevel - 1; i++) {
        const h = createHouseModel(!isSoftwareGl);
        h.root.position.set(houseSlotsX[i], 0, houseSlotZ);
        scene.add(h.root);
        existingHouses.push(h);
      }
      // Create the newly constructing house
      const targetIdx = Math.max(0, Math.min(3, event.newLevel - 1));
      newHouse = createHouseModel(!isSoftwareGl);
      newHouse.root.position.set(houseSlotsX[targetIdx], 0, houseSlotZ);
      newHouse.foundation.scale.set(0.01, 0.01, 0.01);
      newHouse.walls.scale.set(1, 0.001, 1);
      newHouse.roof.position.y = 2.6;
      newHouse.roof.scale.set(0.01, 0.01, 0.01);
      scene.add(newHouse.root);
    } else {
      // Hotel upgrade: show the 4 houses retracting as the Grand Hotel rises!
      for (let i = 0; i < 4; i++) {
        const h = createHouseModel(!isSoftwareGl);
        h.root.position.set(houseSlotsX[i], 0, houseSlotZ);
        scene.add(h.root);
        existingHouses.push(h);
      }
      newHotel = createHotelModel(!isSoftwareGl);
      newHotel.root.position.set(0, 0, -0.58);
      newHotel.podium.scale.set(0.01, 0.01, 0.01);
      newHotel.tower.scale.set(1, 0.001, 1);
      newHotel.crown.position.y = 3.0;
      newHotel.crown.scale.set(0.01, 0.01, 0.01);
      scene.add(newHotel.root);
    }

    // Golden architectural construction sparkles via InstancedMesh
    const sparkCount = 44;
    const sparkGeo = new THREE.OctahedronGeometry(0.065, 0);
    const sparkMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xd4af37,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.8,
    });
    const sparks = new THREE.InstancedMesh(sparkGeo, sparkMat, sparkCount);
    sparks.frustumCulled = false;
    scene.add(sparks);

    const sparkSeeds = Array.from({ length: sparkCount }, (_, i) => ({
      angle: (i / sparkCount) * Math.PI * 2 + Math.random() * 0.4,
      radius: 0.45 + Math.random() * 1.45,
      speed: 0.8 + Math.random() * 1.1,
      phase: Math.random(),
      baseX: !isHotel ? houseSlotsX[Math.min(3, event.newLevel - 1)] : 0,
      baseZ: !isHotel ? houseSlotZ : -0.58,
    }));

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const TOTAL_DURATION = isHotel ? 4.4 : 3.7;
    let startTime = performance.now();
    let lastTime = startTime;
    let frameId = 0;
    let disposed = false;

    const focusX = !isHotel ? houseSlotsX[Math.min(3, event.newLevel - 1)] * 0.5 : 0;
    const focusY = isHotel ? 1.35 : 0.6;
    const focusZ = !isHotel ? houseSlotZ * 0.5 : -0.45;
    const lookTarget = new THREE.Vector3(0, 0.3, 0);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const elapsed = (now - startTime) / 1000;
      const delta = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      // 1. Dynamic Camera Swoop: overhead -> dramatic low-angle architectural orbit -> gentle pullback
      const orbitAngle = -0.35 + elapsed * 0.42;
      const orbitDist = isHotel ? 5.6 : 4.55;
      const targetCamHeight = elapsed < 0.35 ? 6.4 : elapsed > TOTAL_DURATION - 0.65 ? 6.2 : isHotel ? 2.65 : 2.1;

      _vec3A.set(
        focusX + Math.sin(orbitAngle) * orbitDist,
        targetCamHeight,
        focusZ + Math.cos(orbitAngle) * orbitDist
      );
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _vec3A.x, 3.8, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _vec3A.y, 3.6, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _vec3A.z, 3.8, delta);

      _vec3B.set(focusX, focusY, focusZ);
      lookTarget.x = THREE.MathUtils.damp(lookTarget.x, _vec3B.x, 4.5, delta);
      lookTarget.y = THREE.MathUtils.damp(lookTarget.y, _vec3B.y, 4.5, delta);
      lookTarget.z = THREE.MathUtils.damp(lookTarget.z, _vec3B.z, 4.5, delta);
      camera.lookAt(lookTarget);

      // 2. Staged 3D Construction Animation
      if (!isHotel && newHouse) {
        const fT = easeOutBack((elapsed - 0.15) / 0.42);
        newHouse.foundation.scale.set(
          Math.max(0.001, fT),
          Math.max(0.001, fT),
          Math.max(0.001, fT)
        );

        const wT = easeOutCubic((elapsed - 0.45) / 0.55);
        newHouse.walls.scale.set(1, Math.max(0.001, wT), 1);

        const rProgress = THREE.MathUtils.clamp((elapsed - 0.92) / 0.52, 0, 1);
        const rEase = easeOutBack(rProgress);
        newHouse.roof.scale.setScalar(rProgress > 0.01 ? Math.min(1.06, Math.max(0.01, rEase)) : 0.001);
        newHouse.roof.position.y = THREE.MathUtils.lerp(2.3, 0, easeOutCubic(rProgress));
      } else if (isHotel && newHotel) {
        // Retract the 4 houses into the ground first
        const retract = easeOutCubic(elapsed / 0.55);
        const hScale = Math.max(0.001, 1 - retract);
        for (const h of existingHouses) {
          h.root.scale.set(hScale, hScale, hScale);
          h.root.visible = hScale > 0.02;
        }

        // Assemble Grand Imperial Hotel tier by tier
        const pT = easeOutBack((elapsed - 0.42) / 0.48);
        newHotel.podium.scale.setScalar(Math.max(0.001, pT));

        const tT = easeOutCubic((elapsed - 0.8) / 0.65);
        newHotel.tower.scale.set(1, Math.max(0.001, tT), 1);

        const cProgress = THREE.MathUtils.clamp((elapsed - 1.32) / 0.58, 0, 1);
        const cEase = easeOutBack(cProgress);
        newHotel.crown.scale.setScalar(cProgress > 0.01 ? Math.max(0.01, cEase) : 0.001);
        newHotel.crown.position.y = THREE.MathUtils.lerp(2.4, 0, easeOutCubic(cProgress));
      }

      // 3. Rising Golden Construction Sparkles
      const sparkEnvelope =
        elapsed < 2.4 ? Math.sin(THREE.MathUtils.clamp(elapsed / 2.4, 0, 1) * Math.PI) : 0;
      for (let i = 0; i < sparkCount; i++) {
        const s = sparkSeeds[i];
        const cycle = (elapsed * s.speed + s.phase) % 1;
        const y = cycle * (isHotel ? 3.5 : 1.7);
        const r = s.radius * (1 - cycle * 0.35);
        const a = s.angle + elapsed * 1.4;
        _dummy.position.set(s.baseX + Math.cos(a) * r, y, s.baseZ + Math.sin(a) * r);
        _dummy.rotation.set(elapsed * 2 + i, elapsed * 3, 0);
        const sc = sparkEnvelope * Math.sin(cycle * Math.PI) * 1.1;
        _dummy.scale.setScalar(Math.max(0.001, sc));
        _dummy.updateMatrix();
        sparks.setMatrixAt(i, _dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (elapsed >= TOTAL_DURATION) {
        onCompleteRef.current();
        return;
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    const onResize = () => {
      if (!mount || disposed) return;
      const w = mount.clientWidth || 720;
      const h = mount.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    tick();

    return () => {
      disposed = true;
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      deedTex.dispose();
      envRT.texture.dispose();
      envRT.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, [event]);

  if (!event) return null;

  const tile = BOARD_TILES[event.tileId];
  const groupMeta = tile?.colorGroup ? COLOR_GROUP_META[tile.colorGroup] : null;
  const isHotel = event.newLevel === 5;

  return (
    <div className="fixed inset-0 z-50 bg-[#071510]/92 flex items-center justify-center p-4 sm:p-6">
      <div className="relative w-full max-w-3xl aspect-[16/10] rounded-2xl overflow-hidden border-2 border-[#D4AF37] bg-[#0B1D17] shadow-[0_30px_90px_rgba(0,0,0,0.85)]">
        {/* Isolated WebGL Canvas Container */}
        <div ref={containerRef} className="w-full h-full" />

        {/* Minimal Top-Left Architectural Title Plaque (no backdrop-filter over WebGL) */}
        <div className="absolute top-4 left-4 right-14 flex items-center gap-3 pointer-events-none">
          <span
            className="w-2.5 h-11 rounded-sm shrink-0"
            style={{ backgroundColor: groupMeta?.hex ?? '#D4AF37' }}
          />
          <div className="px-3.5 py-2 rounded-xl bg-[#0B1D17]/90 border border-[#D4AF37]/35">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#D4AF37]">
              {isHotel ? <Building2 className="w-3.5 h-3.5" /> : <Home className="w-3.5 h-3.5" />}
              <span>
                {isHotel
                  ? 'Inauguración de Hotel Imperial'
                  : `Construcción de Casa #${event.newLevel}`}
              </span>
            </div>
            <div className="font-display text-lg font-bold text-[#F5F1E6] leading-tight">
              {tile?.name}
              {tile?.country ? (
                <span className="text-sm font-sans font-normal text-[#A8B9B0]">
                  {' '}
                  · {tile.country}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* Close Button */}
        <button
          type="button"
          onClick={onComplete}
          aria-label="Cerrar vista 3D"
          className="absolute top-4 right-4 p-2 rounded-xl bg-[#0B1D17]/90 hover:bg-[#17362B] border border-[#D4AF37]/35 text-[#F5F1E6] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Unified Bottom Dock (no backdrop-filter over WebGL) */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[92%] max-w-lg px-4 py-2.5 rounded-xl bg-[#0B1D17]/92 border border-[#D4AF37]/35 flex items-center justify-between gap-4">
          <div className="text-xs text-[#DCE4DF] truncate">
            Obra financiada por{' '}
            <span className="font-semibold" style={{ color: event.ownerColor }}>
              {event.ownerName}
            </span>
          </div>
          <button
            type="button"
            onClick={onComplete}
            className="px-3.5 py-1.5 rounded-lg bg-[#D4AF37] hover:bg-[#E2BF54] text-[#0B1D17] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            Volver al tablero
          </button>
        </div>
      </div>
    </div>
  );
}
