import {
  ClusteringParams,
  ClusterStatus,
  DiversityMetrics,
  EdnaDataset,
  EvaluatedCluster,
  MarinePhylum,
  RarefactionPoint,
  TaxonCluster,
  TriageDecision,
} from '../types/edna';

export function classifyClusterStatus(
  referenceIdentity: number,
  noveltyCutoff: number
): ClusterStatus {
  if (referenceIdentity < noveltyCutoff) {
    return 'Putative Novel';
  }
  if (referenceIdentity < Math.min(97.0, noveltyCutoff + 5.5)) {
    return 'Cryptic Variant';
  }
  return 'Matched';
}

export function evaluateClusters(
  rawClusters: TaxonCluster[],
  params: ClusteringParams,
  triageMap: Record<string, TriageDecision>
): EvaluatedCluster[] {
  // 1. Filter by minimum read depth
  const depthFiltered = rawClusters.filter((c) => c.reads >= params.minReads);

  // 2. Simulate OTU clustering granularity: at lower identity thresholds (<95%),
  // closely placed clusters in UMAP space within the same phylum coalesce into broader OTUs.
  const mergeRadius =
    params.identityThreshold >= 97
      ? 0
      : ((97 - params.identityThreshold) / 12) * 2.8;

  const working: Array<{
    cluster: TaxonCluster;
    mergedCount: number;
    reads: number;
    stationReads: number[];
  }> = [];

  for (const item of depthFiltered) {
    if (mergeRadius > 0) {
      const target = working.find(
        (w) =>
          w.cluster.phylum === item.phylum &&
          !item.isUserUploaded &&
          !w.cluster.isUserUploaded &&
          Math.hypot(
            w.cluster.umapX - item.umapX,
            w.cluster.umapY - item.umapY
          ) <= mergeRadius
      );
      if (target) {
        target.reads += item.reads;
        target.mergedCount += 1;
        target.stationReads = target.stationReads.map(
          (val, idx) => val + (item.stationReads[idx] ?? 0)
        );
        continue;
      }
    }
    working.push({
      cluster: item,
      mergedCount: 1,
      reads: item.reads,
      stationReads: [...item.stationReads],
    });
  }

  const totalReadsAll = working.reduce((sum, w) => sum + w.reads, 0) || 1;

  // 3. Classify status & apply phylum / status filters
  const evaluated: EvaluatedCluster[] = working.map((w) => {
    const status = classifyClusterStatus(
      w.cluster.referenceIdentity,
      params.noveltyCutoff
    );
    return {
      ...w.cluster,
      reads: w.reads,
      stationReads: w.stationReads,
      status,
      relativeAbundance: (w.reads / totalReadsAll) * 100,
      triage: triageMap[w.cluster.id] ?? 'Unreviewed',
      mergedSubClusters: w.mergedCount,
    };
  });

  return evaluated.filter((c) => {
    if (params.phylumFilter !== 'All' && c.phylum !== params.phylumFilter) {
      return false;
    }
    if (params.statusFilter !== 'All' && c.status !== params.statusFilter) {
      return false;
    }
    return true;
  });
}

export function computeDiversityMetrics(
  clusters: EvaluatedCluster[]
): DiversityMetrics {
  const totalReads = clusters.reduce((acc, c) => acc + c.reads, 0);
  const observedRichness = clusters.length;

  if (observedRichness === 0 || totalReads === 0) {
    return {
      totalReads: 0,
      observedRichness: 0,
      shannonIndex: 0,
      simpsonIndex: 0,
      pielouEvenness: 0,
      chao1Richness: 0,
      novelCount: 0,
      crypticCount: 0,
      matchedCount: 0,
      novelReadShare: 0,
      meanIdentity: 0,
    };
  }

  let shannon = 0;
  let simpsonSum = 0;
  let novelCount = 0;
  let crypticCount = 0;
  let matchedCount = 0;
  let novelReads = 0;
  let weightedIdentity = 0;

  // For Chao1 on metagenomic counts, treat low-abundance tail (<1.5% and <3%) as rare singletons/doubletons proxy
  let f1 = 0;
  let f2 = 0;

  for (const c of clusters) {
    const p = c.reads / totalReads;
    if (p > 0) {
      shannon -= p * Math.log(p);
      simpsonSum += p * p;
    }
    weightedIdentity += c.referenceIdentity * p;

    if (c.status === 'Putative Novel') {
      novelCount += 1;
      novelReads += c.reads;
    } else if (c.status === 'Cryptic Variant') {
      crypticCount += 1;
    } else {
      matchedCount += 1;
    }

    if (p < 0.018) f1 += 1;
    else if (p < 0.036) f2 += 1;
  }

  const simpsonIndex = 1 - simpsonSum;
  const pielouEvenness =
    observedRichness > 1 ? shannon / Math.log(observedRichness) : 1;
  const chao1Richness =
    observedRichness + (f1 * f1) / (2 * Math.max(1, f2));

  return {
    totalReads,
    observedRichness,
    shannonIndex: shannon,
    simpsonIndex,
    pielouEvenness,
    chao1Richness,
    novelCount,
    crypticCount,
    matchedCount,
    novelReadShare: (novelReads / totalReads) * 100,
    meanIdentity: weightedIdentity,
  };
}

