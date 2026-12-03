import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Search } from 'lucide-react';
import { EvaluatedCluster } from '../types/edna';

interface TaxonomyTableProps {
  clusters: EvaluatedCluster[];
  selectedClusterId: string | null;
  onSelectCluster: (clusterId: string) => void;
  onExportTsv: () => void;
  onExportJson: () => void;
}

type SortKey =
  | 'id'
  | 'taxonName'
  | 'reads'
  | 'relativeAbundance'
  | 'referenceIdentity'
  | 'gcContent'
  | 'meanPhred';

export const TaxonomyTable: React.FC<TaxonomyTableProps> = ({
  clusters,
  selectedClusterId,
  onSelectCluster,
  onExportTsv,
  onExportJson,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('reads');
  const [sortAsc, setSortAsc] = useState(false);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === 'id' || key === 'taxonName');
    }
  };

  const sortedClusters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? clusters.filter(
          (c) =>
            c.taxonName.toLowerCase().includes(q) ||
            c.commonName.toLowerCase().includes(q) ||
            c.id.toLowerCase().includes(q) ||
            c.phylum.toLowerCase().includes(q) ||
            c.closestReference.toLowerCase().includes(q)
        )
      : clusters;

    return [...filtered].sort((a, b) => {
      const valA = a[sortKey];
      const valB = b[sortKey];
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortAsc ? valA - valB : valB - valA;
      }
      return sortAsc
        ? String(valA).localeCompare(String(valB))
        : String(valB).localeCompare(String(valA));
    });
  }, [clusters, searchQuery, sortKey, sortAsc]);

  return (
    <section id="clusters" className="py-12 border-b border-slate-200 bg-white">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-sky-700 mb-1">
              Taxonomic Inventory
            </p>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              Resolved OTU &amp; ASV Cluster Table
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Click any taxonomic cluster row to load its consensus barcode alignment into the workbench inspector.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search taxon, phylum, or OTU ID..."
                aria-label="Search taxonomic clusters"
                className="pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-md w-64 text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600 focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={onExportTsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Download TSV</span>
            </button>

            <button
              type="button"
              onClick={onExportJson}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>

        <div className="border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('id')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>Cluster ID</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => handleSort('taxonName')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer"
                    >
                      <span>Assigned Taxon / Clade</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">Phylum</th>
                  <th className="py-3 px-4 whitespace-nowrap">Classification</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('reads')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                    >
                      <span>Reads</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('relativeAbundance')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                    >
                      <span>Rel. Abund.</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('referenceIdentity')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                    >
                      <span>Ref. Identity</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => handleSort('gcContent')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 cursor-pointer ml-auto"
                    >
                      <span>GC %</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-3 px-4 whitespace-nowrap">Triage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {sortedClusters.length === 0 ? (
                  <tr>
                    <td
                      colSpan={9}
                      className="py-10 px-4 text-center text-xs text-slate-500"
                    >
                      No taxonomic clusters match your search query.
                    </td>
                  </tr>
                ) : (
                  sortedClusters.map((c) => {
                    const isSelected = c.id === selectedClusterId;
                    return (
                      <tr
                        key={c.id}
                        onClick={() => {
                          onSelectCluster(c.id);
                          document
                            .getElementById('cluster-inspector')
                            ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-sky-50/80'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                          {c.id}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900 leading-snug">
                            {c.taxonName}
                          </div>
                          <div className="text-xs text-slate-500">
                            {c.commonName} · Closest: {c.closestReference}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {c.phylum}
                        </td>
                        <td className="py-3 px-4 text-xs font-mono whitespace-nowrap">
                          {c.status === 'Putative Novel' ? (
                            <span className="text-amber-700 font-semibold">
                              ▲ Putative Novel
                            </span>
                          ) : c.status === 'Cryptic Variant' ? (
                            <span className="text-indigo-700 font-medium">
                              ◆ Cryptic Variant
                            </span>
                          ) : (
                            <span className="text-emerald-700">
                              ● Matched
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-900 whitespace-nowrap">
                          {c.reads.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                          {c.relativeAbundance.toFixed(2)}%
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono tabular-nums text-xs font-medium whitespace-nowrap ${
                            c.status === 'Putative Novel'
                              ? 'text-amber-700'
                              : 'text-slate-900'
                          }`}
                        >
                          {c.referenceIdentity.toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                          {c.gcContent.toFixed(1)}%
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {c.triage}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
};
