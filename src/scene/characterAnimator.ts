import * as THREE from 'three';
import { CharacterPresetId, EmotionId } from '../types/character';
import { CharacterRig } from './characterBuilder';

interface EmotionTarget {
  upperLidL: number;
  upperLidR: number;
  lowerLidL: number;
  lowerLidR: number;
  browYL: number;
  browYR: number;
  browRotZL: number;
  browRotZR: number;
  cavityOpen: boolean;
  mouthScaleX: number;
  mouthScaleY: number;
  mouthPosY: number;
  mouthRotZ: number;
  teethVisible: boolean;
  tongueVisible: boolean;
  closedFlipY: number; // +1 smile curve, -1 frown curve
  headTiltX: number;
  headTiltZ: number;
  eyeGazeX: number;
  eyeGazeY: number;
  torsoLeanX: number;
}

const EMOTION_TARGETS: Record<EmotionId, EmotionTarget> = {
  // Bright joyful open D-smile matching the Host / Creator reference!
  happy: {
    upperLidL: -1.26,
    upperLidR: -1.26,
    lowerLidL: 0.90,
    lowerLidR: 0.90,
    browYL: 0.162,
    browYR: 0.162,
    browRotZL: 0.08,
    browRotZR: -0.08,
    cavityOpen: true,
    mouthScaleX: 1.05,
    mouthScaleY: 0.98,
    mouthPosY: -0.145,
    mouthRotZ: 0,
    teethVisible: true,
    tongueVisible: true,
    closedFlipY: 1,
    headTiltX: -0.03,
    headTiltZ: 0.035,
    eyeGazeX: 0,
    eyeGazeY: 0.02,
    torsoLeanX: 0.02,
  },
  // Surprised round "O" mouth & wide bright eyes
  surprised: {
    upperLidL: -1.38,
    upperLidR: -1.38,
    lowerLidL: 1.02,
    lowerLidR: 1.02,
    browYL: 0.192,
    browYR: 0.192,
    browRotZL: 0.14,
    browRotZR: -0.14,
    cavityOpen: true,
    mouthScaleX: 0.56,
    mouthScaleY: 1.18,
    mouthPosY: -0.156,
    mouthRotZ: 0,
    teethVisible: false,
    tongueVisible: true,
    closedFlipY: 1,
    headTiltX: -0.07,
    headTiltZ: -0.015,
    eyeGazeX: 0,
    eyeGazeY: 0.04,
    torsoLeanX: -0.06,
  },
  // Thinking raised brow, glancing eyes, subtle closed smirk
  thinking: {
    upperLidL: -1.12,
    upperLidR: -1.26,
    lowerLidL: 0.86,
    lowerLidR: 0.92,
    browYL: 0.184,
    browYR: 0.142,
    browRotZL: 0.15,
    browRotZR: 0.12,
    cavityOpen: false,
    mouthScaleX: 0.72,
    mouthScaleY: 0.75,
    mouthPosY: -0.152,
    mouthRotZ: 0.16,
    teethVisible: false,
    tongueVisible: false,
    closedFlipY: 1,
    headTiltX: 0.04,
    headTiltZ: 0.11,
    eyeGazeX: 0.18,
    eyeGazeY: 0.12,
    torsoLeanX: 0.02,
  },
  // Furrowed angry brows, intense lowered lids, downturned grimace
  angry: {
    upperLidL: -0.78,
    upperLidR: -0.78,
    lowerLidL: 0.76,
    lowerLidR: 0.76,
    browYL: 0.132,
    browYR: 0.132,
    browRotZL: -0.34,
    browRotZR: 0.34,
    cavityOpen: true,
    mouthScaleX: 0.88,
    mouthScaleY: 0.62,
    mouthPosY: -0.158,
    mouthRotZ: 0,
    teethVisible: true,
    tongueVisible: false,
    closedFlipY: -1,
    headTiltX: 0.09,
    headTiltZ: 0,
    eyeGazeX: 0,
    eyeGazeY: -0.02,
    torsoLeanX: 0.07,
  },
  // Soft sad inner-raised brows & downturned pout
  sad: {
    upperLidL: -0.92,
    upperLidR: -0.92,
    lowerLidL: 0.94,
    lowerLidR: 0.94,
    browYL: 0.165,
    browYR: 0.165,
    browRotZL: 0.32,
    browRotZR: -0.32,
    cavityOpen: false,
    mouthScaleX: 0.84,
    mouthScaleY: 1.0,
    mouthPosY: -0.162,
    mouthRotZ: 0,
    teethVisible: false,
    tongueVisible: false,
    closedFlipY: -1,
    headTiltX: 0.11,
    headTiltZ: -0.06,
    eyeGazeX: 0,
    eyeGazeY: -0.08,
    torsoLeanX: 0.05,
  },
  // Joyful crescent laughing eyes & big wide belly-laugh open mouth
  laughing: {
    upperLidL: -0.14,
    upperLidR: -0.14,
    lowerLidL: 0.28,
    lowerLidR: 0.28,
    browYL: 0.180,
    browYR: 0.180,
    browRotZL: 0.16,
    browRotZR: -0.16,
    cavityOpen: true,
    mouthScaleX: 1.22,
    mouthScaleY: 1.28,
    mouthPosY: -0.142,
    mouthRotZ: 0,
    teethVisible: true,
    tongueVisible: true,
    closedFlipY: 1,
    headTiltX: -0.12,
    headTiltZ: 0.05,
    eyeGazeX: 0,
    eyeGazeY: 0,
    torsoLeanX: -0.05,
  },
};

