import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CameraPresetId,
  LightingMoodId,
  StudioState,
} from '../types/character';
import { CharacterAnimator } from './characterAnimator';
import { buildCharacterRig, CharacterRig } from './characterBuilder';
import { createPlinthGeometry } from './geometry';
import {
  createContactShadowTexture,
  createFloorFadeTexture,
  createPlinthTopTexture,
  createStudioBackdropTexture,
} from './textures';

interface CameraTargetSpec {
  pos: THREE.Vector3;
  target: THREE.Vector3;
}

const CAMERA_PRESETS_MAP: Record<CameraPresetId, CameraTargetSpec> = {
  // Bust (Upper Body + welcoming hand — heroic framing matching TALK3D Host reference!)
  upper: {
    pos: new THREE.Vector3(0.20, 1.56, 1.94),
    target: new THREE.Vector3(0.0, 1.44, 0.05),
  },
  // Portrait (Head & Shoulders)
  portrait: {
    pos: new THREE.Vector3(0.18, 1.72, 1.48),
    target: new THREE.Vector3(0.0, 1.66, 0.08),
  },
  // Close-Up Face
  closeup: {
    pos: new THREE.Vector3(0.04, 1.72, 1.08),
    target: new THREE.Vector3(0.0, 1.69, 0.14),
  },
  // Full Body on Studio Pedestal
  full: {
    pos: new THREE.Vector3(0.75, 1.46, 3.85),
    target: new THREE.Vector3(0.0, 1.02, 0.0),
  },
};

