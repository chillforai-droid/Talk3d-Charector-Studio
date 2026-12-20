export type CharacterPresetId =
  | 'host'
  | 'indian'
  | 'mythology'
  | 'teacher'
  | 'cop'
  | 'comedy';

export type EmotionId =
  | 'happy'
  | 'surprised'
  | 'thinking'
  | 'angry'
  | 'sad'
  | 'laughing';

export type CameraPresetId = 'portrait' | 'upper' | 'full' | 'closeup';

export type LightingMoodId = 'talk3d' | 'warm' | 'studio';

export interface CharacterPresetMeta {
  id: CharacterPresetId;
  label: string;
  hindiLabel: string;
  accentHex: string;
}

export interface EmotionMeta {
  id: EmotionId;
  label: string;
  hindiLabel: string;
}

export interface CameraPresetMeta {
  id: CameraPresetId;
  label: string;
}

export interface LightingMoodMeta {
  id: LightingMoodId;
  label: string;
}

export const CHARACTER_PRESETS: CharacterPresetMeta[] = [
  { id: 'host', label: 'Host', hindiLabel: 'होस्ट', accentHex: '#8b5cf6' },
  { id: 'indian', label: 'Indian Female', hindiLabel: 'भारतीय नारी', accentHex: '#f59e0b' },
  { id: 'mythology', label: 'Mythology', hindiLabel: 'पौराणिक', accentHex: '#ea580c' },
  { id: 'teacher', label: 'Teacher', hindiLabel: 'शिक्षक', accentHex: '#38bdf8' },
  { id: 'cop', label: 'Cop', hindiLabel: 'पुलिस अधिकारी', accentHex: '#ca8a04' },
  { id: 'comedy', label: 'Comedy', hindiLabel: 'कॉमेडी', accentHex: '#ef4444' },
];

export const EMOTION_PRESETS: EmotionMeta[] = [
  { id: 'happy', label: 'Happy', hindiLabel: 'खुश' },
  { id: 'surprised', label: 'Surprised', hindiLabel: 'हैरान' },
  { id: 'thinking', label: 'Thinking', hindiLabel: 'सोच' },
  { id: 'angry', label: 'Angry', hindiLabel: 'गुस्सा' },
  { id: 'sad', label: 'Sad', hindiLabel: 'उदास' },
  { id: 'laughing', label: 'Laughing', hindiLabel: 'हँसी' },
];

export const CAMERA_PRESETS: CameraPresetMeta[] = [
  { id: 'upper', label: 'Bust' },
  { id: 'portrait', label: 'Portrait' },
  { id: 'closeup', label: 'Close-Up' },
  { id: 'full', label: 'Full Body' },
];

export const LIGHTING_MOODS: LightingMoodMeta[] = [
  { id: 'talk3d', label: 'TALK3D Neon' },
  { id: 'warm', label: 'Warm Key' },
  { id: 'studio', label: 'Clean Studio' },
];

export const REFERENCE_IMAGE_URL =
  '/assets/aistudio/file_0000000009b482119e5979bd1ee1fc9d_9026c92d.png';

export interface StudioState {
  preset: CharacterPresetId;
  emotion: EmotionId;
  camera: CameraPresetId;
  lighting: LightingMoodId;
  talking: boolean;
  autoRotate: boolean;
  eyeTrack: boolean;
  showReference: boolean;
}