export interface AnimatorInput {
  preset: CharacterPresetId;
  emotion: EmotionId;
  talking: boolean;
  eyeTrack: boolean;
  pointerX: number;
  pointerY: number;
}

export class CharacterAnimator {
  private elapsed = 0;
  private blinkTimer = 2.8;
  private blinkPhase = 0;
  private talkSeed = 0;

  update(rig: CharacterRig, input: AnimatorInput, dt: number): void {
    const safeDt = Math.min(dt, 0.05);
    this.elapsed += safeDt;
    const t = this.elapsed;

    // 1. Natural crisp blinking
    this.blinkTimer -= safeDt;
    if (this.blinkTimer <= 0 && this.blinkPhase <= 0) {
      this.blinkPhase = 0.18;
      this.blinkTimer = 2.6 + Math.random() * 3.0;
    }
    let blinkWeight = 0;
    if (this.blinkPhase > 0) {
      this.blinkPhase -= safeDt;
      const p = 1 - Math.max(0, this.blinkPhase) / 0.18;
      blinkWeight = Math.sin(p * Math.PI);
    }

    const target = EMOTION_TARGETS[input.emotion];
    const k = 10;

    // 2. Subtle breathing & laughing bounce
    const laughBounce = input.emotion === 'laughing' ? Math.abs(Math.sin(t * 11)) * 0.03 : 0;
    rig.torsoGroup.position.y = 1.08 + Math.sin(t * 2.0) * 0.012 + laughBounce;
    rig.torsoGroup.rotation.x = THREE.MathUtils.damp(
      rig.torsoGroup.rotation.x,
      target.torsoLeanX + Math.sin(t * 1.1) * 0.012,
      k * 0.7,
      safeDt
    );

    // 3. Talking lip-sync rhythm
    let talkOpen = 0;
    let talkWidth = 0;
    let talkHeadNod = 0;
    if (input.talking) {
      this.talkSeed += safeDt * 12;
      const syl1 = Math.max(0, Math.sin(this.talkSeed));
      const syl2 = Math.max(0, Math.sin(this.talkSeed * 1.7 + 1.0));
      const gate = Math.sin(t * 2.1) > -0.6 ? 1.0 : 0.15;
      talkOpen = (syl1 * 0.58 + syl2 * 0.42) * 0.55 * gate;
      talkWidth = Math.sin(this.talkSeed * 0.85) * 0.12 * gate;
      talkHeadNod = Math.sin(this.talkSeed * 0.45) * 0.04 * gate;
    }

    // 4. Head gaze tracking
    const ptrX = input.eyeTrack ? input.pointerX : 0;
    const ptrY = input.eyeTrack ? input.pointerY : 0;
    const headYawTarget = ptrX * 0.30 + Math.sin(t * 0.7) * 0.03;
    const headPitchTarget = target.headTiltX - ptrY * 0.16 + talkHeadNod + Math.sin(t * 1.3) * 0.016;
    const headRollTarget = target.headTiltZ + Math.sin(t * 0.9) * 0.018;

    rig.headGroup.rotation.y = THREE.MathUtils.damp(rig.headGroup.rotation.y, headYawTarget, 7, safeDt);
    rig.headGroup.rotation.x = THREE.MathUtils.damp(rig.headGroup.rotation.x, headPitchTarget, 8, safeDt);
    rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, headRollTarget, 8, safeDt);

