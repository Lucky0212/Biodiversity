import React from 'react';
import { Upload } from 'lucide-react';

interface TopNavProps {
  onOpenImport: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({ onOpenImport }) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#overview"
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-sm"
        >
          Thalassa eDNA
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <a
            href="#overview"
            className="py-1 hover:text-slate-900 border-b-2 border-transparent hover:border-sky-600 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Overview
          </a>
          <a
            href="#workbench"
            className="py-1 hover:text-slate-900 border-b-2 border-transparent hover:border-sky-600 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Workbench
          </a>
          <a
            href="#clusters"
            className="py-1 hover:text-slate-900 border-b-2 border-transparent hover:border-sky-600 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Taxonomic Table
          </a>
          <a
            href="#novel-taxa"
            className="py-1 hover:text-slate-900 border-b-2 border-transparent hover:border-sky-600 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Novel Taxa
          </a>
          <a
            href="#biodiversity"
            className="py-1 hover:text-slate-900 border-b-2 border-transparent hover:border-sky-600 transition-colors duration-150 whitespace-nowrap shrink-0"
          >
            Biodiversity
          </a>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenImport}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 active:bg-sky-900 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 cursor-pointer"
          >
            <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Import FASTA</span>
          </button>
        </div>
      </div>
    </header>
  );
};
