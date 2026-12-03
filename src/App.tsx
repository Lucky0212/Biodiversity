/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import { EDNA_DATASETS } from './data/ednaDatasets';
import {
  ClusteringParams,
  TaxonCluster,
  TriageDecision,
} from './types/edna';
import {
  computeDiversityMetrics,
  computeRarefactionCurve,
  evaluateClusters,
  exportAnalysisJson,
  exportTaxonomicTsv,
  parseFastaOrFastq,
} from './utils/bioinformatics';
import { TopNav } from './components/TopNav';
import { HeroSection } from './components/HeroSection';
import { ClusteringWorkbench } from './components/ClusteringWorkbench';
import { TaxonomyTable } from './components/TaxonomyTable';
import { NovelTaxaTriage } from './components/NovelTaxaTriage';
import { BiodiversityDashboard } from './components/BiodiversityDashboard';
import { PipelineMethodology } from './components/PipelineMethodology';
import { SequenceUploadModal } from './components/SequenceUploadModal';

const DEFAULT_PARAMS: ClusteringParams = {
  identityThreshold: 97.0,
  noveltyCutoff: 90.0,
  minReads: 0,
  phylumFilter: 'All',
  statusFilter: 'All',
};

export default function App() {
  const [activeDatasetId, setActiveDatasetId] = useState<string>(EDNA_DATASETS[0].id);
  const [params, setParams] = useState<ClusteringParams>(DEFAULT_PARAMS);
  const [triageMap, setTriageMap] = useState<Record<string, TriageDecision>>({
    'OTU-007': 'Priority Follow-up',
    'OTU-016': 'Priority Follow-up',
    'CR-005': 'Priority Follow-up',
  });
  const [importedByDataset, setImportedByDataset] = useState<
    Record<string, TaxonCluster[]>
  >({});
  const [selectedClusterId, setSelectedClusterId] = useState<string | null>('OTU-007');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);

  const activeDataset = useMemo(
    () => EDNA_DATASETS.find((d) => d.id === activeDatasetId) ?? EDNA_DATASETS[0],
    [activeDatasetId]
  );

  const importedForActive = importedByDataset[activeDataset.id] ?? [];

  const combinedRawClusters = useMemo(
    () => [...importedForActive, ...activeDataset.clusters],
    [importedForActive, activeDataset.clusters]
  );

  const evaluatedClusters = useMemo(
    () => evaluateClusters(combinedRawClusters, params, triageMap),
    [combinedRawClusters, params, triageMap]
  );

  const diversityMetrics = useMemo(
    () => computeDiversityMetrics(evaluatedClusters),
    [evaluatedClusters]
  );

  const rarefactionPoints = useMemo(
    () => computeRarefactionCurve(evaluatedClusters),
    [evaluatedClusters]
  );

  const selectedCluster = useMemo(() => {
    if (evaluatedClusters.length === 0) return null;
    return (
      evaluatedClusters.find((c) => c.id === selectedClusterId) ??
      evaluatedClusters.find((c) => c.status === 'Putative Novel') ??
      evaluatedClusters[0]
    );
  }, [evaluatedClusters, selectedClusterId]);

  const handleSelectDataset = (datasetId: string) => {
    setActiveDatasetId(datasetId);
    const target = EDNA_DATASETS.find((d) => d.id === datasetId);
    if (target) {
      const firstNovel = target.clusters.find(
        (c) => c.referenceIdentity < params.noveltyCutoff
      );
      setSelectedClusterId(firstNovel?.id ?? target.clusters[0]?.id ?? null);
    }
  };

  const handleUpdateParams = (next: Partial<ClusteringParams>) => {
    setParams((prev) => ({ ...prev, ...next }));
  };

  const handleResetParams = () => {
    setParams(DEFAULT_PARAMS);
  };

  const handleUpdateTriage = (clusterId: string, decision: TriageDecision) => {
    setTriageMap((prev) => ({ ...prev, [clusterId]: decision }));
  };

  const handleImportSequences = (rawText: string): number => {
    const parsed = parseFastaOrFastq(rawText, activeDataset);
    if (parsed.length === 0) return 0;

    setImportedByDataset((prev) => ({
      ...prev,
      [activeDataset.id]: [...parsed, ...(prev[activeDataset.id] ?? [])],
    }));

    // Select the first imported sequence so user sees immediate barcode alignment
    setSelectedClusterId(parsed[0].id);
    setParams((prev) => ({
      ...prev,
      phylumFilter: 'All',
      statusFilter: 'All',
      minReads: 0,
    }));
    return parsed.length;
  };

  const handleClearImported = () => {
    setImportedByDataset((prev) => ({
      ...prev,
      [activeDataset.id]: [],
    }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopNav onOpenImport={() => setIsImportModalOpen(true)} />

      <main className="flex-1">
        <HeroSection
          dataset={activeDataset}
          metrics={diversityMetrics}
          onOpenImport={() => setIsImportModalOpen(true)}
        />

        <ClusteringWorkbench
          datasets={EDNA_DATASETS}
          activeDataset={activeDataset}
          onSelectDataset={handleSelectDataset}
          params={params}
          onUpdateParams={handleUpdateParams}
          onResetParams={handleResetParams}
          evaluatedClusters={evaluatedClusters}
          selectedCluster={selectedCluster}
          onSelectCluster={setSelectedClusterId}
          onUpdateTriage={handleUpdateTriage}
          onOpenImport={() => setIsImportModalOpen(true)}
          onExportTsv={() => exportTaxonomicTsv(activeDataset, evaluatedClusters)}
          importedCount={importedForActive.length}
          onClearImported={handleClearImported}
        />

        <TaxonomyTable
          clusters={evaluatedClusters}
          selectedClusterId={selectedCluster?.id ?? null}
          onSelectCluster={setSelectedClusterId}
          onExportTsv={() => exportTaxonomicTsv(activeDataset, evaluatedClusters)}
          onExportJson={() =>
            exportAnalysisJson(activeDataset, evaluatedClusters, diversityMetrics)
          }
        />

        <NovelTaxaTriage
          clusters={evaluatedClusters}
          noveltyCutoff={params.noveltyCutoff}
          onInspectCluster={setSelectedClusterId}
          onUpdateTriage={handleUpdateTriage}
        />

        <BiodiversityDashboard
          clusters={evaluatedClusters}
          stations={activeDataset.stations}
          metrics={diversityMetrics}
          rarefaction={rarefactionPoints}
          onSelectCluster={(id) => {
            setSelectedClusterId(id);
            document
              .getElementById('cluster-inspector')
              ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }}
        />

        <PipelineMethodology />
      </main>

      {/* Quiet editorial footer */}
      <footer className="bg-white py-10">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            <p className="font-display font-semibold text-sm text-slate-900">
              Thalassa eDNA
            </p>
            <p className="mt-1">
              Marine environmental DNA taxonomic clustering and coastal biodiversity assessment interface.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6">
            <a href="#overview" className="hover:text-slate-900 transition-colors">
              Overview
            </a>
            <a href="#workbench" className="hover:text-slate-900 transition-colors">
              Workbench
            </a>
            <a href="#clusters" className="hover:text-slate-900 transition-colors">
              Taxonomic Table
            </a>
            <a href="#novel-taxa" className="hover:text-slate-900 transition-colors">
              Novel Taxa
            </a>
            <a href="#biodiversity" className="hover:text-slate-900 transition-colors">
              Biodiversity
            </a>
          </div>
        </div>
      </footer>

      <SequenceUploadModal
        isOpen={isImportModalOpen}
        datasetTitle={activeDataset.title}
        onClose={() => setIsImportModalOpen(false)}
        onImportSequences={handleImportSequences}
      />
    </div>
  );
}
