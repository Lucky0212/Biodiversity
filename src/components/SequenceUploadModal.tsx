import React, { useRef, useState } from 'react';
import { FileText, Upload, X, Check } from 'lucide-react';
import { SAMPLE_UNLABELED_FASTA } from '../data/ednaDatasets';

interface SequenceUploadModalProps {
  isOpen: boolean;
  datasetTitle: string;
  onClose: () => void;
  onImportSequences: (rawText: string) => number;
}

export const SequenceUploadModal: React.FC<SequenceUploadModalProps> = ({
  isOpen,
  datasetTitle,
  onClose,
  onImportSequences,
}) => {
  const [rawText, setRawText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successCount, setSuccessCount] = useState<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setRawText(content);
      setErrorMsg(null);
      setSuccessCount(null);
    };
    reader.readAsText(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) {
      setErrorMsg('Paste FASTA or FASTQ nucleotide reads or select a local sequence file.');
      return;
    }
    const imported = onImportSequences(rawText);
    if (imported === 0) {
      setErrorMsg(
        'No valid nucleotide sequences (minimum 20 bp of A/C/G/T/N) were detected in the input.'
      );
      return;
    }
    setErrorMsg(null);
    setSuccessCount(imported);
    setTimeout(() => {
      setSuccessCount(null);
      setRawText('');
      onClose();
    }, 850);
  };

  const handleLoadExample = () => {
    setRawText(SAMPLE_UNLABELED_FASTA);
    setErrorMsg(null);
    setSuccessCount(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
    >
      <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div>
            <h2
              id="import-modal-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Import Unlabeled eDNA Sequence Reads
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Client-side 4-mer vectorization and divergence screening into {datasetTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <input
                ref={fileInputRef}
                type="file"
                accept=".fasta,.fa,.fna,.fastq,.fq,.txt"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-300 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Choose .FASTA / .FASTQ File</span>
              </button>
              <button
                type="button"
                onClick={handleLoadExample}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-sky-700 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-md transition-colors cursor-pointer whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Load Sample Unlabeled Reads</span>
              </button>
            </div>
            <span className="text-xs font-mono text-slate-500">
              Processed locally in browser
            </span>
          </div>

          <div>
            <label
              htmlFor="fasta-textarea"
              className="block text-xs font-medium text-slate-700 mb-1.5"
            >
              Raw FASTA or FASTQ Sequence Records
            </label>
            <textarea
              id="fasta-textarea"
              rows={8}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={'>READ_001 depth=380m\nAATTCTTCGATGATAGTGGCTTAGAACGTTTACAATACTTGAGGGTTCTTAATTCGAACG...'}
              className="w-full font-mono text-xs leading-relaxed text-slate-800 bg-slate-50 border border-slate-300 rounded-md p-3.5 focus:outline-none focus:ring-2 focus:ring-sky-600 focus:border-sky-600"
            />
          </div>

          {errorMsg && (
            <p className="text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3.5 py-2.5">
              ✖ {errorMsg}
            </p>
          )}

          {successCount !== null && (
            <p className="text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-3.5 py-2.5 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Clustered {successCount} imported sequence {successCount === 1 ? 'record' : 'records'} into active ordination space.
              </span>
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-md transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-sky-700 hover:bg-sky-800 rounded-md transition-colors cursor-pointer whitespace-nowrap"
            >
              Run Clustering &amp; Screen Novelty
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
