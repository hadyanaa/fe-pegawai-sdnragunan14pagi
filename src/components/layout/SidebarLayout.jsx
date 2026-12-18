import React, { useEffect, useState } from 'react';
import logoSekolah from '../../assets/logo-sekolah.jpg';

const STATUS_BADGE_MAP = {
  PNS: 'border-blue-200 bg-blue-50 text-[#0a4ea0] dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200',
  PPPK: 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950 dark:text-emerald-200',
  KKI: 'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200',
  HONORER: 'border-slate-200 bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200',
};

/**
 * Tata letak utama dengan navigasi Sidebar di sisi kiri sesuai arahan pengguna.
 * Di layar kecil (kurang dari lg), berubah menjadi header ringkas dengan tombol berlabel "Menu"
 * yang membuka laci navigasi dari sisi kiri.
 */
export default function SidebarLayout({
  navItems,
  activeMenu,
  onSelectMenu,
  user,
  darkMode,
  onToggleDarkMode,
  onLogout,
  children,
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);

  useEffect(() => {
    if (!mobileDrawerOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileDrawerOpen]);

  const activeItem = navItems.find((m) => m.id === activeMenu);
  const statusKepegawaian = user?.status_kepegawaian;
  const isAdmin = (user?.role || '').toUpperCase() === 'ADMIN';

  const handleNavClick = (id) => {
    onSelectMenu(id);
    setMobileDrawerOpen(false);
  };

  const renderNavList = (isCollapsedDesktop) => (
    <nav aria-label="Navigasi Portal Pegawai" className="flex-1 space-y-1 overflow-y-auto px-2.5 py-3">
      {navItems.map((item) => {
        const active = item.id === activeMenu;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => handleNavClick(item.id)}
            aria-current={active ? 'page' : undefined}
            title={isCollapsedDesktop ? item.label : undefined}
            className={`relative flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-[#098fd1] cursor-pointer ${
              active
                ? 'bg-blue-50 text-[#0a4ea0] dark:bg-slate-800 dark:text-white'
                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'
            } ${isCollapsedDesktop ? 'justify-center px-2' : ''}`}
          >
            {/* Penanda aksen emas aktif pada sisi kiri sesuai DESIGN.md */}
            {active && (
              <span
                aria-hidden="true"
                className="absolute bottom-2 left-0 top-2 w-[3px] rounded-r bg-[#f5c542]"
              />
            )}
            <span
              aria-hidden="true"
              className={`shrink-0 ${active ? 'text-[#0a4ea0] dark:text-[#f5c542]' : 'text-slate-500 dark:text-slate-400'}`}
            >
              {item.icon}
            </span>
            {!isCollapsedDesktop && <span className="truncate">{item.label}</span>}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#f5f7fa] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Sidebar Desktop Tetap di Sisi Kiri */}
      <aside
        className={`no-print hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen shrink-0 border-r border-slate-200 bg-white transition-[width] duration-150 dark:border-slate-800 dark:bg-slate-900 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-3.5 dark:border-slate-800">
          <div className={`flex items-center gap-2.5 overflow-hidden ${collapsed ? 'justify-center w-full' : ''}`}>
            <img
              src={logoSekolah}
              alt="Logo SDN Ragunan 14 Pagi"
              className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-white object-contain p-0.5"
            />
            {!collapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                  Portal Pegawai
                </p>
                <p className="truncate text-[11px] font-semibold text-[#0a4ea0] dark:text-blue-400">
                  SDN Ragunan 14 Pagi
                </p>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              aria-label="Ciutkan sidebar navigasi"
              title="Ciutkan menu kiri"
              className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center border-b border-slate-200 py-2 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              aria-label="Lebarkan sidebar navigasi"
              title="Lebarkan menu kiri"
              className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 18l6-6-6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        )}

        {renderNavList(collapsed)}

        {/* Footer Sidebar: Profil Singkat, Toggle Tema, & Keluar */}
        <div className="space-y-2 border-t border-slate-200 p-3 dark:border-slate-800">
          {!collapsed && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/60">
              <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                {user?.nama_guru || 'Pegawai'}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <span className="truncate font-mono text-[11px] text-slate-600 dark:text-slate-400">
                  @{user?.username}
                </span>
                {statusKepegawaian && (
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${
                      STATUS_BADGE_MAP[statusKepegawaian] || STATUS_BADGE_MAP.HONORER
                    }`}
                  >
                    {statusKepegawaian}
                  </span>
                )}
                {isAdmin && (
                  <span className="rounded border border-blue-200 bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-[#0a4ea0] dark:border-blue-800 dark:bg-blue-950 dark:text-blue-200">
                    Admin
                  </span>
                )}
              </div>
            </div>
          )}

          <div className={`flex gap-1.5 ${collapsed ? 'flex-col items-center' : ''}`}>
            <button
              type="button"
              onClick={onToggleDarkMode}
              title={darkMode ? 'Beralih ke tema Terang' : 'Beralih ke tema Gelap'}
              aria-label={darkMode ? 'Beralih ke tema Terang' : 'Beralih ke tema Gelap'}
              className="flex min-h-11 min-w-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            >
              <span>{darkMode ? 'Terang' : 'Gelap'}</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              title="Keluar dari akun"
              aria-label="Keluar dari akun"
              className="flex min-h-11 min-w-11 flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300 cursor-pointer"
            >
              <span>{collapsed ? 'Out' : 'Keluar'}</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Drawer Navigasi Mobile (< lg) */}
      {mobileDrawerOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu navigasi portal pegawai"
        >
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-xl dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <img
                  src={logoSekolah}
                  alt="Logo SDN Ragunan 14 Pagi"
                  className="h-9 w-9 rounded-lg border border-slate-200 bg-white object-contain p-0.5"
                />
                <div>
                  <p className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Portal Pegawai
                  </p>
                  <p className="text-[11px] font-semibold text-[#0a4ea0] dark:text-blue-400">
                    SDN Ragunan 14 Pagi
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="Tutup menu"
                className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-200 text-xs font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Tutup
              </button>
            </div>

            {renderNavList(false)}

            <div className="space-y-2 border-t border-slate-200 p-3 dark:border-slate-800">
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800/60">
                <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                  {user?.nama_guru || 'Pegawai'}
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  @{user?.username} {statusKepegawaian ? `(${statusKepegawaian})` : ''}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onToggleDarkMode}
                  className="min-h-11 flex-1 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  {darkMode ? 'Mode Terang' : 'Mode Gelap'}
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  className="min-h-11 flex-1 rounded-lg border border-rose-200 bg-rose-50 text-xs font-bold text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300 cursor-pointer"
                >
                  Keluar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Konten Utama Sisi Kanan */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar Ringkas Khusus Mobile (< lg) */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-2.5 lg:hidden dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Buka menu navigasi"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 cursor-pointer"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 6h16M4 12h16M4 18h16" strokeLinecap="round" />
              </svg>
              <span>Menu</span>
            </button>
            <h1 className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
              {activeItem?.label || 'Portal Pegawai'}
            </h1>
          </div>
          {statusKepegawaian && (
            <span
              className={`shrink-0 rounded border px-2 py-0.5 text-[11px] font-bold ${
                STATUS_BADGE_MAP[statusKepegawaian] || STATUS_BADGE_MAP.HONORER
              }`}
            >
              {statusKepegawaian}
            </span>
          )}
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-7">
          {children}
        </main>
      </div>
    </div>
  );
}