    // 5. Eyes gaze tracking + blinking (always bright & wide open on happy!)
    const gazeX = THREE.MathUtils.clamp(target.eyeGazeX + ptrX * 0.2, -0.24, 0.24);
    const gazeY = THREE.MathUtils.clamp(target.eyeGazeY - ptrY * 0.14, -0.16, 0.16);
    rig.leftEyePivot.rotation.y = THREE.MathUtils.damp(rig.leftEyePivot.rotation.y, gazeX, 14, safeDt);
    rig.rightEyePivot.rotation.y = THREE.MathUtils.damp(rig.rightEyePivot.rotation.y, gazeX, 14, safeDt);
    rig.leftEyePivot.rotation.x = THREE.MathUtils.damp(rig.leftEyePivot.rotation.x, -gazeY, 14, safeDt);
    rig.rightEyePivot.rotation.x = THREE.MathUtils.damp(rig.rightEyePivot.rotation.x, -gazeY, 14, safeDt);

    const closedAngle = 0.02;
    rig.leftUpperLid.rotation.x = THREE.MathUtils.damp(
      rig.leftUpperLid.rotation.x,
      THREE.MathUtils.lerp(target.upperLidL, closedAngle, blinkWeight),
      22,
      safeDt
    );
    rig.rightUpperLid.rotation.x = THREE.MathUtils.damp(
      rig.rightUpperLid.rotation.x,
      THREE.MathUtils.lerp(target.upperLidR, closedAngle, blinkWeight),
      22,
      safeDt
    );
    rig.leftLowerLid.rotation.x = THREE.MathUtils.damp(
      rig.leftLowerLid.rotation.x,
      THREE.MathUtils.lerp(target.lowerLidL, 0.15, blinkWeight),
      22,
      safeDt
    );
    rig.rightLowerLid.rotation.x = THREE.MathUtils.damp(
      rig.rightLowerLid.rotation.x,
      THREE.MathUtils.lerp(target.lowerLidR, 0.15, blinkWeight),
      22,
      safeDt
    );

    // 6. Eyebrows
    const talkBrowBoost = input.talking ? talkOpen * 0.018 : 0;
    rig.leftBrow.position.y = THREE.MathUtils.damp(rig.leftBrow.position.y, target.browYL + talkBrowBoost, k, safeDt);
    rig.rightBrow.position.y = THREE.MathUtils.damp(rig.rightBrow.position.y, target.browYR + talkBrowBoost, k, safeDt);
    rig.leftBrow.rotation.z = THREE.MathUtils.damp(rig.leftBrow.rotation.z, target.browRotZL, k, safeDt);
    rig.rightBrow.rotation.z = THREE.MathUtils.damp(rig.rightBrow.rotation.z, target.browRotZR, k, safeDt);

    // 7. Cohesive Seamless Mouth Rig
    const showOpen = target.cavityOpen || (input.talking && talkOpen > 0.12);
    rig.mouthCavityGroup.visible = showOpen;
    rig.closedMouthLine.visible = !showOpen;

    rig.mouthGroup.position.y = THREE.MathUtils.damp(rig.mouthGroup.position.y, target.mouthPosY, k, safeDt);
    rig.mouthGroup.rotation.z = THREE.MathUtils.damp(rig.mouthGroup.rotation.z, target.mouthRotZ, k, safeDt);

    if (showOpen) {
      const sX = Math.max(0.45, target.mouthScaleX + talkWidth);
      const sY = Math.max(0.28, (target.cavityOpen ? target.mouthScaleY : 0.45) + talkOpen * 0.65);
      rig.mouthCavityGroup.scale.x = THREE.MathUtils.damp(rig.mouthCavityGroup.scale.x, sX, 14, safeDt);
      rig.mouthCavityGroup.scale.y = THREE.MathUtils.damp(rig.mouthCavityGroup.scale.y, sY, 14, safeDt);
      rig.upperTeethMesh.visible = target.teethVisible || talkOpen > 0.25;
      rig.tongueMesh.visible = target.tongueVisible || talkOpen > 0.35;
    } else {
      rig.closedMouthLine.scale.set(target.mouthScaleX, target.closedFlipY, 1.0);
    }

    // 8. Expressive Character-Specific Arm & Hand Poses
    const gestureBeat = input.talking ? Math.sin(t * 4.5) * 0.08 : Math.sin(t * 1.4) * 0.03;

    let lShX = 0.06, lShY = 0.0, lShZ = 0.14, lElX = -0.22;
    let rShX = 0.06, rShY = 0.0, rShZ = -0.14, rElX = -0.22;
    let rHandRotX = Math.PI, rHandRotY = 0, rHandRotZ = 0;
    let rCurl = 0.25;
    let rIndexStraight = false;
    let rThumbUp = false;

