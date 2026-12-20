import React from 'react';
import { X } from 'lucide-react';
import { REFERENCE_IMAGE_URL } from '../types/character';

interface ReferenceModalProps {
  open: boolean;
  onClose: () => void;
}

export const ReferenceModal: React.FC<ReferenceModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed right-4 top-14 z-30 w-[min(420px,90vw)] rounded-xl border border-white/15 bg-[rgba(11,14,32,0.96)] p-2.5 shadow-2xl">
      <div className="mb-2 flex items-center justify-between px-1">
        <span className="text-xs font-semibold text-slate-200">
          Reference Guide
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close reference"
          className="rounded-md p-1 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="overflow-hidden rounded-lg border border-white/10 bg-[#070918]">
        <img
          src={REFERENCE_IMAGE_URL}
          alt="TALK3D Character Style Guide Reference"
          referrerPolicy="no-referrer"
          className="block h-auto w-full object-contain"
        />
      </div>
    </div>
  );
};