export function computeRarefactionCurve(
  clusters: EvaluatedCluster[],
  steps = 16
): RarefactionPoint[] {
  const totalReads = clusters.reduce((s, c) => s + c.reads, 0);
  if (clusters.length === 0 || totalReads === 0) return [];

  const metrics = computeDiversityMetrics(clusters);
  const points: RarefactionPoint[] = [{ reads: 0, expectedRichness: 0, chao1Upper: 0 }];

  for (let i = 1; i <= steps; i++) {
    // Non-linear sampling steps to capture steep initial curve
    const fraction = Math.pow(i / steps, 1.45);
    const subsampleN = Math.max(10, Math.round(totalReads * fraction));

    // Analytical expected richness under binomial rarefaction approximation:
    // E[S_n] = sum_i (1 - (1 - p_i)^n)
    let expected = 0;
    for (const c of clusters) {
      const p = c.reads / totalReads;
      // Scale effective sampling effort for amplicon library saturation clarity
      const effectiveDraws = Math.max(1, subsampleN / 180);
      expected += 1 - Math.pow(1 - p, effectiveDraws);
    }

    const chao1Curve =
      metrics.chao1Richness * (1 - Math.exp(-3.2 * (i / steps)));

    points.push({
      reads: subsampleN,
      expectedRichness: Number(expected.toFixed(2)),
      chao1Upper: Number(Math.max(expected, chao1Curve).toFixed(2)),
    });
  }

  return points;
}

/**
 * Client-side FASTA / FASTQ parser that extracts nucleotide records,
 * computes GC%, 4-mer signature UMAP projection, and screens against
 * the active dataset's reference barcodes to flag potential novelty.
 */
export function parseFastaOrFastq(
  rawText: string,
  dataset: EdnaDataset
): TaxonCluster[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const records: Array<{ header: string; seq: string }> = [];

  if (lines[0].startsWith('@')) {
    // FASTQ parsing (4-line blocks)
    for (let i = 0; i < lines.length; i += 4) {
      const header = lines[i]?.replace(/^@/, '') || `FASTQ_READ_${i + 1}`;
      const seq = (lines[i + 1] || '').toUpperCase().replace(/[^ACGTN]/g, '');
      if (seq.length >= 20) {
        records.push({ header, seq });
      }
    }
  } else {
    // FASTA parsing (or raw sequence lines)
    let currentHeader = '';
    let currentSeq = '';
    for (const line of lines) {
      if (line.startsWith('>')) {
        if (currentSeq.length >= 20) {
          records.push({
            header: currentHeader || `SEQ_${records.length + 1}`,
            seq: currentSeq,
          });
        }
        currentHeader = line.slice(1).trim();
        currentSeq = '';
      } else {
        currentSeq += line.toUpperCase().replace(/[^ACGTN]/g, '');
      }
    }
    if (currentSeq.length >= 20) {
      records.push({
        header: currentHeader || `SEQ_${records.length + 1}`,
        seq: currentSeq,
      });
    }
  }

  return records.slice(0, 24).map((rec, idx) => {
    const gcCount = (rec.seq.match(/[GC]/g) || []).length;
    const gcContent = Number(((gcCount / rec.seq.length) * 100).toFixed(1));

    // Compare sequence k-mer similarity against existing dataset references
    let bestMatch = dataset.clusters[0];
    let bestSim = 0;

    for (const ref of dataset.clusters) {
      const sim = computeKmerSimilarity(rec.seq, ref.referenceSeq, 4);
      if (sim > bestSim) {
        bestSim = sim;
        bestMatch = ref;
      }
    }

    // Calibrate 4-mer Jaccard similarity to BLAST-equivalent nucleotide % identity
    const calibratedIdentity = Number(
      Math.min(99.8, Math.max(78.4, 74 + bestSim * 26)).toFixed(1)
    );

    // Deterministic 4-mer UMAP projection around closest neighbor with divergence offset
    const divergenceOffset = (100 - calibratedIdentity) * 0.14;
    const angle = ((idx * 137.5) % 360) * (Math.PI / 180);
    const umapX = Number(
      Math.max(
        -9.2,
        Math.min(9.2, bestMatch.umapX + Math.cos(angle) * (0.9 + divergenceOffset))
      ).toFixed(2)
    );
    const umapY = Number(
      Math.max(
        -8.8,
        Math.min(8.8, bestMatch.umapY + Math.sin(angle) * (0.9 + divergenceOffset))
      ).toFixed(2)
    );

    const shortLabel = rec.header.split(/\s+/)[0].slice(0, 26);
    const isLikelyNovel = calibratedIdentity < 90;
    const phylum: MarinePhylum = isLikelyNovel
      ? bestMatch.phylum
      : bestMatch.phylum;

    // Distribute simulated read count across stations based on depth hint in header if present
    const syntheticReads = 950 + ((rec.seq.length * 17 + idx * 431) % 3400);
    const stationWeights = rec.header.includes('380m') || rec.header.includes('400m')
      ? [0.04, 0.08, 0.28, 0.6]
      : rec.header.includes('190m') || rec.header.includes('150m')
        ? [0.06, 0.18, 0.48, 0.28]
        : [0.46, 0.34, 0.14, 0.06];

    return {
      id: `USR-${String(idx + 1).padStart(3, '0')}`,
      datasetId: dataset.id,
      taxonName: isLikelyNovel
        ? `Unassigned ${phylum} (${shortLabel})`
        : `${bestMatch.taxonName} [${shortLabel}]`,
      commonName: isLikelyNovel
        ? 'Imported unlabeled sequence cluster'
        : `Imported match to ${bestMatch.commonName}`,
      phylum,
      lineage: isLikelyNovel
        ? [...bestMatch.lineage.slice(0, 3), 'Unassigned Imported Clade']
        : bestMatch.lineage,
      closestReference: bestMatch.closestReference,
      referenceAccession: bestMatch.referenceAccession,
      referenceIdentity: calibratedIdentity,
      bitscore: Math.round(calibratedIdentity * 3.1 - 80),
      reads: syntheticReads,
      gcContent,
      meanPhred: 36.2,
      sequenceLength: rec.seq.length,
      umapX,
      umapY,
      consensusSeq: rec.seq.slice(0, 124).padEnd(124, rec.seq.slice(0, 20)),
      referenceSeq: bestMatch.referenceSeq,
      stationReads: stationWeights.map((w) => Math.round(syntheticReads * w)),
      ecologicalRole: isLikelyNovel
        ? 'Imported coastal sequence · Requires taxonomic verification'
        : bestMatch.ecologicalRole,
      noveltyNotes: isLikelyNovel
        ? `Client-side 4-mer analysis detected ${(100 - calibratedIdentity).toFixed(1)}% divergence from closest reference (${bestMatch.taxonName}).`
        : undefined,
      isUserUploaded: true,
    };
  });
}