    if (input.emotion === 'thinking') {
      rShX = -1.12;
      rShY = -0.32;
      rShZ = -0.16;
      rElX = -1.42;
      rHandRotX = Math.PI * 0.92;
      rHandRotZ = 0.2;
      rCurl = 0.8;
      rIndexStraight = true;
    } else if (input.preset === 'host') {
      // Hero welcoming open-palm reaching gracefully forward & UP toward viewer!
      rShX = -0.88 + gestureBeat;
      rShY = -0.12;
      rShZ = -0.16;
      rElX = -0.56 + gestureBeat * 0.4;
      rHandRotX = Math.PI * 0.56;
      rHandRotY = 0.04;
      rHandRotZ = 0.0; // palm facing UP gracefully toward viewer!
      rCurl = 0.16;
      lShX = 0.08;
      lShZ = 0.15;
      lElX = -0.28 + gestureBeat * 0.35;
    } else if (input.preset === 'comedy') {
      rShX = -0.8 + gestureBeat;
      rShY = -0.14;
      rShZ = -0.24;
      rElX = -1.15;
      rHandRotX = Math.PI * 0.95;
      rHandRotZ = -Math.PI * 0.5;
      rCurl = 0.95;
      rThumbUp = true;
      lShZ = 0.2;
      lElX = -0.38;
    } else if (input.preset === 'teacher') {
      rShX = -0.92 + gestureBeat * 0.8;
      rShY = -0.1;
      rShZ = -0.22;
      rElX = -1.32;
      rHandRotX = Math.PI;
      rCurl = 0.95;
      rIndexStraight = true;
      lShX = 0.1;
      lElX = -0.3;
    } else if (input.preset === 'indian') {
      rShX = -0.45 + gestureBeat * 0.5;
      rShZ = -0.22;
      rElX = -0.8;
      rHandRotX = Math.PI * 0.82;
      rHandRotZ = Math.PI * 0.8;
      rCurl = 0.15;
      lShX = -0.16;
      lShZ = 0.2;
      lElX = -0.4;
    } else if (input.preset === 'cop') {
      rShX = -0.1;
      rShZ = -0.3;
      rElX = -0.64;
      lShX = -0.1;
      lShZ = 0.3;
      lElX = -0.64;
      rCurl = 0.65;
    } else if (input.preset === 'mythology') {
      rShX = -0.56;
      rShZ = -0.22;
      rElX = -0.96;
      rHandRotX = Math.PI;
      rHandRotY = Math.PI;
      rCurl = 0.05;
      lShX = 0.08;
      lShZ = 0.18;
      lElX = -0.3;
    }

    const armK = 7.5;
    rig.leftShoulder.rotation.x = THREE.MathUtils.damp(rig.leftShoulder.rotation.x, lShX, armK, safeDt);
    rig.leftShoulder.rotation.y = THREE.MathUtils.damp(rig.leftShoulder.rotation.y, lShY, armK, safeDt);
    rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, lShZ, armK, safeDt);
    rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, lElX, armK, safeDt);

    rig.rightShoulder.rotation.x = THREE.MathUtils.damp(rig.rightShoulder.rotation.x, rShX, armK, safeDt);
    rig.rightShoulder.rotation.y = THREE.MathUtils.damp(rig.rightShoulder.rotation.y, rShY, armK, safeDt);
    rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, rShZ, armK, safeDt);
    rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, rElX, armK, safeDt);

    rig.rightHand.root.rotation.x = THREE.MathUtils.damp(rig.rightHand.root.rotation.x, rHandRotX, armK, safeDt);
    rig.rightHand.root.rotation.y = THREE.MathUtils.damp(rig.rightHand.root.rotation.y, rHandRotY, armK, safeDt);
    rig.rightHand.root.rotation.z = THREE.MathUtils.damp(rig.rightHand.root.rotation.z, rHandRotZ, armK, safeDt);

    rig.rightHand.fingers.forEach((f, idx) => {
      const targetCurl = rIndexStraight && idx === 0 ? 0.02 : rCurl * 1.38;
      f.rotation.x = THREE.MathUtils.damp(f.rotation.x, targetCurl, 12, safeDt);
    });
    const thumbTargetZ = rThumbUp ? -0.45 : -0.15 - rCurl * 0.4;
    rig.rightHand.thumb.rotation.z = THREE.MathUtils.damp(rig.rightHand.thumb.rotation.z, thumbTargetZ, 12, safeDt);
    rig.rightHand.thumb.rotation.x = THREE.MathUtils.damp(
      rig.rightHand.thumb.rotation.x,
      rThumbUp ? -0.35 : 0.0,
      12,
      safeDt
    );
  }
}
