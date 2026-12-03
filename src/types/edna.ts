export type ClusterStatus = 'Matched' | 'Cryptic Variant' | 'Putative Novel';

export type TriageDecision = 'Unreviewed' | 'Priority Follow-up' | 'Voucher Verified' | 'Flagged Artifact';

export type MarinePhylum =
  | 'Chordata'
  | 'Arthropoda'
  | 'Cnidaria'
  | 'Mollusca'
  | 'Ochrophyta'
  | 'Dinophyceae'
  | 'Echinodermata'
  | 'Annelida'
  | 'Unclassified Eukaryota';

export interface StationProfile {
  stationId: string;
  label: string;
  depthMeters: number;
  tempCelsius: number;
  salinityPsu: number;
}

export interface TaxonCluster {
  id: string;
  datasetId: string;
  taxonName: string;
  commonName: string;
  phylum: MarinePhylum;
  lineage: string[];
  closestReference: string;
  referenceAccession: string;
  referenceIdentity: number; // Percentage 0 - 100
  bitscore: number;
  reads: number;
  gcContent: number; // Percentage
  meanPhred: number;
  sequenceLength: number;
  umapX: number; // -10 to 10
  umapY: number; // -10 to 10
  consensusSeq: string;
  referenceSeq: string;
  stationReads: number[]; // Matches dataset.stations length
  ecologicalRole: string;
  noveltyNotes?: string;
  isUserUploaded?: boolean;
}

export interface EvaluatedCluster extends TaxonCluster {
  status: ClusterStatus;
  relativeAbundance: number; // Percentage 0 - 100
  triage: TriageDecision;
  mergedSubClusters: number;
}

export interface EdnaDataset {
  id: string;
  title: string;
  region: string;
  coordinates: string;
  markerLocus: string;
  sequencingPlatform: string;
  collectionDate: string;
  waterVolumeLiters: number;
  filterPoreUm: number;
  description: string;
  stations: StationProfile[];
  clusters: TaxonCluster[];
}

export interface ClusteringParams {
  identityThreshold: number; // 85.0 to 99.5%
  noveltyCutoff: number; // 80.0 to 95.0%
  minReads: number; // 5 to 500
  phylumFilter: 'All' | MarinePhylum;
  statusFilter: 'All' | ClusterStatus;
}

export interface DiversityMetrics {
  totalReads: number;
  observedRichness: number;
  shannonIndex: number; // H'
  simpsonIndex: number; // 1 - D
  pielouEvenness: number; // J'
  chao1Richness: number;
  novelCount: number;
  crypticCount: number;
  matchedCount: number;
  novelReadShare: number; // Percentage
  meanIdentity: number; // Percentage
}

export interface RarefactionPoint {
  reads: number;
  expectedRichness: number;
  chao1Upper: number;
}
