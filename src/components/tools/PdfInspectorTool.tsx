import React, { useState } from 'react';
import { Info, Layers, ShieldCheck, Calendar, FileText, CheckCircle2 } from 'lucide-react';
import { FileUploader } from '../common/FileUploader';
import { getPdfPagesInfo } from '../../lib/pdfRenderer';
import { getPdfMetadata } from '../../lib/pdfUtils';
import type { DetectedPageInfo } from '../../types';

export const PdfInspectorTool: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [pagesInfo, setPagesInfo] = useState<DetectedPageInfo[]>([]);
  const [metadata, setMetadata] = useState<Record<string, string> | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleFilesSelected = async (files: File[]) => {
    if (files.length === 0) return;
    const f = files[0];
    setFile(f);
    setAnalyzing(true);
    setErrorMessage(null);
    setPagesInfo([]);
    setMetadata(null);

    try {
      const buffer = await f.arrayBuffer();
      const pInfo = await getPdfPagesInfo(buffer);
      setPagesInfo(pInfo);

      const mInfo = await getPdfMetadata(buffer);
      setMetadata(mInfo as unknown as Record<string, string>);
    } catch (e: unknown) {
      console.error(e);
      setErrorMessage(
        e instanceof Error
          ? `Could not inspect PDF: ${e.message}`
          : 'Could not inspect this PDF. The file may be corrupted or encrypted.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(2))} ${sizes[i]}`;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in duration-300">
      <div className="space-y-1.5">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
          PDF Inspector
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Examine internal PDF structures, page dimensions, orientation breakdowns, fonts, and embedded metadata.
        </p>
      </div>

      {!file ? (
        <FileUploader
          acceptedFormats={['.pdf']}
          multiple={false}
          onFilesSelected={handleFilesSelected}
          title="Select PDF document to inspect"
          description="Detailed structural breakdown & metadata inspection"
        />
      ) : (
        <div className="space-y-6">
          {errorMessage && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-50 dark:bg-rose-950/30 px-4 py-3 text-xs font-medium text-rose-700 dark:text-rose-300">
              {errorMessage}
            </div>
          )}
          <div className="tt-ws-card p-4 sm:p-5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="font-semibold text-sm text-slate-900 dark:text-white truncate block">
                {file.name}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {formatBytes(file.size)} · {pagesInfo.length} {pagesInfo.length === 1 ? 'page' : 'pages'}
              </span>
            </div>
            <button
              onClick={() => {
                setFile(null);
                setPagesInfo([]);
                setMetadata(null);
              }}
              className="tt-ws-btn-secondary text-xs font-medium px-3 py-1.5 cursor-pointer shrink-0"
            >
              Change file
            </button>
          </div>

          {analyzing ? (
            <div className="tt-ws-card text-center py-16 space-y-3">
              <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
              <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                Inspecting PDF metadata and geometry...
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* General Metadata */}
              <div className="tt-ws-card p-5 space-y-3">
                <h3 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Info className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Document information</span>
                </h3>

                <div className="divide-y divide-slate-100 dark:divide-[#1F2A3E] text-xs tabular-nums">
                  <div className="py-2.5 flex justify-between gap-3">
                    <span className="text-slate-500 dark:text-slate-400">File size</span>
                    <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                      {formatBytes(file.size)}
                    </span>
                  </div>
                  <div className="py-2.5 flex justify-between gap-3">
                    <span className="text-slate-500 dark:text-slate-400">Total pages</span>
                    <span className="font-mono font-medium text-slate-900 dark:text-slate-100">
                      {pagesInfo.length}
                    </span>
                  </div>
                  {metadata &&
                    Object.entries(metadata).map(([k, v]) => (
                      <div key={k} className="py-2.5 flex justify-between gap-3">
                        <span className="text-slate-500 dark:text-slate-400 capitalize shrink-0">{k}</span>
                        <span className="font-mono text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                          {String(v) || 'None'}
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              {/* Page Dimensions Breakdown */}
              <div className="tt-ws-card p-5 space-y-3">
                <h3 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Page dimensions</span>
                </h3>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-[#1F2A3E] text-xs tabular-nums">
                  {pagesInfo.map((p) => (
                    <div key={p.pageNumber} className="py-2.5 flex items-center justify-between gap-3">
                      <div>
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          Page {p.pageNumber}
                        </span>
                        <span className="text-slate-400 ml-2 capitalize">{p.orientation}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-mono text-slate-700 dark:text-slate-300">
                          {p.widthMm} × {p.heightMm} mm
                        </span>
                        <div className="text-[11px] text-blue-600 dark:text-blue-400 font-medium">
                          {p.detectedStandard}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
