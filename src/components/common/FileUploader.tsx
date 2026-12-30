import React, { useState, useRef, useEffect } from 'react';
import { UploadCloud, File as FileIcon, AlertCircle, Shield, X } from 'lucide-react';
import { validateFile } from '../../lib/fileValidator';
import { getPasteShortcutLabel, useIsMac } from '../../lib/platform';
import type { ValidationResult } from '../../types';
import { AnimatedActionGlyph } from './AnimatedActionGlyphs';

interface FileUploaderProps {
  acceptedFormats: string[];
  multiple?: boolean;
  maxFiles?: number;
  onFilesSelected: (files: File[]) => void;
  title?: string;
  description?: string;
  className?: string;
}

export const FileUploader: React.FC<FileUploaderProps> = ({
  acceptedFormats,
  multiple = false,
  maxFiles = 10,
  onFilesSelected,
  title = 'Drop your files here',
  description = 'or browse from your device',
  className = '',
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [validating, setValidating] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const isMac = useIsMac();
  const pasteShortcut = getPasteShortcutLabel(isMac);

  // Clipboard paste support
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      if (e.clipboardData && e.clipboardData.files && e.clipboardData.files.length > 0) {
        const files = Array.from(e.clipboardData.files);
        await processAndValidateFiles(files);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [acceptedFormats, multiple, maxFiles]);

  // Escape key handler to clear errors or cancel file selection state
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (errorMessage || warningMessage) {
          setErrorMessage(null);
          setWarningMessage(null);
        }
        if (isDragging) {
          setIsDragging(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [errorMessage, warningMessage, isDragging]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const files = Array.from(e.dataTransfer.files);
      await processAndValidateFiles(files);
    }
  };

  const handleFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      await processAndValidateFiles(files);
      // Reset input value to allow re-uploading the same file if needed
      e.target.value = '';
    }
  };

  const processAndValidateFiles = async (files: File[]) => {
    setErrorMessage(null);
    setWarningMessage(null);
    setValidating(true);

    try {
      let targetFiles = files;
      if (!multiple && targetFiles.length > 1) {
        targetFiles = [targetFiles[0]];
      } else if (targetFiles.length > maxFiles) {
        setWarningMessage(`Maximum ${maxFiles} files allowed. Only first ${maxFiles} were selected.`);
        targetFiles = targetFiles.slice(0, maxFiles);
      }

      const validFiles: File[] = [];

      for (let file of targetFiles) {
        // If file has no extension (e.g. pasted blob), assign an appropriate extension based on MIME type
        const hasExt = file.name.includes('.');
        let ext = hasExt ? `.${file.name.split('.').pop()?.toLowerCase()}` : '';
        const mime = file.type?.toLowerCase() || '';

        if (!hasExt && mime.startsWith('image/')) {
          const sub = mime.split('/')[1]?.toLowerCase() || 'png';
          ext = `.${sub === 'jpeg' ? 'jpg' : sub}`;
          file = new File([file], `image-${Date.now()}${ext}`, { type: file.type });
        }

        const isImage = mime.startsWith('image/') || ['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.svg'].includes(ext);
        const acceptsImages = acceptedFormats.some((f) =>
          ['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.svg'].includes(f.toLowerCase())
        );

        const isExtMatch =
          acceptedFormats.includes(ext) ||
          acceptedFormats.includes('*') ||
          (ext === '.jpeg' && acceptedFormats.includes('.jpg')) ||
          (isImage && acceptsImages);

        if (!isExtMatch) {
          setErrorMessage(
            `"${file.name}" has an unsupported format. Supported: ${acceptedFormats.join(', ')}`
          );
          setValidating(false);
          return;
        }

        const validation: ValidationResult = await validateFile(file);

        if (!validation.valid) {
          setErrorMessage(`"${file.name}": ${validation.error || 'Validation failed'}`);
          setValidating(false);
          return;
        }

        if (validation.warning) {
          setWarningMessage(validation.warning);
        }

        validFiles.push(file);
      }

      if (validFiles.length > 0) {
        onFilesSelected(validFiles);
      }
    } catch {
      setErrorMessage('An unexpected error occurred while reading the file.');
    } finally {
      setValidating(false);
    }
  };

  return (
    <div className={`w-full ${className}`}>
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload files area. Drag and drop or press Enter to browse files."
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        className={`tt-dropzone tt-glyph-host relative group cursor-pointer overflow-hidden rounded-3xl p-8 sm:p-11 text-center transition-all duration-200 border focus-visible:ring-2 focus-visible:outline-none ${
          isDragging
            ? 'border-[var(--tt-cat-accent,#2563EB)] bg-[var(--tt-cat-soft,rgba(37,99,235,0.08))] shadow-[0_20px_50px_-16px_rgba(37,99,235,0.32)] scale-[1.01]'
            : 'border-slate-200/90 dark:border-white/[0.09] bg-white/95 dark:bg-[#101522] hover:border-[var(--tt-cat-border,rgba(59,130,246,0.5))] hover:shadow-[0_16px_40px_-20px_rgba(15,23,42,0.18)] dark:hover:shadow-[0_20px_48px_-20px_rgba(0,0,0,0.65)]'
        }`}
      >
        {/* Subtle inner dashed frame */}
        <div
          className={`pointer-events-none absolute inset-3 rounded-2xl border border-dashed transition-colors duration-200 ${
            isDragging
              ? 'border-[var(--tt-cat-accent,#2563EB)]'
              : 'border-slate-300/75 dark:border-[#293752] group-hover:border-[var(--tt-cat-border,rgba(59,130,246,0.45))]'
          }`}
        />

        {/* Calm minimal radial hover glow */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-200 bg-[radial-gradient(ellipse_60%_50%_at_50%_0%,var(--tt-cat-soft,rgba(37,99,235,0.08)),transparent_72%)] ${
            isDragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        />

        <input
          ref={fileInputRef}
          type="file"
          multiple={multiple}
          accept={acceptedFormats.join(',')}
          onChange={handleFileInputChange}
          className="hidden"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col items-center justify-center space-y-4">
          <div
            className={`tt-dropzone-icon w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-250 border ${
              isDragging
                ? 'bg-[var(--tt-cat-accent,#2563EB)] border-white/30 text-white shadow-xl scale-110'
                : 'bg-[var(--tt-cat-soft,rgba(37,99,235,0.08))] border-[var(--tt-cat-border,rgba(37,99,235,0.28))] text-[var(--tt-cat-accent,#2563EB)] group-hover:scale-105 group-hover:bg-[var(--tt-cat-accent,#2563EB)] group-hover:text-white group-hover:border-transparent group-hover:shadow-lg'
            }`}
          >
            {validating ? (
              <AnimatedActionGlyph name="upload" size={26} state="processing" />
            ) : (
              <AnimatedActionGlyph
                name="upload"
                size={26}
                className={`transition-transform duration-200 ${isDragging ? '-translate-y-1 scale-110' : ''}`}
              />
            )}
          </div>

          <div className="space-y-1.5 max-w-md">
            <h3 className="text-base sm:text-[17px] font-bold text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              {isDragging ? 'Release to open file' : title}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-[#AAB6CC]">
              <span className="font-semibold text-[var(--tt-cat-accent,#2563EB)] underline underline-offset-4 decoration-[var(--tt-cat-border,rgba(59,130,246,0.5))]">
                Choose from device
              </span>{' '}
              or drag &amp; drop
            </p>
            {description && description !== 'or browse from your device' && (
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pt-0.5">
                {description}
              </p>
            )}
          </div>

          {/* Formats + Paste Shortcut */}
          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
            {acceptedFormats.map((fmt) => (
              <span
                key={fmt}
                className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-slate-100 dark:bg-[#171E2E] text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-[#24314A]"
              >
                {fmt.replace('.', '')}
              </span>
            ))}
            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pl-1 tabular-nums">
              Max 100 MB{multiple ? ` · ${maxFiles} files` : ''}
            </span>
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 pl-2 border-l border-slate-200 dark:border-[#1F2A3E]">
              <span>Paste</span>
              <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-semibold bg-slate-100 dark:bg-[#171E2E] border border-slate-200 dark:border-[#24314A] rounded text-slate-600 dark:text-slate-300">
                {pasteShortcut}
              </kbd>
            </span>
          </div>
        </div>
      </div>

      {/* Honest privacy notice */}
      <div className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 text-center">
        <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
        <span>Most tools run locally in your browser; server-assisted routes process transiently without permanent storage.</span>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="mt-3.5 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 flex items-start justify-between gap-3 text-rose-900 dark:text-rose-200 text-xs sm:text-sm animate-fade-slide-up">
          <div className="flex items-start gap-2.5">
            <div className="w-6 h-6 rounded-lg bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
              <AlertCircle className="w-3.5 h-3.5" />
            </div>
            <div className="space-y-0.5">
              <p className="font-bold text-xs uppercase tracking-wider text-rose-800 dark:text-rose-300">Upload Issue</p>
              <p className="font-medium text-rose-700 dark:text-rose-200 text-xs leading-relaxed">{errorMessage}</p>
            </div>
          </div>
          <button
            onClick={() => setErrorMessage(null)}
            className="text-rose-500 hover:text-rose-700 dark:text-rose-400 dark:hover:text-rose-200 p-1 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/50 cursor-pointer transition shrink-0"
            aria-label="Dismiss error"
            title="Dismiss message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Warning Banner */}
      {warningMessage && (
        <div className="mt-3.5 p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800/60 flex items-start justify-between gap-3 text-amber-900 dark:text-amber-200 text-xs sm:text-sm animate-fade-slide-up">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
            <span className="font-medium">{warningMessage}</span>
          </div>
          <button
            onClick={() => setWarningMessage(null)}
            className="text-amber-600 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-200 p-1 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer transition"
            aria-label="Dismiss warning"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
