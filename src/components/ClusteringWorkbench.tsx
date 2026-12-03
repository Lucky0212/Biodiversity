import React from 'react';
import { Download, RotateCcw, Upload, Trash2 } from 'lucide-react';
import {
  ClusteringParams,
  ClusterStatus,
  EdnaDataset,
  EvaluatedCluster,
  MarinePhylum,
  TriageDecision,
} from '../types/edna';
import { UmapOrdinationPlot } from './UmapOrdinationPlot';
import { ClusterInspector } from './ClusterInspector';

interface ClusteringWorkbenchProps {
  datasets: EdnaDataset[];
  activeDataset: EdnaDataset;
  onSelectDataset: (datasetId: string) => void;
  params: ClusteringParams;
  onUpdateParams: (next: Partial<ClusteringParams>) => void;
  onResetParams: () => void;
  evaluatedClusters: EvaluatedCluster[];
  selectedCluster: EvaluatedCluster | null;
  onSelectCluster: (clusterId: string) => void;
  onUpdateTriage: (clusterId: string, decision: TriageDecision) => void;
  onOpenImport: () => void;
  onExportTsv: () => void;
  importedCount: number;
  onClearImported: () => void;
}

const PHYLUM_OPTIONS: Array<'All' | MarinePhylum> = [
  'All',
  'Chordata',
  'Arthropoda',
  'Cnidaria',
  'Mollusca',
  'Ochrophyta',
  'Dinophyceae',
  'Echinodermata',
  'Annelida',
  'Unclassified Eukaryota',
];

const STATUS_OPTIONS: Array<'All' | ClusterStatus> = [
  'All',
  'Matched',
  'Cryptic Variant',
  'Putative Novel',
];

