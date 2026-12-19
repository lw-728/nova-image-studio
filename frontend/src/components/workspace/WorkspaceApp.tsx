'use client';

import { useEffect } from 'react';
import { WorkspaceShell } from './WorkspaceShell';
import './studio.css';
import './space.css';

export default function WorkspaceApp() {
  useEffect(() => {
    const light = window.matchMedia('(prefers-color-scheme: light)');
    const sync = () => document.documentElement.toggleAttribute('data-system-light', light.matches);
    sync();
    light.addEventListener('change', sync);
    return () => light.removeEventListener('change', sync);
  }, []);

  // 仅保留新版工作台：经典版入口与首次引导选择已移除
  return <WorkspaceShell space />;
}
