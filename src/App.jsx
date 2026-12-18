import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { useAuth } from './hooks/useAuth';
import LoginPage from './pages/LoginPage';
import SidebarLayout from './components/layout/SidebarLayout';
import BerandaView from './components/beranda/BerandaView';
import ArsipPegawaiView from './components/arsip/ArsipPegawaiView';
import MonitoringAdminView from './components/admin/MonitoringAdminView';
import KktpGeneratorView from './components/kktp/KktpGeneratorView';
import PerangkatAiView from './components/perangkat/PerangkatAiView';
import PustakaView from './components/pustaka/PustakaView';

const NAV_ICONS = {
  beranda: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path
        d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  arsip: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path
        d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  monitoring: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path
        d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  kktp: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path
        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  perangkat: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path
        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  pustaka: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path
        d="M4 6h16M4 12h16M4 18h10"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
  pengaturan: (
    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path
        d="M12 15a3 3 0 100-6 3 3 0 000 6z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 01-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  ),
};

function PortalWorkspace() {
  const { user, logout, isAuthenticated } = useAuth();
  const [activeMenu, setActiveMenu] = useState('beranda');
  const [loadedProject, setLoadedProject] = useState(null);
  const [editorVersion, setEditorVersion] = useState(0);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return localStorage.getItem('pegawai_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('pegawai_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Abaikan jika penyimpanan lokal dibatasi
    }
  }, [darkMode]);

  const isAdmin = (user?.role || '').toUpperCase() === 'ADMIN';

  const navItems = useMemo(() => {
    const base = [
      { id: 'beranda', label: 'Beranda & Profil', icon: NAV_ICONS.beranda },
      { id: 'arsip', label: 'Arsip Nextcloud', icon: NAV_ICONS.arsip },
    ];
    if (isAdmin) {
      base.push({
        id: 'monitoring',
        label: 'Monitoring & Tendik',
        icon: NAV_ICONS.monitoring,
      });
    }
    base.push(
      { id: 'kktp', label: 'Generator KKTP', icon: NAV_ICONS.kktp },
      { id: 'perangkat', label: 'Perangkat Ajar AI', icon: NAV_ICONS.perangkat },
      { id: 'pustaka', label: 'Pustaka Sekolah', icon: NAV_ICONS.pustaka }
    );
    if (isAdmin) {
      base.push({
        id: 'pengaturan',
        label: 'Pengaturan Sekolah',
        icon: NAV_ICONS.pengaturan,
      });
    }
    return base;
  }, [isAdmin]);

  const resolvedMenu = useMemo(() => {
    const valid = navItems.some((item) => item.id === activeMenu);
    return valid ? activeMenu : 'beranda';
  }, [navItems, activeMenu]);

  const handleSelectMenu = useCallback((menuId) => {
    setLoadedProject(null);
    setActiveMenu(menuId);
  }, []);

  const handleOpenInEditor = useCallback((project) => {
    if (!project) return;
    setLoadedProject(project);
    setEditorVersion((v) => v + 1);
    setActiveMenu(project.jenis_dokumen === 'KKTP' ? 'kktp' : 'perangkat');
  }, []);

  const handleLogout = useCallback(() => {
    setLoadedProject(null);
    setActiveMenu('beranda');
    logout();
  }, [logout]);

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  return (
    <SidebarLayout
      navItems={navItems}
      activeMenu={resolvedMenu}
      onSelectMenu={handleSelectMenu}
      user={user}
      darkMode={darkMode}
      onToggleDarkMode={() => setDarkMode((prev) => !prev)}
      onLogout={handleLogout}
    >
      {resolvedMenu === 'beranda' && <BerandaView onNavigate={handleSelectMenu} />}
      {resolvedMenu === 'arsip' && <ArsipPegawaiView />}
      {resolvedMenu === 'monitoring' && isAdmin && <MonitoringAdminView mode="monitoring" />}
      {resolvedMenu === 'kktp' && (
        <KktpGeneratorView
          key={`kktp-${loadedProject?.id || 'blank'}-${editorVersion}`}
          loadedProject={loadedProject}
        />
      )}
      {resolvedMenu === 'perangkat' && (
        <PerangkatAiView
          key={`perangkat-${loadedProject?.id || 'blank'}-${editorVersion}`}
          loadedProject={loadedProject}
        />
      )}
      {resolvedMenu === 'pustaka' && <PustakaView onOpenInEditor={handleOpenInEditor} />}
      {resolvedMenu === 'pengaturan' && isAdmin && <MonitoringAdminView mode="pengaturan" />}
    </SidebarLayout>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <PortalWorkspace />
      </AuthProvider>
    </ToastProvider>
  );
}
