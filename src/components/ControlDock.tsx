import React, { useState } from 'react';
import {
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  Mic,
  MicOff,
  RotateCcw,
  RotateCw,
  Smile,
  Sparkles,
  User,
} from 'lucide-react';
import {
  CAMERA_PRESETS,
  CHARACTER_PRESETS,
  EMOTION_PRESETS,
  LIGHTING_MOODS,
  StudioState,
} from '../types/character';

type DockTab = 'character' | 'emotion' | 'studio';

interface ControlDockProps {
  state: StudioState;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onChange: (patch: Partial<StudioState>) => void;
  onResetView: () => void;
}

export const ControlDock: React.FC<ControlDockProps> = ({
  state,
  collapsed,
  onToggleCollapse,
  onChange,
  onResetView,
}) => {
  const [tab, setTab] = useState<DockTab>('character');

  return (
    <div
      className="fixed bottom-0 left-1/2 z-20 flex flex-col items-center pointer-events-none transition-transform duration-200 ease-out"
      style={{
        transform: collapsed
          ? 'translate(-50%, calc(100% - 32px))'
          : 'translate(-50%, -10px)',
        width: 'min(920px, 95vw)',
      }}
    >
      {/* Attached Collapse / Expand Tab Handle */}
      <button
        type="button"
        onClick={onToggleCollapse}
        aria-label={collapsed ? 'Show Controls' : 'Hide Controls'}
        className="pointer-events-auto flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/12 bg-[rgba(11,14,32,0.92)] px-3.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-[rgba(22,27,58,0.96)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            <span className="whitespace-nowrap">Show Controls</span>
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            <span className="whitespace-nowrap">Hide Controls</span>
          </>
        )}
      </button>

      {/* Main Dock Surface (solid rgba — zero backdrop-filter over WebGL) */}
      <div className="pointer-events-auto w-full rounded-xl border border-white/12 bg-[rgba(11,14,32,0.94)] px-3 py-2.5 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-2">
          {/* Primary Category Tabs */}
          <div className="flex items-center gap-1 rounded-lg bg-white/5 p-0.5">
            <button
              type="button"
              onClick={() => setTab('character')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                tab === 'character'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <User className="h-3.5 w-3.5" />
              <span>Character</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('emotion')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                tab === 'emotion'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Smile className="h-3.5 w-3.5" />
              <span>Emotions</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('studio')}
              className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                tab === 'studio'
                  ? 'bg-violet-600 text-white'
                  : 'text-slate-300 hover:text-white hover:bg-white/5'
              }`}
            >
              <Camera className="h-3.5 w-3.5" />
              <span>Camera & Light</span>
            </button>
          </div>

          {/* Quick Live Action Toggles */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChange({ talking: !state.talking })}
              className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                state.talking
                  ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              {state.talking ? (
                <Mic className="h-3.5 w-3.5" />
              ) : (
                <MicOff className="h-3.5 w-3.5" />
              )}
              <span>{state.talking ? 'Talking On' : 'Talk'}</span>
            </button>

            <button
              type="button"
              onClick={() => onChange({ eyeTrack: !state.eyeTrack })}
              className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                state.eyeTrack
                  ? 'border-violet-400/60 bg-violet-500/20 text-violet-200'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Look At</span>
            </button>

            <button
              type="button"
              onClick={() => onChange({ autoRotate: !state.autoRotate })}
              className={`flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                state.autoRotate
                  ? 'border-violet-400/60 bg-violet-500/20 text-violet-200'
                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <RotateCw className="h-3.5 w-3.5" />
              <span>Spin</span>
            </button>

            <button
              type="button"
              onClick={onResetView}
              title="Reset View"
              className="flex items-center justify-center rounded-md border border-white/10 bg-white/5 p-1.5 text-slate-300 transition-colors hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Dynamic Tab Controls Row */}
        <div className="dock-scroll mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {tab === 'character' &&
            CHARACTER_PRESETS.map((preset) => {
              const active = state.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChange({ preset: preset.id })}
                  className={`flex flex-1 min-w-[112px] items-center justify-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'border-violet-400/80 bg-violet-600/30 text-white'
                      : 'border-white/8 bg-white/4 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: preset.accentHex }}
                  />
                  <span>{preset.label}</span>
                </button>
              );
            })}

          {tab === 'emotion' &&
            EMOTION_PRESETS.map((emo) => {
              const active = state.emotion === emo.id;
              return (
                <button
                  key={emo.id}
                  type="button"
                  onClick={() => onChange({ emotion: emo.id })}
                  className={`flex flex-1 min-w-[100px] items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'border-sky-400/80 bg-sky-500/25 text-white'
                      : 'border-white/8 bg-white/4 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span>{emo.label}</span>
                  <span className="text-[10px] text-slate-400">{emo.hindiLabel}</span>
                </button>
              );
            })}

          {tab === 'studio' && (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="mr-1 text-[11px] font-medium text-slate-400 whitespace-nowrap">
                  View
                </span>
                {CAMERA_PRESETS.map((cam) => {
                  const active = state.camera === cam.id;
                  return (
                    <button
                      key={cam.id}
                      type="button"
                      onClick={() => onChange({ camera: cam.id })}
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'border-violet-400/80 bg-violet-600/30 text-white'
                          : 'border-white/8 bg-white/4 text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {cam.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-slate-400" />
                <span className="mr-0.5 text-[11px] font-medium text-slate-400 whitespace-nowrap">
                  Lighting
                </span>
                {LIGHTING_MOODS.map((mood) => {
                  const active = state.lighting === mood.id;
                  return (
                    <button
                      key={mood.id}
                      type="button"
                      onClick={() => onChange({ lighting: mood.id })}
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                        active
                          ? 'border-sky-400/80 bg-sky-500/25 text-white'
                          : 'border-white/8 bg-white/4 text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      {mood.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
