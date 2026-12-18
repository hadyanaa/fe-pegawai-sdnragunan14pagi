import React, { useRef, useState } from 'react';
import { readFileAsDataUrl, removeWhiteBackground } from '../../utils/imageBgRemove';
import { useToast } from '../../hooks/useToast';
import { Spinner } from './Modal';

export default function SignatureUploadBox({
  id,
  label,
  description,
  value,
  onChange,
  autoRemoveBg = true,
  badgeText = 'Latar otomatis transparan',
}) {
  const notify = useToast();
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);

  const handleFile = async (file) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('error', 'Pilih file gambar PNG, JPG, JPEG, atau WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      notify('error', 'Ukuran gambar maksimal 5 MB.');
      return;
    }
    try {
      setProcessing(true);
      const rawUrl = await readFileAsDataUrl(file);
      const processed = autoRemoveBg ? await removeWhiteBackground(rawUrl) : rawUrl;
      onChange(processed);
      notify('success', `${label} siap digunakan.`);
    } catch {
      notify('error', 'Gagal memproses file gambar.');
    } finally {
      setProcessing(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  const handleManualCleanBg = async () => {
    if (!value) return;
    try {
      setProcessing(true);
      const cleaned = await removeWhiteBackground(value);
      onChange(cleaned);
      notify('success', 'Latar belakang putih berhasil dibersihkan.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={id} className="text-xs font-bold text-slate-700 dark:text-slate-200">
          {label}
        </label>
        {badgeText && (
          <span className="rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-[#0a4ea0] dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200">
            {badgeText}
          </span>
        )}
      </div>
      {description && (
        <p className="text-xs text-slate-500 dark:text-slate-400">{description}</p>
      )}

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp"
        onChange={(e) => handleFile(e.target.files?.[0])}
        className="sr-only"
      />

      {value ? (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/60">
          <div
            className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded border border-slate-300 bg-white p-1 dark:border-slate-600"
            style={{
              backgroundImage:
                'linear-gradient(45deg, #e2e8f0 25%, transparent 25%), linear-gradient(-45deg, #e2e8f0 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #e2e8f0 75%), linear-gradient(-45deg, transparent 75%, #e2e8f0 75%)',
              backgroundSize: '10px 10px',
              backgroundPosition: '0 0, 0 5px, 5px -5px, -5px 0px',
            }}
          >
            <img src={value} alt={label} className="max-h-full max-w-full object-contain" />
          </div>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
              Gambar siap disematkan ke dokumen cetak
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={processing}
                onClick={() => inputRef.current?.click()}
                className="min-h-11 rounded-md border border-slate-300 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100 cursor-pointer"
              >
                Ganti
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={handleManualCleanBg}
                className="min-h-11 rounded-md border border-blue-200 bg-blue-50 px-2.5 text-xs font-bold text-[#0a4ea0] hover:bg-blue-100 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200 cursor-pointer"
              >
                Bersihkan Latar
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={() => onChange('')}
                className="min-h-11 rounded-md border border-rose-200 bg-rose-50 px-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950 dark:text-rose-300 cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragging(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            handleFile(e.dataTransfer.files?.[0]);
          }}
          className={`flex min-h-[76px] w-full flex-col items-center justify-center rounded-lg border-2 border-dashed px-3 py-3 text-center transition-colors cursor-pointer ${
            dragging
              ? 'border-[#0a4ea0] bg-blue-50 dark:bg-blue-950/40'
              : 'border-slate-300 bg-slate-50/70 hover:border-[#0a4ea0] hover:bg-slate-100/70 dark:border-slate-700 dark:bg-slate-800/40 dark:hover:bg-slate-800'
          }`}
        >
          {processing ? (
            <span className="inline-flex items-center gap-2 text-xs font-bold text-[#0a4ea0] dark:text-blue-300">
              <Spinner /> Memproses gambar...
            </span>
          ) : (
            <>
              <span className="text-xs font-bold text-[#0a4ea0] dark:text-blue-300">
                Pilih atau seret gambar PNG / JPG ke sini
              </span>
              <span className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Maksimal 5 MB
              </span>
            </>
          )}
        </button>
      )}
    </div>
  );
}
