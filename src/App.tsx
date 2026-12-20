import { useEffect, useRef, useState } from 'react';
import { Download, Image as ImageIcon } from 'lucide-react';
import { ControlDock } from './components/ControlDock';
import { ReferenceModal } from './components/ReferenceModal';
import { StudioEngine } from './scene/StudioEngine';
import { StudioState } from './types/character';

const INITIAL_STATE: StudioState = {
  preset: 'host',
  emotion: 'happy',
  camera: 'upper',
  lighting: 'talk3d',
  talking: false,
  autoRotate: false,
  eyeTrack: true,
  showReference: false,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<StudioEngine | null>(null);
  const [state, setState] = useState<StudioState>(INITIAL_STATE);
  const [dockCollapsed, setDockCollapsed] = useState(false);

  // Initialize Three.js StudioEngine exactly once inside isolated container
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new StudioEngine(container, INITIAL_STATE);
    engineRef.current = engine;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Push React state changes smoothly into live WebGL engine without re-mounting
  useEffect(() => {
    engineRef.current?.updateState(state);
  }, [state]);

  const handlePatch = (patch: Partial<StudioState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  };

  const handleResetView = () => {
    engineRef.current?.resetView();
  };

  const handleDownloadPng = () => {
    if (!engineRef.current) return;
    const dataUrl = engineRef.current.captureScreenshot();
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `talk3d-${state.preset}-${state.emotion}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#090b1d]">
      {/* Isolated full-bleed WebGL Canvas Container */}
      <div
        ref={mountRef}
        className="absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Minimal Top-Left Brand Header (zero pills, clean unboxed metadata) */}
      <header className="pointer-events-none fixed left-4 top-4 right-4 z-20 flex items-center justify-between">
        <div className="flex items-baseline gap-2.5">
          <h1 className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap">
            TALK3D
          </h1>
          <span className="hidden text-xs text-slate-400 sm:inline whitespace-nowrap">
            3D Character Studio · Drag to orbit
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handlePatch({ showReference: !state.showReference })}
            className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
              state.showReference
                ? 'border-violet-400/70 bg-violet-600/35 text-white'
                : 'border-white/12 bg-[rgba(11,14,32,0.88)] text-slate-200 hover:bg-[rgba(22,27,58,0.95)]'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            <span>Reference</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPng}
            title="Save PNG snapshot"
            className="flex items-center gap-1.5 rounded-lg border border-white/12 bg-[rgba(11,14,32,0.88)] px-3 py-1.5 text-xs font-medium text-slate-200 whitespace-nowrap transition-colors hover:bg-[rgba(22,27,58,0.95)] hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Save PNG</span>
          </button>
        </div>
      </header>

      {/* Optional Reference Comparison Card (closed by default) */}
      <ReferenceModal
        open={state.showReference}
        onClose={() => handlePatch({ showReference: false })}
      />

      {/* Unified Collapsible Bottom Control Dock */}
      <ControlDock
        state={state}
        collapsed={dockCollapsed}
        onToggleCollapse={() => setDockCollapsed((prev) => !prev)}
        onChange={handlePatch}
        onResetView={handleResetView}
      />
    </div>
  );
}
