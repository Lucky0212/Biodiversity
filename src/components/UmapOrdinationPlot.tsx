import React, { useMemo, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Layers, Grid3X3 } from 'lucide-react';
import { EvaluatedCluster, MarinePhylum } from '../types/edna';

interface UmapOrdinationPlotProps {
  clusters: EvaluatedCluster[];
  selectedClusterId: string | null;
  onSelectCluster: (clusterId: string) => void;
  noveltyCutoff: number;
}

const PHYLUM_HULL_COLORS: Record<MarinePhylum, string> = {
  Chordata: '#0284c7',
  Arthropoda: '#0891b2',
  Cnidaria: '#4f46e5',
  Mollusca: '#0d9488',
  Ochrophyta: '#15803d',
  Dinophyceae: '#7c3aed',
  Echinodermata: '#475569',
  Annelida: '#b45309',
  'Unclassified Eukaryota': '#d97706',
};

export const UmapOrdinationPlot: React.FC<UmapOrdinationPlotProps> = ({
  clusters,
  selectedClusterId,
  onSelectCluster,
  noveltyCutoff,
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [zoom, setZoom] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [showHulls, setShowHulls] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number } | null>(null);

  const width = 820;
  const height = 470;
  const padLeft = 54;
  const padRight = 28;
  const padTop = 28;
  const padBottom = 44;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  // Domain bounds scaled by zoom around center (0, 0)
  const domainHalf = 10.5 / zoom;

  const toScreenX = (x: number) =>
    padLeft + ((x + domainHalf) / (2 * domainHalf)) * plotW;
  const toScreenY = (y: number) =>
    padTop + ((domainHalf - y) / (2 * domainHalf)) * plotH;

  const fromScreen = (sx: number, sy: number) => ({
    x: ((sx - padLeft) / plotW) * (2 * domainHalf) - domainHalf,
    y: domainHalf - ((sy - padTop) / plotH) * (2 * domainHalf),
  });

  // Compute phylum cluster groupings for subtle convex-style bounding ellipses
  const phylumGroups = useMemo(() => {
    const map = new Map<MarinePhylum, EvaluatedCluster[]>();
    for (const c of clusters) {
      const list = map.get(c.phylum) ?? [];
      list.push(c);
      map.set(c.phylum, list);
    }
    return Array.from(map.entries())
      .filter(([, list]) => list.length >= 2)
      .map(([phylum, list]) => {
        const cx = list.reduce((s, i) => s + i.umapX, 0) / list.length;
        const cy = list.reduce((s, i) => s + i.umapY, 0) / list.length;
        const maxDx = Math.max(...list.map((i) => Math.abs(i.umapX - cx)), 0.9);
        const maxDy = Math.max(...list.map((i) => Math.abs(i.umapY - cy)), 0.9);
        return {
          phylum,
          cx,
          cy,
          rx: maxDx + 0.85,
          ry: maxDy + 0.85,
          color: PHYLUM_HULL_COLORS[phylum],
        };
      });
  }, [clusters]);

  const hoveredCluster = useMemo(
    () => clusters.find((c) => c.id === hoveredId) ?? null,
    [clusters, hoveredId]
  );

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect) return;
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    const sx = (e.clientX - rect.left) * scaleX;
    const sy = (e.clientY - rect.top) * scaleY;
    if (
      sx >= padLeft &&
      sx <= width - padRight &&
      sy >= padTop &&
      sy <= height - padBottom
    ) {
      setCursorCoords(fromScreen(sx, sy));
    } else {
      setCursorCoords(null);
    }
  };

  const ticks = [-8, -4, 0, 4, 8];

  const getRadius = (reads: number) => {
    // Logarithmic scaling so high-read taxa don't obscure rare novel taxa
    return Math.max(5.5, Math.min(16, 2.2 + Math.log10(Math.max(10, reads)) * 3.1));
  };

  return (
    <div className="bg-white border border-slate-200 rounded-lg overflow-hidden flex flex-col">
      {/* Stage Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-slate-900">
            4-mer Sequence Space Ordination (UMAP Projection)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
            {clusters.length} active clusters · Novelty cutoff &lt; {noveltyCutoff.toFixed(1)}% ref. identity · Node area scaled by log₁₀(reads)
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowHulls((v) => !v)}
            aria-pressed={showHulls}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
              showHulls
                ? 'bg-sky-50 text-sky-800 border-sky-200'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Layers className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clade Envelopes</span>
          </button>
          <button
            type="button"
            onClick={() => setShowGrid((v) => !v)}
            aria-pressed={showGrid}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer whitespace-nowrap ${
              showGrid
                ? 'bg-slate-100 text-slate-800 border-slate-300'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Grid3X3 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Grid</span>
          </button>
          <div className="h-4 w-px bg-slate-200 mx-1" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.25).toFixed(2))))}
            aria-label="Zoom in ordination plot"
            className="p-1.5 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded transition-colors cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.25).toFixed(2))))}
            aria-label="Zoom out ordination plot"
            className="p-1.5 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded transition-colors cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label="Reset ordination zoom"
            className="p-1.5 text-slate-600 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main SVG Canvas Stage */}
      <div className="relative bg-white">
        {clusters.length === 0 ? (
          <div className="h-[420px] flex flex-col items-center justify-center text-center px-6">
            <p className="font-display font-semibold text-slate-800">
              No taxonomic clusters match current filters
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              Lower the minimum read depth threshold or reset the phylum and status filters to restore clusters.
            </p>
          </div>
        ) : (
          <svg
            ref={svgRef}
            viewBox={`0 0 ${width} ${height}`}
            onMouseMove={handleMouseMove}
            onMouseLeave={() => {
              setCursorCoords(null);
              setHoveredId(null);
            }}
            className="w-full h-auto block cursor-crosshair select-none"
            role="img"
            aria-label="2D UMAP sequence space ordination scatter plot showing taxonomic clusters and putative novel marine lineages"
          >
            <defs>
              <clipPath id="umap-plot-clip">
                <rect x={padLeft} y={padTop} width={plotW} height={plotH} />
              </clipPath>
            </defs>

            {/* Plot frame */}
            <rect
              x={padLeft}
              y={padTop}
              width={plotW}
              height={plotH}
              fill="#fcfdfe"
              stroke="#e2e8f0"
              strokeWidth={1}
            />

            {/* Coordinate Gridlines */}
            {showGrid && (
              <g clipPath="url(#umap-plot-clip)">
                {ticks.map((t) => {
                  const gx = toScreenX(t);
                  const gy = toScreenY(t);
                  return (
                    <React.Fragment key={t}>
                      <line
                        x1={gx}
                        y1={padTop}
                        x2={gx}
                        y2={padTop + plotH}
                        stroke={t === 0 ? '#cbd5e1' : '#f1f5f9'}
                        strokeWidth={t === 0 ? 1 : 1}
                        strokeDasharray={t === 0 ? '4 4' : undefined}
                      />
                      <line
                        x1={padLeft}
                        y1={gy}
                        x2={padLeft + plotW}
                        y2={gy}
                        stroke={t === 0 ? '#cbd5e1' : '#f1f5f9'}
                        strokeWidth={t === 0 ? 1 : 1}
                        strokeDasharray={t === 0 ? '4 4' : undefined}
                      />
                    </React.Fragment>
                  );
                })}
              </g>
            )}

            {/* Phylum Envelopes */}
            {showHulls && (
              <g clipPath="url(#umap-plot-clip)">
                {phylumGroups.map((g) => {
                  const sx = toScreenX(g.cx);
                  const sy = toScreenY(g.cy);
                  const rxPx = (g.rx / (2 * domainHalf)) * plotW;
                  const ryPx = (g.ry / (2 * domainHalf)) * plotH;
                  return (
                    <g key={g.phylum}>
                      <ellipse
                        cx={sx}
                        cy={sy}
                        rx={rxPx}
                        ry={ryPx}
                        fill={g.color}
                        fillOpacity={0.045}
                        stroke={g.color}
                        strokeOpacity={0.25}
                        strokeWidth={1}
                        strokeDasharray="3 3"
                      />
                      <text
                        x={sx}
                        y={sy - ryPx + 13}
                        textAnchor="middle"
                        fontSize={10}
                        fontFamily="IBM Plex Mono, monospace"
                        fill={g.color}
                        fillOpacity={0.78}
                      >
                        {g.phylum}
                      </text>
                    </g>
                  );
                })}
              </g>
            )}

            {/* Live Hairline Crosshair */}
            {cursorCoords && (
              <g clipPath="url(#umap-plot-clip)" pointerEvents="none">
                <line
                  x1={toScreenX(cursorCoords.x)}
                  y1={padTop}
                  x2={toScreenX(cursorCoords.x)}
                  y2={padTop + plotH}
                  stroke="#94a3b8"
                  strokeWidth={0.75}
                  strokeDasharray="2 3"
                />
                <line
                  x1={padLeft}
                  y1={toScreenY(cursorCoords.y)}
                  x2={padLeft + plotW}
                  y2={toScreenY(cursorCoords.y)}
                  stroke="#94a3b8"
                  strokeWidth={0.75}
                  strokeDasharray="2 3"
                />
              </g>
            )}

            {/* Cluster Nodes — distinct geometry + color encoding (no hue-only signaling) */}
            <g clipPath="url(#umap-plot-clip)">
              {clusters.map((cluster) => {
                const cx = toScreenX(cluster.umapX);
                const cy = toScreenY(cluster.umapY);
                const r = getRadius(cluster.reads);
                const isSelected = cluster.id === selectedClusterId;
                const isHovered = cluster.id === hoveredId;

                const isNovel = cluster.status === 'Putative Novel';
                const isCryptic = cluster.status === 'Cryptic Variant';

                return (
                  <g
                    key={cluster.id}
                    transform={`translate(${cx}, ${cy})`}
                    onClick={() => onSelectCluster(cluster.id)}
                    onMouseEnter={() => setHoveredId(cluster.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    className="cursor-pointer"
                  >
                    {/* Selection focus halo */}
                    {isSelected && (
                      <circle
                        r={r + 6}
                        fill="none"
                        stroke={isNovel ? '#b45309' : '#0284c7'}
                        strokeWidth={1.75}
                      />
                    )}

                    {/* Geometry by taxonomic status */}
                    {isNovel ? (
                      <>
                        {/* Rotated Diamond for Putative Novel Taxa */}
                        <polygon
                          points={`0,${-(r + 2)} ${r + 2},0 0,${r + 2} ${-(r + 2)},0`}
                          fill="#f59e0b"
                          fillOpacity={isSelected || isHovered ? 0.95 : 0.82}
                          stroke="#92400e"
                          strokeWidth={isSelected || isHovered ? 2 : 1.25}
                        />
                        <text
                          x={r + 6}
                          y={3}
                          fontSize={10}
                          fontWeight={600}
                          fontFamily="IBM Plex Mono, monospace"
                          fill="#92400e"
                        >
                          {cluster.id}
                        </text>
                      </>
                    ) : isCryptic ? (
                      <>
                        {/* Square for Cryptic Variants */}
                        <rect
                          x={-r * 0.85}
                          y={-r * 0.85}
                          width={r * 1.7}
                          height={r * 1.7}
                          rx={1.5}
                          fill="#6366f1"
                          fillOpacity={isSelected || isHovered ? 0.92 : 0.78}
                          stroke="#3730a3"
                          strokeWidth={isSelected || isHovered ? 1.8 : 1.1}
                        />
                      </>
                    ) : (
                      <>
                        {/* Circle for Reference-Matched Taxa */}
                        <circle
                          r={r}
                          fill={cluster.isUserUploaded ? '#0d9488' : '#0284c7'}
                          fillOpacity={isSelected || isHovered ? 0.92 : 0.72}
                          stroke={cluster.isUserUploaded ? '#115e59' : '#075985'}
                          strokeWidth={isSelected || isHovered ? 1.8 : 1.1}
                        />
                      </>
                    )}
                  </g>
                );
              })}
            </g>

            {/* Axes Ticks & Labels */}
            {ticks.map((t) => {
              const tx = toScreenX(t);
              const ty = toScreenY(t);
              return (
                <React.Fragment key={`axis-${t}`}>
                  {tx >= padLeft && tx <= width - padRight && (
                    <text
                      x={tx}
                      y={height - 22}
                      textAnchor="middle"
                      fontSize={10}
                      fontFamily="IBM Plex Mono, monospace"
                      fill="#64748b"
                    >
                      {t.toFixed(1)}
                    </text>
                  )}
                  {ty >= padTop && ty <= height - padBottom && (
                    <text
                      x={padLeft - 8}
                      y={ty + 3}
                      textAnchor="end"
                      fontSize={10}
                      fontFamily="IBM Plex Mono, monospace"
                      fill="#64748b"
                    >
                      {t.toFixed(1)}
                    </text>
                  )}
                </React.Fragment>
              );
            })}

            <text
              x={padLeft + plotW / 2}
              y={height - 6}
              textAnchor="middle"
              fontSize={11}
              fontFamily="IBM Plex Mono, monospace"
              fill="#475569"
            >
              UMAP-1 (4-mer compositional axis)
            </text>
            <text
              x={14}
              y={padTop + plotH / 2}
              textAnchor="middle"
              fontSize={11}
              fontFamily="IBM Plex Mono, monospace"
              fill="#475569"
              transform={`rotate(-90, 14, ${padTop + plotH / 2})`}
            >
              UMAP-2 (sequence divergence axis)
            </text>
          </svg>
        )}

        {/* Live Coordinate HUD (Top-Right inside canvas) */}
        <div className="pointer-events-none absolute top-3 right-4 bg-white/95 border border-slate-200 rounded px-2.5 py-1 text-[11px] font-mono tabular-nums text-slate-600">
          {cursorCoords
            ? `UMAP-1: ${cursorCoords.x.toFixed(2)}  UMAP-2: ${cursorCoords.y.toFixed(2)}`
            : `Zoom: ${zoom.toFixed(2)}× · Click any node to inspect`}
        </div>

        {/* Hover Cluster Callout HUD */}
        {hoveredCluster && (
          <div className="pointer-events-none absolute bottom-12 left-16 bg-slate-900 text-white rounded-md px-3.5 py-2.5 max-w-xs border border-slate-700">
            <div className="flex items-center justify-between gap-4 text-[11px] font-mono text-slate-300">
              <span>{hoveredCluster.id}</span>
              <span>
                {hoveredCluster.status === 'Putative Novel'
                  ? '▲ Putative Novel'
                  : hoveredCluster.status === 'Cryptic Variant'
                    ? '◆ Cryptic Variant'
                    : '● Reference Match'}
              </span>
            </div>
            <p className="text-xs font-semibold mt-0.5 text-white">
              {hoveredCluster.taxonName}
            </p>
            <div className="mt-1.5 flex items-center gap-3 text-[11px] font-mono tabular-nums text-slate-300">
              <span>{hoveredCluster.reads.toLocaleString()} reads</span>
              <span>·</span>
              <span>{hoveredCluster.referenceIdentity.toFixed(1)}% id</span>
              <span>·</span>
              <span>GC {hoveredCluster.gcContent.toFixed(1)}%</span>
            </div>
          </div>
        )}
      </div>

      {/* Explicit Shape + Color Legend Footer */}
      <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-5">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-sky-600 border border-sky-900" aria-hidden="true" />
            <span>Reference Match (Circle)</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 rounded-[1px] bg-indigo-500 border border-indigo-900" aria-hidden="true" />
            <span>Cryptic Variant (Square)</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium text-amber-800">
            <span className="inline-block w-2.5 h-2.5 rotate-45 bg-amber-500 border border-amber-900" aria-hidden="true" />
            <span>Putative Novel Lineage (Diamond)</span>
          </span>
        </div>
        <span className="font-mono text-[11px] text-slate-500">
          Hover for metrics · Click to open barcode alignment
        </span>
      </div>
    </div>
  );
};