export const ClusteringWorkbench: React.FC<ClusteringWorkbenchProps> = ({
  datasets,
  activeDataset,
  onSelectDataset,
  params,
  onUpdateParams,
  onResetParams,
  evaluatedClusters,
  selectedCluster,
  onSelectCluster,
  onUpdateTriage,
  onOpenImport,
  onExportTsv,
  importedCount,
  onClearImported,
}) => {
  return (
    <section id="workbench" className="py-12 bg-slate-50 border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
        {/* Section Header + Dataset Switcher Ribbon */}
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-sky-700 mb-1">
              Interactive Bioinformatics Console
            </p>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              Taxonomic Clustering &amp; Novelty Screening Workbench
            </h2>
          </div>

          {/* Dataset Selector Segmented Bar */}
          <div
            role="tablist"
            aria-label="Select marine eDNA survey dataset"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg border border-slate-200"
          >
            {datasets.map((ds) => {
              const active = ds.id === activeDataset.id;
              return (
                <button
                  key={ds.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => onSelectDataset(ds.id)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {ds.title}
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Survey Context Strip */}
        <div className="mb-6 px-4 py-3 bg-white border border-slate-200 rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-slate-600">
            <span className="font-semibold text-slate-900">{activeDataset.region}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">{activeDataset.markerLocus}</span>
            <span aria-hidden="true">·</span>
            <span>Collected {activeDataset.collectionDate}</span>
            <span aria-hidden="true">·</span>
            <span>{activeDataset.stations.length} depth stations</span>
          </div>

          {importedCount > 0 && (
            <div className="flex items-center gap-3 font-mono text-xs text-teal-800">
              <span>+{importedCount} user-imported sequences active</span>
              <button
                type="button"
                onClick={onClearImported}
                className="inline-flex items-center gap-1 text-slate-600 hover:text-rose-700 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear Imported</span>
              </button>
            </div>
          )}
        </div>

        {/* Asymmetric Split Console: Fixed Left Control Column + Flex-1 Viewport Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Parameter & Filter Column */}
          <aside
            aria-label="Clustering parameters and filters"
            className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-5 space-y-6 lg:sticky lg:top-20"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-display text-sm font-semibold text-slate-900">
                Clustering Parameters
              </h3>
              <button
                type="button"
                onClick={onResetParams}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>

            {/* Parameter 1: OTU Identity Clustering Threshold */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="identity-slider"
                  className="text-xs font-medium text-slate-700"
                >
                  OTU Identity Threshold
                </label>
                <span className="font-mono tabular-nums text-xs font-semibold text-sky-800">
                  {params.identityThreshold.toFixed(1)}%
                </span>
              </div>
              <input
                id="identity-slider"
                type="range"
                min={85}
                max={99.5}
                step={0.5}
                value={params.identityThreshold}
                onChange={(e) =>
                  onUpdateParams({ identityThreshold: parseFloat(e.target.value) })
                }
                className="sci-slider"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
                <span>85% (Coarse)</span>
                <span>97% OTU</span>
                <span>99.5% ASV</span>
              </div>
            </div>

            {/* Parameter 2: Novelty Divergence Cutoff */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="novelty-slider"
                  className="text-xs font-medium text-slate-700"
                >
                  Novelty Divergence Cutoff
                </label>
                <span className="font-mono tabular-nums text-xs font-semibold text-amber-700">
                  &lt; {params.noveltyCutoff.toFixed(1)}%
                </span>
              </div>
              <input
                id="novelty-slider"
                type="range"
                min={80}
                max={95}
                step={0.5}
                value={params.noveltyCutoff}
                onChange={(e) =>
                  onUpdateParams({ noveltyCutoff: parseFloat(e.target.value) })
                }
                className="sci-slider"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
                <span>80% (Strict)</span>
                <span>90% Std</span>
                <span>95% Sensitive</span>
              </div>
            </div>

            {/* Parameter 3: Minimum Read Abundance Depth */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="min-reads-slider"
                  className="text-xs font-medium text-slate-700"
                >
                  Minimum Read Depth
                </label>
                <span className="font-mono tabular-nums text-xs font-semibold text-slate-800">
                  {params.minReads.toLocaleString()} reads
                </span>
              </div>
              <input
                id="min-reads-slider"
                type="range"
                min={0}
                max={6000}
                step={100}
                value={params.minReads}
                onChange={(e) =>
                  onUpdateParams({ minReads: parseInt(e.target.value, 10) })
                }
                className="sci-slider"
              />
              <div className="flex justify-between text-[10px] font-mono text-slate-400 mt-1">
                <span>0</span>
                <span>3,000</span>
                <span>6,000</span>
              </div>
            </div>

            {/* Classification Status Filter */}
            <div className="pt-4 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-700 mb-2">
                Classification Status
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {STATUS_OPTIONS.map((st) => {
                  const active = params.statusFilter === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => onUpdateParams({ statusFilter: st })}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded border transition-colors text-left truncate cursor-pointer ${
                        active
                          ? 'bg-sky-700 text-white border-sky-700'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Phylum Filter Select */}
            <div>
              <label
                htmlFor="phylum-filter"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Taxonomic Phylum
              </label>
              <select
                id="phylum-filter"
                value={params.phylumFilter}
                onChange={(e) =>
                  onUpdateParams({
                    phylumFilter: e.target.value as 'All' | MarinePhylum,
                  })
                }
                className="w-full text-xs font-medium text-slate-800 bg-slate-50 border border-slate-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-sky-600 cursor-pointer"
              >
                {PHYLUM_OPTIONS.map((ph) => (
                  <option key={ph} value={ph}>
                    {ph === 'All' ? 'All Marine Phyla' : ph}
                  </option>
                ))}
              </select>
            </div>

            {/* Action Triggers */}
            <div className="pt-4 border-t border-slate-200 space-y-2">
              <button
                type="button"
                onClick={onOpenImport}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Import FASTA / FASTQ Reads</span>
              </button>
              <button
                type="button"
                onClick={onExportTsv}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Download Cluster Table (TSV)</span>
              </button>
            </div>
          </aside>

          {/* Main Viewport Stage + Cluster Inspector */}
          <div className="lg:col-span-9 space-y-6">
            <UmapOrdinationPlot
              clusters={evaluatedClusters}
              selectedClusterId={selectedCluster?.id ?? null}
              onSelectCluster={onSelectCluster}
              noveltyCutoff={params.noveltyCutoff}
            />

            <div id="cluster-inspector">
              <ClusterInspector
                cluster={selectedCluster}
                stations={activeDataset.stations}
                onUpdateTriage={onUpdateTriage}
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