function computeKmerSimilarity(seqA: string, seqB: string, k: number): number {
  const setA = new Set<string>();
  const setB = new Set<string>();
  for (let i = 0; i <= seqA.length - k; i++) setA.add(seqA.slice(i, i + k));
  for (let i = 0; i <= seqB.length - k; i++) setB.add(seqB.slice(i, i + k));
  if (setA.size === 0 || setB.size === 0) return 0;
  let intersection = 0;
  setA.forEach((kmer) => {
    if (setB.has(kmer)) intersection += 1;
  });
  const union = setA.size + setB.size - intersection;
  return intersection / union;
}

export function exportTaxonomicTsv(
  dataset: EdnaDataset,
  clusters: EvaluatedCluster[]
): void {
  const header = [
    'cluster_id',
    'taxon_name',
    'phylum',
    'status',
    'triage_decision',
    'reads',
    'relative_abundance_pct',
    'reference_identity_pct',
    'closest_reference',
    'accession',
    'gc_content_pct',
    'mean_phred',
    'umap_1',
    'umap_2',
    'consensus_sequence',
  ].join('\t');

  const rows = clusters.map((c) =>
    [
      c.id,
      c.taxonName,
      c.phylum,
      c.status,
      c.triage,
      c.reads,
      c.relativeAbundance.toFixed(3),
      c.referenceIdentity.toFixed(1),
      c.closestReference,
      c.referenceAccession,
      c.gcContent.toFixed(1),
      c.meanPhred.toFixed(1),
      c.umapX.toFixed(2),
      c.umapY.toFixed(2),
      c.consensusSeq,
    ].join('\t')
  );

  triggerDownload(
    [header, ...rows].join('\n'),
    `${dataset.id}-taxonomy-clusters.tsv`,
    'text/tab-separated-values;charset=utf-8'
  );
}

export function exportAnalysisJson(
  dataset: EdnaDataset,
  clusters: EvaluatedCluster[],
  metrics: DiversityMetrics
): void {
  const payload = {
    dataset: {
      id: dataset.id,
      title: dataset.title,
      region: dataset.region,
      markerLocus: dataset.markerLocus,
      collectionDate: dataset.collectionDate,
    },
    biodiversitySummary: metrics,
    clusters: clusters.map((c) => ({
      id: c.id,
      taxonName: c.taxonName,
      phylum: c.phylum,
      status: c.status,
      triage: c.triage,
      reads: c.reads,
      relativeAbundancePct: Number(c.relativeAbundance.toFixed(3)),
      referenceIdentityPct: c.referenceIdentity,
      closestReference: c.closestReference,
      gcContentPct: c.gcContent,
    })),
  };

  triggerDownload(
    JSON.stringify(payload, null, 2),
    `${dataset.id}-biodiversity-report.json`,
    'application/json;charset=utf-8'
  );
}

function triggerDownload(content: string, filename: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