export class StudioEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private character: CharacterRig;
  private animator: CharacterAnimator;
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;
  private lastTime = 0;

  // Lighting refs
  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLeftLight!: THREE.DirectionalLight;
  private rimRightLight!: THREE.DirectionalLight;
  private backdropMat!: THREE.MeshBasicMaterial;
  private backdropTextures: Record<LightingMoodId, THREE.CanvasTexture>;
  private plinthGlowMat!: THREE.MeshBasicMaterial;

  // Smooth camera transition state
  private desiredCamPos: THREE.Vector3 | null = null;
  private desiredTarget: THREE.Vector3 | null = null;

  private pointerX = 0;
  private pointerY = 0;
  private state: StudioState;
  private lastPresetApplied: StudioState['preset'];
  private lastLightingApplied: LightingMoodId;

  private resizeObserver: ResizeObserver;
  private disposables: Array<{ dispose: () => void }> = [];

  constructor(container: HTMLElement, initialState: StudioState) {
    this.container = container;
    this.state = { ...initialState };
    this.lastPresetApplied = initialState.preset;
    this.lastLightingApplied = initialState.lighting;

    this.isSoftwareGl = (() => {
      try {
        const testCanvas = document.createElement('canvas');
        const gl = testCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.96;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Rich deep midnight-indigo scene matching TALK3D reference
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#070818');
    this.scene.fog = new THREE.FogExp2('#070818', 0.06);

    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = envRT.texture;
    this.disposables.push(envRT);
    pmremGenerator.dispose();

    // Camera & OrbitControls
    const aspect = w / Math.max(1, h);
    this.camera = new THREE.PerspectiveCamera(36, aspect, 0.1, 40);
    const startCam = this.computeAdjustedCamera(initialState.camera, aspect);
    this.camera.position.copy(startCam.pos);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(startCam.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.07;
    this.controls.enablePan = false;
    this.controls.minDistance = 0.82;
    this.controls.maxDistance = 6.2;
    this.controls.minPolarAngle = 0.35;
    this.controls.maxPolarAngle = Math.PI * 0.52;
    this.controls.autoRotate = initialState.autoRotate && !this.isSoftwareGl;
    this.controls.autoRotateSpeed = 1.6;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.desiredCamPos = null;
      this.desiredTarget = null;
    });

    // Dramatic TALK3D Dual-Glow Studio Backdrop Textures
    this.backdropTextures = {
      talk3d: createStudioBackdropTexture(
        'rgba(124, 58, 237, 0.72)',
        '#121436',
        'rgba(14, 165, 233, 0.68)',
        maxAniso
      ),
      warm: createStudioBackdropTexture(
        'rgba(249, 115, 22, 0.44)',
        '#1c1320',
        'rgba(234, 179, 8, 0.34)',
        maxAniso
      ),
      studio: createStudioBackdropTexture(
        'rgba(148, 163, 184, 0.28)',
        '#1b2330',
        'rgba(203, 213, 225, 0.22)',
        maxAniso
      ),
    };
    Object.values(this.backdropTextures).forEach((t) => this.disposables.push(t));

    // Curved cyclorama studio wall positioned cleanly behind the character
    const bgGeo = new THREE.SphereGeometry(14, 32, 20);
    this.backdropMat = new THREE.MeshBasicMaterial({
      map: this.backdropTextures[initialState.lighting],
      side: THREE.BackSide,
      fog: false,
    });
    this.disposables.push(bgGeo, this.backdropMat);
    const bgDome = new THREE.Mesh(bgGeo, this.backdropMat);
    this.scene.add(bgDome);

    // Build stage first so plinthGlowMat exists before applyLightingMood
    this.buildStudioStage(maxAniso);
    this.setupLighting();
    this.applyLightingMood(initialState.lighting);

    // Build hero TALK3D character rig
    this.character = buildCharacterRig(maxAniso);
    this.character.applyPreset(initialState.preset);
    this.scene.add(this.character.root);

    this.animator = new CharacterAnimator();
    this.buildAmbientSparkles();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handleContextLost = this.handleContextLost.bind(this);
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost, false);

    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(container);

    this.lastTime = performance.now();
    this.tick();
  }

  /**
   * Adapts camera distance gently on tall mobile portrait viewports so the hero character
   * always sits cleanly framed without looking clipped or tiny.
   */
  private computeAdjustedCamera(preset: CameraPresetId, aspect: number): CameraTargetSpec {
    const base = CAMERA_PRESETS_MAP[preset];
    const scaleZ = aspect < 0.75 ? 1.18 : aspect < 1.0 ? 1.08 : 1.0;
    const offset = base.pos.clone().sub(base.target);
    offset.multiplyScalar(scaleZ);
    return {
      pos: base.target.clone().add(offset),
      target: base.target.clone(),
    };
  }

  private setupLighting(): void {
    // Soft cool hemisphere fill (kept restrained so warm skin stays rich!)
    this.hemiLight = new THREE.HemisphereLight('#c4d4ff', '#1b1430', 0.62);
    this.scene.add(this.hemiLight);

    // Warm primary key light (balanced exposure so peach skin never blows out white!)
    this.keyLight = new THREE.DirectionalLight('#fff0dc', 1.78);
    this.keyLight.position.set(2.2, 3.4, 3.4);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 0.5;
    this.keyLight.shadow.camera.far = 12;
    this.keyLight.shadow.camera.left = -2.2;
    this.keyLight.shadow.camera.right = 2.2;
    this.keyLight.shadow.camera.top = 2.8;
    this.keyLight.shadow.camera.bottom = -1.2;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    // Subtle soft lower bounce fill from front-left so chin/smile stay warm & welcoming
    const softFill = new THREE.DirectionalLight('#d8b4fe', 0.52);
    softFill.position.set(-2.2, 1.4, 2.2);
    this.scene.add(softFill);

    // Iconic TALK3D Violet-Magenta Left Rim Light
    this.rimLeftLight = new THREE.DirectionalLight('#a855f7', 1.85);
    this.rimLeftLight.position.set(-3.2, 2.3, -1.8);
    this.scene.add(this.rimLeftLight);

    // Iconic TALK3D Electric Cyan-Blue Right Rim Light
    this.rimRightLight = new THREE.DirectionalLight('#38bdf8', 1.75);
    this.rimRightLight.position.set(3.2, 2.4, -1.4);
    this.scene.add(this.rimRightLight);
  }

  private applyLightingMood(mood: LightingMoodId): void {
    this.backdropMat.map = this.backdropTextures[mood];
    this.backdropMat.needsUpdate = true;

    if (mood === 'talk3d') {
      this.keyLight.color.set('#fff0dc');
      this.keyLight.intensity = 1.78;
      this.hemiLight.color.set('#c4d4ff');
      this.hemiLight.groundColor.set('#1b1430');
      this.hemiLight.intensity = 0.62;
      this.rimLeftLight.color.set('#a855f7');
      this.rimLeftLight.intensity = 1.85;
      this.rimRightLight.color.set('#38bdf8');
      this.rimRightLight.intensity = 1.75;
      this.plinthGlowMat.color.set('#8b5cf6');
    } else if (mood === 'warm') {
      this.keyLight.color.set('#ffe2bf');
      this.keyLight.intensity = 2.05;
      this.hemiLight.color.set('#fde68a');
      this.hemiLight.groundColor.set('#281812');
      this.hemiLight.intensity = 0.58;
      this.rimLeftLight.color.set('#fb923c');
      this.rimLeftLight.intensity = 1.4;
      this.rimRightLight.color.set('#facc15');
      this.rimRightLight.intensity = 1.1;
      this.plinthGlowMat.color.set('#f59e0b');
    } else {
      this.keyLight.color.set('#ffffff');
      this.keyLight.intensity = 1.65;
      this.hemiLight.color.set('#e2e8f0');
      this.hemiLight.groundColor.set('#334155');
      this.hemiLight.intensity = 0.85;
      this.rimLeftLight.color.set('#cbd5e1');
      this.rimLeftLight.intensity = 1.05;
      this.rimRightLight.color.set('#e0f2fe');
      this.rimRightLight.intensity = 1.05;
      this.plinthGlowMat.color.set('#94a3b8');
    }
  }

  private buildStudioStage(maxAniso: number): void {
    // Seamless radial-fade floor disc that dissolves smoothly into dark backdrop (NO hard horizon line!)
    const floorGeo = new THREE.PlaneGeometry(11, 11);
    floorGeo.rotateX(-Math.PI * 0.5);
    const floorFadeTex = createFloorFadeTexture(maxAniso);
    const floorMat = new THREE.MeshBasicMaterial({
      map: floorFadeTex,
      transparent: true,
      depthWrite: false,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.y = -0.122;
    this.scene.add(floor);
    this.disposables.push(floorGeo, floorFadeTex, floorMat);

    // Beveled LatheGeometry studio pedestal sitting flush beneath sneakers at y = 0
    const plinthGeo = createPlinthGeometry();
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x161a34,
      roughness: 0.42,
      metalness: 0.4,
    });
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = -0.12;
    plinth.receiveShadow = true;
    this.scene.add(plinth);
    this.disposables.push(plinthGeo, plinthMat);

    const topGeo = new THREE.CircleGeometry(0.905, 64);
    topGeo.rotateX(-Math.PI * 0.5);
    const topTex = createPlinthTopTexture(maxAniso);
    const topMat = new THREE.MeshStandardMaterial({
      map: topTex,
      roughness: 0.38,
      metalness: 0.32,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const topDisc = new THREE.Mesh(topGeo, topMat);
    topDisc.position.y = 0.001;
    topDisc.receiveShadow = true;
    this.scene.add(topDisc);
    this.disposables.push(topGeo, topTex, topMat);

    const ringGeo = new THREE.TorusGeometry(0.955, 0.011, 10, 80);
    ringGeo.rotateX(Math.PI * 0.5);
    this.plinthGlowMat = new THREE.MeshBasicMaterial({ color: 0x8b5cf6 });
    const ring = new THREE.Mesh(ringGeo, this.plinthGlowMat);
    ring.position.y = -0.025;
    this.scene.add(ring);
    this.disposables.push(ringGeo, this.plinthGlowMat);

    const shadowGeo = new THREE.PlaneGeometry(1.18, 1.18);
    shadowGeo.rotateX(-Math.PI * 0.5);
    const shadowTex = createContactShadowTexture(maxAniso);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.position.y = 0.004;
    this.scene.add(shadowPlane);
    this.disposables.push(shadowGeo, shadowTex, shadowMat);
  }

  private buildAmbientSparkles(): void {
    const count = 24;
    const geo = new THREE.OctahedronGeometry(0.014, 0);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.28,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    for (let i = 0; i < count; i++) {
      // Position strictly behind the character (-Z arc) so zero particles float across face or legs!
      const angle = Math.PI + ((i / (count - 1)) - 0.5) * Math.PI * 0.92;
      const radius = 2.0 + ((i * 37) % 100) * 0.028;
      const y = 0.65 + ((i * 53) % 100) * 0.022;
      dummy.position.set(Math.sin(angle) * radius, y, Math.cos(angle) * radius - 0.4);
      dummy.rotation.set(i * 0.7, i * 1.1, 0);
      dummy.scale.setScalar(0.55 + ((i * 19) % 10) * 0.08);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      color.set(i % 2 === 0 ? '#c084fc' : '#38bdf8');
      mesh.setColorAt(i, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    this.scene.add(mesh);
    this.disposables.push(geo, mat);
  }

  updateState(next: StudioState): void {
    const cameraChanged = next.camera !== this.state.camera;
    this.state = { ...next };

    if (next.preset !== this.lastPresetApplied) {
      this.character.applyPreset(next.preset);
      this.lastPresetApplied = next.preset;
    }

    if (next.lighting !== this.lastLightingApplied) {
      this.applyLightingMood(next.lighting);
      this.lastLightingApplied = next.lighting;
    }

    this.controls.autoRotate = next.autoRotate && !this.isSoftwareGl;

    if (cameraChanged) {
      this.setCameraPreset(next.camera);
    }
  }

  setCameraPreset(preset: CameraPresetId): void {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const spec = this.computeAdjustedCamera(preset, w / Math.max(1, h));
    this.desiredCamPos = spec.pos;
    this.desiredTarget = spec.target;
  }

  resetView(): void {
    this.setCameraPreset(this.state.camera);
  }

  captureScreenshot(): string {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  private handlePointerMove(event: PointerEvent): void {
    const nx = (event.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    const ny = (event.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
    this.pointerX = THREE.MathUtils.clamp(nx, -1, 1);
    this.pointerY = THREE.MathUtils.clamp(ny, -1, 1);
  }

  private handleContextLost(event: Event): void {
    event.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  }

  private handleResize(): void {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 6);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.05);
    this.lastTime = now;

    this.animator.update(
      this.character,
      {
        preset: this.state.preset,
        emotion: this.state.emotion,
        talking: this.state.talking,
        eyeTrack: this.state.eyeTrack,
        pointerX: this.pointerX,
        pointerY: this.pointerY,
      },
      dt
    );

    if (this.desiredCamPos && this.desiredTarget) {
      const k = 6.5;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.desiredCamPos.x, k, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.desiredCamPos.y, k, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.desiredCamPos.z, k, dt);
      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.desiredTarget.x, k, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.desiredTarget.y, k, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.desiredTarget.z, k, dt);

      if (
        this.camera.position.distanceTo(this.desiredCamPos) < 0.01 &&
        this.controls.target.distanceTo(this.desiredTarget) < 0.01
      ) {
        this.desiredCamPos = null;
        this.desiredTarget = null;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.resizeObserver.disconnect();
    this.controls.dispose();
    this.character.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
