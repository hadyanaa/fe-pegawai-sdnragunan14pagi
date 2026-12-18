import React, { useEffect, useState } from 'react';
import { deletePustakaDokumen, getErrorMessage, getPustakaList } from '../../services/api';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { StatusStateCard, uiBtnDanger, uiBtnPrimary, uiBtnSecondary, uiInput } from '../ui/Modal';

const JENIS_LABELS = {
  KKTP: 'KKTP',
  MODUL_AJAR: 'Modul Ajar',
  ATP_PROTA: 'ATP / Prota',
  KISI_SOAL: 'Kisi-Kisi & Soal',
  LKPD: 'LKPD',
};

export default function PustakaView({ onOpenInEditor }) {
  const { user } = useAuth();
  const notify = useToast();
  const isAdmin = (user?.role || '').toUpperCase() === 'ADMIN';

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [items, setItems] = useState([]);
  const [scope, setScope] = useState('all'); // all | mine | shared
  const [jenis, setJenis] = useState('');
  const [query, setQuery] = useState('');

  const loadPustaka = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getPustakaList({
        scope,
        ...(jenis ? { jenis } : {}),
        ...(query.trim() ? { q: query.trim() } : {}),
      });
      setItems(res.data?.data || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Gagal memuat Pustaka Dokumen Sekolah.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getPustakaList({
      scope,
      ...(jenis ? { jenis } : {}),
      ...(query.trim() ? { q: query.trim() } : {}),
    })
      .then((res) => {
        if (active) {
          setError('');
          setItems(res.data?.data || []);
        }
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Gagal memuat Pustaka Dokumen Sekolah.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope, jenis]);

  const handleDelete = async (row) => {
    if (!window.confirm(`Hapus dokumen "${row.judul}" dari Pustaka?`)) return;
    try {
      await deletePustakaDokumen(row.id);
      notify('success', 'Dokumen dihapus dari Pustaka Sekolah.');
      loadPustaka();
    } catch (err) {
      notify('error', getErrorMessage(err, 'Gagal menghapus dokumen.'));
    }
  };

  return (
    <div className="space-y-5">
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
          Pustaka Perangkat Ajar Sekolah
        </h2>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          Gunakan ulang atau sesuaikan dokumen KKTP, Modul Ajar, ATP, dan Soal yang telah disimpan guru tanpa memanggil ulang API AI.
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="flex gap-1.5">
            {[
              ['all', 'Semua'],
              ['mine', 'Milik Saya'],
              ['shared', 'Dibagikan Sekolah'],
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setScope(k)}
                className={`min-h-11 rounded-lg border px-3 text-xs font-bold cursor-pointer ${
                  scope === k
                    ? 'border-[#0a4ea0] bg-[#0a4ea0] text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter jenis dokumen"
            value={jenis}
            onChange={(e) => setJenis(e.target.value)}
            className={`${uiInput} sm:w-48`}
          >
            <option value="">Semua Jenis Dokumen</option>
            {Object.entries(JENIS_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadPustaka();
            }}
            className="flex flex-1 gap-2"
          >
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari mapel, kelas, atau judul..."
              className={uiInput}
            />
            <button type="submit" className={uiBtnSecondary}>
              Cari
            </button>
          </form>
        </div>
      </section>

      {loading ? (
        <StatusStateCard kind="loading" title="Memuat Pustaka Dokumen..." />
      ) : error ? (
        <StatusStateCard
          kind="error"
          title="Gagal memuat pustaka"
          description={error}
          action={
            <button type="button" onClick={loadPustaka} className={uiBtnPrimary}>
              Coba Lagi
            </button>
          }
        />
      ) : items.length === 0 ? (
        <StatusStateCard
          kind="empty"
          title="Belum ada dokumen di Pustaka Sekolah"
          description="Saat Anda menyimpan dokumen dari Generator KKTP atau Perangkat Ajar AI, dokumen tersebut akan muncul di sini."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {items.map((item) => {
            const canDelete = isAdmin || item.guru_id === user?.id;
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <span className="inline-block rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-[#0a4ea0] dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200">
                    {JENIS_LABELS[item.jenis_dokumen] || item.jenis_dokumen}
                  </span>
                  <h3 className="mt-2 line-clamp-2 text-sm font-extrabold text-slate-900 dark:text-white">
                    {item.judul}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                    {item.mata_pelajaran} · {item.fase_kelas}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                    Penyusun: {item.pembuat_nama} · TA {item.tahun_ajaran}
                  </p>
                </div>

                <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => onOpenInEditor(item)}
                    className={uiBtnPrimary}
                  >
                    Buka di Editor
                  </button>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      className={uiBtnDanger}
                    >
                      Hapus
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
