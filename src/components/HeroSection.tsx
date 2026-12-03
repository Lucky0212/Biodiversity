import React, { useState } from 'react';
import { ArrowDownRight, Upload, Waves } from 'lucide-react';
import { DiversityMetrics, EdnaDataset } from '../types/edna';

interface HeroSectionProps {
  dataset: EdnaDataset;
  metrics: DiversityMetrics;
  onOpenImport: () => void;
}

const HERO_IMAGE_SRC = '/src/assets/images/hero_marine_edna_1795090675416.jpg';

export const HeroSection: React.FC<HeroSectionProps> = ({
  dataset,
  metrics,
  onOpenImport,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      id="overview"
      className="bg-white border-b border-slate-200"
    >
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10 py-12 lg:py-16">
        {/* Two-column editorial split with items-stretch */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-between py-1">
            <div>
              <p className="text-sm font-medium text-sky-700 tracking-normal mb-4">
                Marine Genomics &amp; Coastal Metabarcoding
              </p>
              <h1
                className="font-display text-slate-900 font-semibold tracking-tight leading-[1.08] max-w-2xl"
                style={{
                  fontSize: 'clamp(2.25rem, 3.6vw, 3.35rem)',
                  textWrap: 'balance',
                }}
              >
                Identifying Taxonomy and Assessing Biodiversity from eDNA Datasets
              </h1>
              <p className="mt-6 text-base text-slate-600 leading-relaxed max-w-[64ch]">
                Coastal and marine water samples contain mixed genetic fragments shed by
                hundreds of co-occurring organisms. Thalassa clusters unlabeled environmental
                sequence reads in 4-mer ordination space, quantifies community alpha diversity,
                and automatically flags divergent lineages that may represent undocumented or
                novel marine species.
              </p>

              {/* Clean unboxed dataset metadata line */}
              <div className="mt-6 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 font-mono">
                <span>Active Survey: {dataset.title}</span>
                <span aria-hidden="true">·</span>
                <span>{dataset.markerLocus}</span>
                <span aria-hidden="true">·</span>
                <span>{dataset.coordinates}</span>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-4">
              <a
                href="#workbench"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                <span>Open Clustering Workbench</span>
                <ArrowDownRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onOpenImport}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 cursor-pointer"
              >
                <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Analyze Local FASTA / FASTQ</span>
              </button>
            </div>
          </div>

          {/* High-fidelity generated vessel filtration photography */}
          <div className="lg:col-span-6 relative rounded-lg overflow-hidden border border-slate-200 bg-slate-100 min-h-[300px] lg:min-h-[420px]">
            {!imgFailed ? (
              <img
                src={HERO_IMAGE_SRC}
                alt="Oceanographer operating a shipboard seawater filtration manifold collecting marine environmental DNA onto sterile membrane filters"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-center"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-100 to-sky-50 text-slate-600">
                <Waves className="w-10 h-10 text-sky-700 mb-3" aria-hidden="true" />
                <p className="font-display font-semibold text-slate-900">
                  Shipboard Marine eDNA Filtration
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  0.22 µm Sterivex membrane water column capture
                </p>
              </div>
            )}
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent px-5 py-4">
              <p className="text-xs font-mono text-slate-200 leading-relaxed">
                Field Protocol · {dataset.waterVolumeLiters.toFixed(1)} L seawater filtered via{' '}
                {dataset.filterPoreUm} µm membrane · {dataset.sequencingPlatform}
              </p>
            </div>
          </div>
        </div>

        {/* Full-width 4-column empirical KPI strip below hero split */}
        <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Filtered Amplicon Reads
            </p>
            <div className="mt-1.5 flex items-baseline">
              <span className="font-mono tabular-nums text-2xl lg:text-3xl font-semibold text-slate-900">
                {metrics.totalReads.toLocaleString()}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1.5">
                reads
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              Mean ref. identity {metrics.meanIdentity.toFixed(1)}%
            </p>
          </div>

          <div className="sm:border-l sm:border-slate-200 sm:pl-6">
            <p className="text-xs font-medium text-slate-500">
              Resolved Taxonomic Clusters
            </p>
            <div className="mt-1.5 flex items-baseline">
              <span className="font-mono tabular-nums text-2xl lg:text-3xl font-semibold text-slate-900">
                {metrics.observedRichness}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1.5">
                OTUs
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              Chao1 asymptote {metrics.chao1Richness.toFixed(1)} taxa
            </p>
          </div>

          <div className="lg:border-l lg:border-slate-200 lg:pl-6">
            <p className="text-xs font-medium text-slate-500">
              Flagged Putative Novel Taxa
            </p>
            <div className="mt-1.5 flex items-baseline">
              <span className="font-mono tabular-nums text-2xl lg:text-3xl font-semibold text-amber-700">
                {metrics.novelCount}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1.5">
                lineages
              </span>
            </div>
            <p className="mt-1 text-xs text-amber-700 font-mono tabular-nums">
              ▲ {metrics.novelReadShare.toFixed(2)}% of total read volume
            </p>
          </div>

          <div className="sm:border-l sm:border-slate-200 sm:pl-6">
            <p className="text-xs font-medium text-slate-500">
              Shannon-Wiener Diversity
            </p>
            <div className="mt-1.5 flex items-baseline">
              <span className="font-mono tabular-nums text-2xl lg:text-3xl font-semibold text-slate-900">
                {metrics.shannonIndex.toFixed(3)}
              </span>
              <span className="text-xs font-mono text-slate-500 ml-1.5">
                H&apos;
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
              Simpson (1−D) {metrics.simpsonIndex.toFixed(3)} · J&apos; {metrics.pielouEvenness.toFixed(2)}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
