import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import {
  EvaluatedCluster,
  StationProfile,
  TriageDecision,
} from '../types/edna';

interface ClusterInspectorProps {
  cluster: EvaluatedCluster | null;
  stations: StationProfile[];
  onUpdateTriage: (clusterId: string, decision: TriageDecision) => void;
}

const BASE_COLORS: Record<string, string> = {
  A: 'text-emerald-700',
  T: 'text-rose-700',
  G: 'text-amber-700',
  C: 'text-sky-700',
  N: 'text-slate-400',
};

const TRIAGE_OPTIONS: TriageDecision[] = [
  'Unreviewed',
  'Priority Follow-up',
  'Voucher Verified',
  'Flagged Artifact',
];

export const ClusterInspector: React.FC<ClusterInspectorProps> = ({
  cluster,
  stations,
  onUpdateTriage,
}) => {
  const [copied, setCopied] = useState(false);

  if (!cluster) {
    return (
      <div className="bg-white border border-slate-200 rounded-lg p-6 text-center">
        <p className="font-display text-sm font-semibold text-slate-800">
          Select a taxonomic cluster to inspect
        </p>
        <p className="text-xs text-slate-500 mt-1">
          Click any node in the UMAP ordination plot or row in the taxonomic table to examine consensus barcodes and reference alignments.
        </p>
      </div>
    );
  }

  const seqLengthToDisplay = 64;
  const querySlice = cluster.consensusSeq.slice(0, seqLengthToDisplay);
  const refSlice = cluster.referenceSeq.slice(0, seqLengthToDisplay);

  let mismatches = 0;
  const matchTrack = querySlice.split('').map((base, i) => {
    const isMatch = base === refSlice[i];
    if (!isMatch) mismatches += 1;
    return isMatch ? '|' : '·';
  });

  const maxStationRead = Math.max(...cluster.stationReads, 1);

  const handleCopyFasta = () => {
    const fasta = `>${cluster.id} ${cluster.taxonName} | identity=${cluster.referenceIdentity}% | reads=${cluster.reads}\n${cluster.consensusSeq}`;
    navigator.clipboard?.writeText(fasta).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
      {/* Header Row */}
      <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500">
            <span className="font-semibold text-slate-900">{cluster.id}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                cluster.status === 'Putative Novel'
                  ? 'text-amber-700 font-semibold'
                  : cluster.status === 'Cryptic Variant'
                    ? 'text-indigo-700 font-semibold'
                    : 'text-emerald-700 font-semibold'
              }
            >
              {cluster.status === 'Putative Novel'
                ? '▲ Putative Novel Lineage'
                : cluster.status === 'Cryptic Variant'
                  ? '◆ Cryptic Variant'
                  : '● Reference Matched'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{cluster.phylum}</span>
            {cluster.mergedSubClusters > 1 && (
              <>
                <span aria-hidden="true">·</span>
                <span>Merged {cluster.mergedSubClusters} sub-OTUs</span>
              </>
            )}
          </div>
          <h3 className="font-display text-lg font-semibold text-slate-900 mt-1">
            {cluster.taxonName}
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            {cluster.commonName} — {cluster.ecologicalRole}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyFasta}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
              <span>Copied FASTA</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Copy FASTA</span>
            </>
          )}
        </button>
      </div>

      {/* Body Content */}
      <div className="p-5 grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left: Lineage, Quantitative Readout & Pairwise Barcode Alignment */}
        <div className="xl:col-span-8 space-y-5">
          {/* Taxonomic Lineage Path */}
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">
              Taxonomic Lineage Path
            </p>
            <p className="text-xs font-mono text-slate-800 leading-relaxed">
              {cluster.lineage.join(' / ')}
            </p>
          </div>

          {/* Quantitative Sequence Metrics Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3.5 border-y border-slate-200">
            <div>
              <p className="text-[11px] text-slate-500">Reference Identity</p>
              <p
                className={`font-mono tabular-nums text-lg font-semibold mt-0.5 ${
                  cluster.status === 'Putative Novel'
                    ? 'text-amber-700'
                    : 'text-slate-900'
                }`}
              >
                {cluster.referenceIdentity.toFixed(1)}
                <span className="text-xs text-slate-400 ml-1">%</span>
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Abundance</p>
              <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 mt-0.5">
                {cluster.reads.toLocaleString()}
                <span className="text-xs text-slate-400 ml-1">
                  ({cluster.relativeAbundance.toFixed(2)}%)
                </span>
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">GC Content / Length</p>
              <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 mt-0.5">
                {cluster.gcContent.toFixed(1)}%
                <span className="text-xs text-slate-400 ml-1">
                  · {cluster.sequenceLength} bp
                </span>
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Mean Phred / Bitscore</p>
              <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 mt-0.5">
                Q{cluster.meanPhred.toFixed(1)}
                <span className="text-xs text-slate-400 ml-1">
                  · {cluster.bitscore}
                </span>
              </p>
            </div>
          </div>

          {/* Pairwise Nucleotide Barcode Alignment */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <p className="text-xs font-medium text-slate-700">
                Pairwise Barcode Alignment vs. Nearest Reference ({cluster.closestReference})
              </p>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {mismatches} substitutions in 64 bp window · Acc. {cluster.referenceAccession}
              </span>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 overflow-x-auto">
              <div className="font-mono text-[11px] leading-[1.65] whitespace-pre min-w-[560px]">
                <div className="text-slate-400 select-none">
                  {'Position  1         11        21        31        41        51        61'}
                </div>
                <div className="flex">
                  <span className="text-slate-500 w-[10ch] shrink-0">Query     </span>
                  <span>
                    {querySlice.split('').map((b, i) => (
                      <span
                        key={`q-${i}`}
                        className={
                          b !== refSlice[i]
                            ? 'bg-amber-200/80 text-slate-950 font-semibold'
                            : BASE_COLORS[b] ?? 'text-slate-800'
                        }
                      >
                        {b}
                      </span>
                    ))}
                  </span>
                </div>
                <div className="flex text-slate-400">
                  <span className="w-[10ch] shrink-0">Match     </span>
                  <span>{matchTrack.join('')}</span>
                </div>
                <div className="flex">
                  <span className="text-slate-500 w-[10ch] shrink-0">Reference </span>
                  <span className="text-slate-700">{refSlice}</span>
                </div>
              </div>
            </div>

            {cluster.noveltyNotes && (
              <p className="mt-3 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-3.5 py-2.5 leading-relaxed">
                <span className="font-semibold">Divergence Note: </span>
                {cluster.noveltyNotes}
              </p>
            )}
          </div>
        </div>

        {/* Right: Depth Distribution & Triage Workflow */}
        <div className="xl:col-span-4 flex flex-col justify-between space-y-5 xl:border-l xl:border-slate-200 xl:pl-6">
          <div>
            <p className="text-xs font-medium text-slate-700 mb-3">
              Vertical Water-Column Read Distribution
            </p>
            <div className="space-y-2.5">
              {stations.map((st, idx) => {
                const count = cluster.stationReads[idx] ?? 0;
                const pct = (count / maxStationRead) * 100;
                return (
                  <div key={st.stationId}>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-600">{st.label}</span>
                      <span className="font-mono tabular-nums text-slate-800">
                        {count.toLocaleString()}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-sm overflow-hidden">
                      <div
                        className={`h-full transition-all duration-200 ${
                          cluster.status === 'Putative Novel'
                            ? 'bg-amber-500'
                            : 'bg-sky-600'
                        }`}
                        style={{ width: `${Math.max(count > 0 ? 3 : 0, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <p className="text-xs font-medium text-slate-700 mb-2">
              Curatorial Triage Status
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {TRIAGE_OPTIONS.map((option) => {
                const active = cluster.triage === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onUpdateTriage(cluster.id, option)}
                    className={`px-2.5 py-2 text-xs font-medium rounded border text-left transition-colors cursor-pointer truncate ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
