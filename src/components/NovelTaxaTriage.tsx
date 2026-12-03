import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { EvaluatedCluster, TriageDecision } from '../types/edna';

interface NovelTaxaTriageProps {
  clusters: EvaluatedCluster[];
  noveltyCutoff: number;
  onInspectCluster: (clusterId: string) => void;
  onUpdateTriage: (clusterId: string, decision: TriageDecision) => void;
}

const TRIAGE_STATES: TriageDecision[] = [
  'Unreviewed',
  'Priority Follow-up',
  'Voucher Verified',
  'Flagged Artifact',
];

export const NovelTaxaTriage: React.FC<NovelTaxaTriageProps> = ({
  clusters,
  noveltyCutoff,
  onInspectCluster,
  onUpdateTriage,
}) => {
  const flaggedClusters = clusters.filter(
    (c) => c.status === 'Putative Novel' || c.status === 'Cryptic Variant'
  );

  return (
    <section id="novel-taxa" className="py-12 border-b border-slate-200 bg-slate-50">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-amber-700 mb-1">
              Undocumented Lineage Detection
            </p>
            <h2
              className="font-display text-2xl font-semibold text-slate-900"
              style={{ textWrap: 'balance' }}
            >
              Flagged Putative Novel &amp; Cryptic Marine Species
            </h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              Clusters falling below the {noveltyCutoff.toFixed(1)}% reference database
              identity threshold while maintaining high consensus Phred quality (Q &ge; 35)
              and cross-replicate read support are isolated for taxonomic voucher review.
            </p>
          </div>
          <div className="text-xs font-mono tabular-nums text-slate-600">
            {flaggedClusters.filter((c) => c.status === 'Putative Novel').length} putative novel ·{' '}
            {flaggedClusters.filter((c) => c.status === 'Cryptic Variant').length} cryptic variants
          </div>
        </div>

        {flaggedClusters.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
            <p className="font-display text-base font-semibold text-slate-900">
              No divergent clusters flagged at current threshold (&lt; {noveltyCutoff.toFixed(1)}%)
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Increase the Novelty Divergence Cutoff slider in the workbench above to screen closer cryptic sister lineages.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {flaggedClusters.map((cluster) => {
              const divergence = (100 - cluster.referenceIdentity).toFixed(1);
              const isNovel = cluster.status === 'Putative Novel';
              return (
                <article
                  key={cluster.id}
                  className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col justify-between"
                >
                  <div>
                    {/* Quiet unboxed metadata line */}
                    <div className="flex items-center justify-between gap-2 text-xs font-mono">
                      <span className="text-slate-500">
                        {cluster.id} · {cluster.phylum}
                      </span>
                      <span
                        className={
                          isNovel
                            ? 'text-amber-700 font-semibold'
                            : 'text-indigo-700 font-medium'
                        }
                      >
                        {isNovel ? '▲ Putative Novel' : '◆ Cryptic Variant'}
                      </span>
                    </div>

                    <h3 className="font-display text-base font-semibold text-slate-900 mt-2">
                      {cluster.taxonName}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {cluster.commonName}
                    </p>

                    {/* Quantitative divergence comparison */}
                    <div className="mt-4 pt-3.5 border-t border-slate-200 grid grid-cols-3 gap-3">
                      <div>
                        <p className="text-[11px] text-slate-500">Divergence</p>
                        <p className="font-mono tabular-nums text-sm font-semibold text-amber-700 mt-0.5">
                          +{divergence}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Reads</p>
                        <p className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5">
                          {cluster.reads.toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Consensus Q</p>
                        <p className="font-mono tabular-nums text-sm font-semibold text-slate-900 mt-0.5">
                          Q{cluster.meanPhred.toFixed(1)}
                        </p>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-slate-500 font-mono">
                      Sister ref: {cluster.closestReference} ({cluster.referenceIdentity.toFixed(1)}%)
                    </p>

                    {/* Compact DNA Barcode Fingerprint Strip */}
                    <div
                      className="mt-3 h-2.5 w-full flex rounded-[2px] overflow-hidden border border-slate-200"
                      aria-label="Visual nucleotide barcode fingerprint"
                    >
                      {cluster.consensusSeq.slice(0, 48).split('').map((base, idx) => {
                        const color =
                          base === 'A'
                            ? 'bg-emerald-500'
                            : base === 'T'
                              ? 'bg-rose-500'
                              : base === 'G'
                                ? 'bg-amber-500'
                                : 'bg-sky-600';
                        return <span key={idx} className={`flex-1 ${color}`} />;
                      })}
                    </div>

                    {cluster.noveltyNotes && (
                      <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                        {cluster.noveltyNotes}
                      </p>
                    )}
                  </div>

                  {/* Interactive Triage & Inspect Footer */}
                  <div className="mt-5 pt-3.5 border-t border-slate-200 flex items-center justify-between gap-3">
                    <select
                      aria-label={`Triage decision for ${cluster.taxonName}`}
                      value={cluster.triage}
                      onChange={(e) =>
                        onUpdateTriage(cluster.id, e.target.value as TriageDecision)
                      }
                      className="text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-sky-600 cursor-pointer"
                    >
                      {TRIAGE_STATES.map((state) => (
                        <option key={state} value={state}>
                          {state}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => {
                        onInspectCluster(cluster.id);
                        document
                          .getElementById('cluster-inspector')
                          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-900 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>Inspect Alignment</span>
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
