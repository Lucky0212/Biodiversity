import React, { useMemo, useState } from 'react';
import {
  DiversityMetrics,
  EvaluatedCluster,
  MarinePhylum,
  RarefactionPoint,
  StationProfile,
} from '../types/edna';

interface BiodiversityDashboardProps {
  clusters: EvaluatedCluster[];
  stations: StationProfile[];
  metrics: DiversityMetrics;
  rarefaction: RarefactionPoint[];
  onSelectCluster: (clusterId: string) => void;
}

export const BiodiversityDashboard: React.FC<BiodiversityDashboardProps> = ({
  clusters,
  stations,
  metrics,
  rarefaction,
  onSelectCluster,
}) => {
  const [hoveredRareIdx, setHoveredRareIdx] = useState<number | null>(null);
  const [hoveredCell, setHoveredCell] = useState<{
    taxon: string;
    station: string;
    reads: number;
    pct: number;
  } | null>(null);

  // Phylum relative abundance aggregation
  const phylumBreakdown = useMemo(() => {
    const totals = new Map<MarinePhylum, { reads: number; count: number }>();
    const grandTotal = clusters.reduce((s, c) => s + c.reads, 0) || 1;
    for (const c of clusters) {
      const prev = totals.get(c.phylum) ?? { reads: 0, count: 0 };
      totals.set(c.phylum, { reads: prev.reads + c.reads, count: prev.count + 1 });
    }
    return Array.from(totals.entries())
      .map(([phylum, info]) => ({
        phylum,
        reads: info.reads,
        count: info.count,
        share: (info.reads / grandTotal) * 100,
      }))
      .sort((a, b) => b.reads - a.reads);
  }, [clusters]);

  // Top 10 clusters for Depth-Zone Heatmap
  const heatmapClusters = useMemo(() => {
    return [...clusters].sort((a, b) => b.reads - a.reads).slice(0, 10);
  }, [clusters]);

  const maxHeatmapRead = useMemo(() => {
    let m = 1;
    for (const c of heatmapClusters) {
      for (const r of c.stationReads) {
        if (r > m) m = r;
      }
    }
    return m;
  }, [heatmapClusters]);

  // Rarefaction SVG Geometry
  const rW = 580;
  const rH = 290;
  const rPadL = 52;
  const rPadR = 24;
  const rPadT = 22;
  const rPadB = 42;
  const rPlotW = rW - rPadL - rPadR;
  const rPlotH = rH - rPadT - rPadB;

  const maxRareReads = Math.max(...rarefaction.map((p) => p.reads), 100);
  const maxRareRichness = Math.max(
    ...rarefaction.map((p) => p.chao1Upper),
    metrics.observedRichness + 2,
    5
  );

  const rx = (reads: number) => rPadL + (reads / maxRareReads) * rPlotW;
  const ry = (richness: number) =>
    rPadT + rPlotH - (richness / maxRareRichness) * rPlotH;

  const observedPath = rarefaction
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${rx(p.reads).toFixed(1)} ${ry(p.expectedRichness).toFixed(1)}`)
    .join(' ');

  const chaoPath = rarefaction
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${rx(p.reads).toFixed(1)} ${ry(p.chao1Upper).toFixed(1)}`)
    .join(' ');

  const activeRarePoint =
    hoveredRareIdx !== null ? rarefaction[hoveredRareIdx] ?? null : null;

  // Discrete Cyan-to-Amber Scientific Color Ramp for Heatmap
  const getHeatmapColor = (ratio: number) => {
    if (ratio <= 0.01) return '#f8fafc';
    if (ratio < 0.12) return '#e0f2fe';
    if (ratio < 0.28) return '#7dd3fc';
    if (ratio < 0.48) return '#0284c7';
    if (ratio < 0.72) return '#0369a1';
    if (ratio < 0.88) return '#0f4c81';
    return '#d97706'; // Peak abundance hotspot in calibrated telemetry amber
  };

  return (
    <section id="biodiversity" className="py-12 border-b border-slate-200 bg-white">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
        <div className="mb-8 max-w-2xl">
          <p className="text-xs font-medium text-sky-700 mb-1">
            Quantitative Ecology
          </p>
          <h2
            className="font-display text-2xl font-semibold text-slate-900"
            style={{ textWrap: 'balance' }}
          >
            Biodiversity &amp; Vertical Water-Column Assessment
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Ecological diversity indices, rarefaction saturation curves, and depth-stratified
            abundance matrices recalculated dynamically from the active OTU clustering thresholds.
          </p>
        </div>

        {/* 4 Alpha Diversity Metric Panels */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-medium text-slate-500">
              Shannon-Wiener Index
            </p>
            <div className="mt-2 flex items-baseline">
              <span className="font-mono tabular-nums text-2xl font-semibold text-slate-900">
                {metrics.shannonIndex.toFixed(3)}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1.5">H&apos;</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Entropy-weighted community richness and evenness
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-medium text-slate-500">
              Simpson&apos;s Diversity
            </p>
            <div className="mt-2 flex items-baseline">
              <span className="font-mono tabular-nums text-2xl font-semibold text-slate-900">
                {metrics.simpsonIndex.toFixed(3)}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1.5">1 − D</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Probability two random reads derive from distinct taxa
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-medium text-slate-500">
              Pielou&apos;s Evenness
            </p>
            <div className="mt-2 flex items-baseline">
              <span className="font-mono tabular-nums text-2xl font-semibold text-slate-900">
                {metrics.pielouEvenness.toFixed(3)}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1.5">J&apos;</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500">
              Normalized balance across observed taxonomic clusters
            </p>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-5">
            <p className="text-xs font-medium text-slate-500">
              Chao1 Asymptotic Richness
            </p>
            <div className="mt-2 flex items-baseline">
              <span className="font-mono tabular-nums text-2xl font-semibold text-slate-900">
                {metrics.chao1Richness.toFixed(1)}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1.5">
                est. taxa
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 font-mono tabular-nums">
              Sampling coverage{' '}
              {metrics.chao1Richness > 0
                ? ((metrics.observedRichness / metrics.chao1Richness) * 100).toFixed(1)
                : '0.0'}
              %
            </p>
          </div>
        </div>

        {/* Two Scientific Charts Side by Side */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Chart A: Rarefaction & Species Accumulation Curve */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Rarefaction &amp; Richness Accumulation Curve
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Expected OTU discovery vs. Chao1 upper bound across sequencing depth
                </p>
              </div>
              <div className="flex items-center gap-4 text-[11px] font-mono text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 bg-sky-700 inline-block" aria-hidden="true" />
                  Observed E(S)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-4 h-0.5 border-t border-dashed border-amber-600 inline-block" aria-hidden="true" />
                  Chao1 Est.
                </span>
              </div>
            </div>

            <div className="p-4 relative flex-1 flex flex-col justify-center">
              {rarefaction.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-12">
                  No read data available for rarefaction modeling.
                </p>
              ) : (
                <svg
                  viewBox={`0 0 ${rW} ${rH}`}
                  className="w-full h-auto block cursor-crosshair"
                  onMouseLeave={() => setHoveredRareIdx(null)}
                  role="img"
                  aria-label="Rarefaction curve plotting expected taxonomic richness against sequencing read depth"
                >
                  {/* Horizontal gridlines */}
                  {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                    const y = rPadT + rPlotH * (1 - f);
                    const val = maxRareRichness * f;
                    return (
                      <g key={f}>
                        <line
                          x1={rPadL}
                          y1={y}
                          x2={rW - rPadR}
                          y2={y}
                          stroke="#f1f5f9"
                          strokeWidth={1}
                        />
                        <text
                          x={rPadL - 8}
                          y={y + 3}
                          textAnchor="end"
                          fontSize={10}
                          fontFamily="IBM Plex Mono, monospace"
                          fill="#64748b"
                        >
                          {val.toFixed(0)}
                        </text>
                      </g>
                    );
                  })}

                  {/* X-axis ticks */}
                  {[0, 0.25, 0.5, 0.75, 1].map((f) => {
                    const x = rPadL + rPlotW * f;
                    const readVal = Math.round((maxRareReads * f) / 1000);
                    return (
                      <text
                        key={`x-${f}`}
                        x={x}
                        y={rH - 22}
                        textAnchor="middle"
                        fontSize={10}
                        fontFamily="IBM Plex Mono, monospace"
                        fill="#64748b"
                      >
                        {readVal}k
                      </text>
                    );
                  })}

                  {/* Plot Axes */}
                  <line
                    x1={rPadL}
                    y1={rPadT}
                    x2={rPadL}
                    y2={rPadT + rPlotH}
                    stroke="#cbd5e1"
                    strokeWidth={1}
                  />
                  <line
                    x1={rPadL}
                    y1={rPadT + rPlotH}
                    x2={rW - rPadR}
                    y2={rPadT + rPlotH}
                    stroke="#cbd5e1"
                    strokeWidth={1}
                  />

                  {/* Chao1 Dashed Curve */}
                  <path
                    d={chaoPath}
                    fill="none"
                    stroke="#d97706"
                    strokeWidth={1.75}
                    strokeDasharray="5 4"
                  />

                  {/* Observed Solid Curve */}
                  <path
                    d={observedPath}
                    fill="none"
                    stroke="#0369a1"
                    strokeWidth={2.25}
                  />

                  {/* Interactive Hover Columns */}
                  {rarefaction.map((pt, idx) => {
                    const px = rx(pt.reads);
                    const py = ry(pt.expectedRichness);
                    const isHovered = hoveredRareIdx === idx;
                    return (
                      <g key={idx}>
                        <rect
                          x={px - rPlotW / (rarefaction.length * 2)}
                          y={rPadT}
                          width={rPlotW / rarefaction.length}
                          height={rPlotH}
                          fill="transparent"
                          onMouseEnter={() => setHoveredRareIdx(idx)}
                        />
                        {isHovered && (
                          <>
                            <line
                              x1={px}
                              y1={rPadT}
                              x2={px}
                              y2={rPadT + rPlotH}
                              stroke="#94a3b8"
                              strokeWidth={1}
                              strokeDasharray="2 2"
                            />
                            <circle cx={px} cy={py} r={4.5} fill="#0369a1" stroke="#fff" strokeWidth={1.5} />
                            <circle
                              cx={px}
                              cy={ry(pt.chao1Upper)}
                              r={4}
                              fill="#d97706"
                              stroke="#fff"
                              strokeWidth={1.5}
                            />
                          </>
                        )}
                      </g>
                    );
                  })}

                  <text
                    x={rPadL + rPlotW / 2}
                    y={rH - 5}
                    textAnchor="middle"
                    fontSize={10.5}
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#475569"
                  >
                    Subsampled Sequencing Depth (reads)
                  </text>
                  <text
                    x={14}
                    y={rPadT + rPlotH / 2}
                    textAnchor="middle"
                    fontSize={10.5}
                    fontFamily="IBM Plex Mono, monospace"
                    fill="#475569"
                    transform={`rotate(-90, 14, ${rPadT + rPlotH / 2})`}
                  >
                    Taxonomic Clusters (OTUs)
                  </text>
                </svg>
              )}

              {/* Compact Monospace Readout Bar */}
              <div className="mt-2 px-3 py-2 bg-slate-50 border border-slate-200 rounded text-[11px] font-mono tabular-nums text-slate-700 flex flex-wrap items-center justify-between gap-2">
                {activeRarePoint ? (
                  <>
                    <span>Depth: {activeRarePoint.reads.toLocaleString()} reads</span>
                    <span>
                      E(S): {activeRarePoint.expectedRichness.toFixed(1)} · Chao1:{' '}
                      {activeRarePoint.chao1Upper.toFixed(1)}
                    </span>
                  </>
                ) : (
                  <span>Hover across the rarefaction curve to inspect subsampled richness estimates.</span>
                )}
              </div>
            </div>
          </div>

          {/* Chart B: Depth-Zone Genomic Abundance Heatmap */}
          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Depth-Stratified Abundance Matrix
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Top taxonomic clusters across sampling stations (1 px cell grid)
                </p>
              </div>
              {/* Monochromatic Cyan-to-Amber Legend */}
              <div className="flex items-center gap-1.5 text-[10px] font-mono text-slate-500">
                <span>0</span>
                <div className="flex items-center gap-[1px]">
                  {['#f8fafc', '#e0f2fe', '#7dd3fc', '#0284c7', '#0369a1', '#0f4c81', '#d97706'].map(
                    (hex) => (
                      <span
                        key={hex}
                        className="w-3 h-2.5 border border-slate-200/70 inline-block"
                        style={{ backgroundColor: hex }}
                      />
                    )
                  )}
                </div>
                <span>{maxHeatmapRead.toLocaleString()}</span>
              </div>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between">
              <div className="overflow-x-auto">
                <div className="min-w-[460px]">
                  {/* Station Column Headers */}
                  <div className="grid grid-cols-12 gap-1 mb-2 items-end">
                    <div className="col-span-5 text-[11px] font-mono text-slate-500">
                      Taxon / Clade
                    </div>
                    <div className="col-span-7 grid grid-cols-4 gap-1">
                      {stations.map((st) => (
                        <div
                          key={st.stationId}
                          className="text-center text-[10px] font-mono text-slate-600 leading-tight"
                        >
                          <div className="font-medium text-slate-800">{st.label}</div>
                          <div className="text-slate-400">{st.tempCelsius}°C</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Discrete Heatmap Rows */}
                  <div className="space-y-1">
                    {heatmapClusters.map((c) => (
                      <div
                        key={c.id}
                        className="grid grid-cols-12 gap-1 items-center"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectCluster(c.id)}
                          className="col-span-5 text-left text-xs text-slate-700 hover:text-sky-700 truncate pr-2 cursor-pointer"
                          title={c.taxonName}
                        >
                          <span className="font-mono text-[10px] text-slate-400 mr-1.5">
                            {c.id}
                          </span>
                          <span className={c.status === 'Putative Novel' ? 'font-medium text-amber-800' : ''}>
                            {c.taxonName}
                          </span>
                        </button>
                        <div className="col-span-7 grid grid-cols-4 gap-[2px]">
                          {stations.map((st, sIdx) => {
                            const reads = c.stationReads[sIdx] ?? 0;
                            const ratio = reads / maxHeatmapRead;
                            const pctOfTaxon = c.reads > 0 ? (reads / c.reads) * 100 : 0;
                            return (
                              <button
                                key={`${c.id}-${st.stationId}`}
                                type="button"
                                onClick={() => onSelectCluster(c.id)}
                                onMouseEnter={() =>
                                  setHoveredCell({
                                    taxon: c.taxonName,
                                    station: st.label,
                                    reads,
                                    pct: pctOfTaxon,
                                  })
                                }
                                onMouseLeave={() => setHoveredCell(null)}
                                aria-label={`${c.taxonName} at ${st.label}: ${reads} reads`}
                                className="h-6 rounded-[2px] border border-slate-200/70 transition-opacity hover:opacity-85 cursor-pointer"
                                style={{ backgroundColor: getHeatmapColor(ratio) }}
                              />
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-4 px-3 py-2 bg-slate-50 border border-slate-200 rounded text-[11px] font-mono tabular-nums text-slate-700">
                {hoveredCell ? (
                  <span>
                    {hoveredCell.taxon} · {hoveredCell.station}:{' '}
                    <strong>{hoveredCell.reads.toLocaleString()} reads</strong> (
                    {hoveredCell.pct.toFixed(1)}% of taxon total)
                  </span>
                ) : (
                  <span>Hover or click any depth cell to inspect station read distribution.</span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Phylum Relative Composition Strip */}
        <div className="mt-6 bg-slate-50 border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="font-display text-sm font-semibold text-slate-900">
              Taxonomic Phylum Composition
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {phylumBreakdown.length} phyla represented across {metrics.totalReads.toLocaleString()} reads
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {phylumBreakdown.map((item) => (
              <div key={item.phylum} className="bg-white border border-slate-200 rounded-md p-3.5">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-900 truncate pr-2">
                    {item.phylum}
                  </span>
                  <span className="font-mono tabular-nums text-slate-700 shrink-0">
                    {item.share.toFixed(1)}%
                  </span>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-sm overflow-hidden">
                  <div
                    className={`h-full ${
                      item.phylum === 'Unclassified Eukaryota'
                        ? 'bg-amber-500'
                        : 'bg-sky-700'
                    }`}
                    style={{ width: `${Math.max(2, item.share)}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] font-mono tabular-nums text-slate-500">
                  {item.count} {item.count === 1 ? 'cluster' : 'clusters'} · {item.reads.toLocaleString()} reads
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
