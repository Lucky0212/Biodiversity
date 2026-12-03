import React, { useState } from 'react';
import { Dna, Compass } from 'lucide-react';

const FLOWCELL_IMAGE = '/src/assets/images/sequencing_flowcell_1795090750873.jpg';
const REEF_IMAGE = '/src/assets/images/coastal_sampling_reef_1795090707193.jpg';

const PIPELINE_STEPS = [
  {
    index: '01.',
    title: 'Coastal Filtration & Amplicon Sequencing',
    body: 'Seawater collected across depth strata is vacuum-filtered through 0.22–0.45 µm sterile membranes to capture cellular and extracellular DNA. Universal primers (18S rRNA, COI mtDNA, or 12S MiFish) amplify mixed taxonomic barcodes across the community.',
  },
  {
    index: '02.',
    title: 'Quality Denoising & Chimera Screening',
    body: 'Paired-end reads are trimmed, merged, and screened for PCR chimeras and low-Phred base calls before dereplication. Low-count noise filters prevent sequencing errors from inflating rare species richness.',
  },
  {
    index: '03.',
    title: 'Unsupervised k-mer Vector Clustering',
    body: 'Unlabeled sequence reads are encoded into normalized 4-mer oligonucleotide frequency vectors and projected via UMAP ordination. Identity-threshold clustering groups co-occurring amplicons into Operational Taxonomic Units (OTUs) without requiring prior reference labels.',
  },
  {
    index: '04.',
    title: 'Reference Alignment & Novelty Flagging',
    body: 'Cluster consensus barcodes are aligned against curated marine reference databases (NCBI, BOLD, PR2). Cohesive, high-Phred clusters whose nearest reference identity falls below the configurable divergence cutoff are automatically flagged as putative novel or undocumented lineages.',
  },
];

export const PipelineMethodology: React.FC = () => {
  const [flowcellFailed, setFlowcellFailed] = useState(false);
  const [reefFailed, setReefFailed] = useState(false);

  return (
    <section className="py-14 bg-slate-50 border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-6 lg:px-10">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium text-sky-700 mb-1">
            Analytical Methodology
          </p>
          <h2
            className="font-display text-2xl font-semibold text-slate-900"
            style={{ textWrap: 'balance' }}
          >
            From Mixed Coastal Seawater to Verified Taxonomic Discovery
          </h2>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Because reference libraries cover only a fraction of marine eukaryotic diversity,
            reference-free k-mer clustering paired with divergence anomaly detection ensures
            undocumented clades are preserved rather than discarded as unclassified noise.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* 4-step editorial workflow list */}
          <div className="lg:col-span-7 divide-y divide-slate-200 border-y border-slate-200 bg-white rounded-lg px-6">
            {PIPELINE_STEPS.map((step) => (
              <div key={step.index} className="py-5 grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-2 font-mono text-sm font-semibold text-sky-700">
                  {step.index}
                </div>
                <div className="sm:col-span-10">
                  <h3 className="font-display text-base font-semibold text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    {step.body}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Two curated scientific documentary plates */}
          <div className="lg:col-span-5 space-y-6">
            <figure className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                {!flowcellFailed ? (
                  <img
                    src={FLOWCELL_IMAGE}
                    alt="DNA sequencing flow cell alongside marine environmental DNA extract microcentrifuge tubes on a stainless steel bench"
                    referrerPolicy="no-referrer"
                    onError={() => setFlowcellFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-600 bg-slate-100">
                    <Dna className="w-8 h-8 text-sky-700 mb-2" aria-hidden="true" />
                    <span className="text-xs font-medium">High-Throughput Flow Cell Library</span>
                  </div>
                )}
              </div>
              <figcaption className="px-4 py-3 text-xs text-slate-600 border-t border-slate-200">
                <span className="font-medium text-slate-900">Plate 1. Amplicon Library Preparation</span>{' '}
                — High-depth paired-end metabarcoding recovers trace genetic signals down to 0.01% relative read abundance.
              </figcaption>
            </figure>

            <figure className="bg-white border border-slate-200 rounded-lg overflow-hidden">
              <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                {!reefFailed ? (
                  <img
                    src={REEF_IMAGE}
                    alt="Temperate coastal kelp forest and rocky reef marine habitat hosting diverse schooling fish and benthic invertebrates"
                    referrerPolicy="no-referrer"
                    onError={() => setReefFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-slate-600 bg-slate-100">
                    <Compass className="w-8 h-8 text-sky-700 mb-2" aria-hidden="true" />
                    <span className="text-xs font-medium">Coastal Benthic &amp; Pelagic Sampling Zone</span>
                  </div>
                )}
              </div>
              <figcaption className="px-4 py-3 text-xs text-slate-600 border-t border-slate-200">
                <span className="font-medium text-slate-900">Plate 2. Non-Invasive Coastal Monitoring</span>{' '}
                — Single water transects detect benthic macroalgae, cryptic invertebrates, pelagic fish, and transient marine mammals simultaneously.
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
};
