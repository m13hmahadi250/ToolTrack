import { useEffect, useState } from 'react';

export function isMacPlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const uaDataPlatform = (navigator as Navigator & { userAgentData?: { platform?: string } })
    .userAgentData?.platform;
  const raw = uaDataPlatform || navigator.platform || navigator.userAgent || '';
  return /Mac|iPhone|iPad|iPod/i.test(raw);
}

export function getSearchShortcutLabel(isMac = isMacPlatform()): string {
  return isMac ? '⌘K' : 'Ctrl K';
}

export function getPasteShortcutLabel(isMac = isMacPlatform()): string {
  return isMac ? '⌘V' : 'Ctrl+V';
}

export function getRunShortcutLabel(isMac = isMacPlatform()): string {
  return isMac ? '⌘↵' : 'Ctrl+↵';
}

export function useIsMac(): boolean {
  const [isMac, setIsMac] = useState(false);

  useEffect(() => {
    setIsMac(isMacPlatform());
  }, []);

  return isMac;
}

export function useSearchShortcutLabel(): string {
  const isMac = useIsMac();
  return getSearchShortcutLabel(isMac);
}
