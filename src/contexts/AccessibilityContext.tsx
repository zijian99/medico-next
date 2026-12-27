import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type FontScale = 'standard' | 'large' | 'xl';

interface AccessibilityPrefs {
  fontScale: FontScale;
  highContrast: boolean;
  reducedMotion: boolean;
}

interface AccessibilityContextValue extends AccessibilityPrefs {
  setFontScale: (scale: FontScale) => void;
  toggleHighContrast: () => void;
  toggleReducedMotion: () => void;
  resetPrefs: () => void;
}

const PREFS_KEY = 'medico_a11y_prefs_v1';

const defaultPrefs: AccessibilityPrefs = {
  fontScale: 'standard',
  highContrast: false,
  reducedMotion: false,
};

function readSavedPrefs(): AccessibilityPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return defaultPrefs;
    const parsed = JSON.parse(raw) as Partial<AccessibilityPrefs>;
    return {
      fontScale:
        parsed.fontScale === 'large' || parsed.fontScale === 'xl'
          ? parsed.fontScale
          : 'standard',
      highContrast: Boolean(parsed.highContrast),
      reducedMotion: Boolean(parsed.reducedMotion),
    };
  } catch {
    return defaultPrefs;
  }
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<AccessibilityPrefs>(readSavedPrefs);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.fontScale = prefs.fontScale;
    root.dataset.contrast = prefs.highContrast ? 'high' : 'normal';
    root.dataset.reducedMotion = prefs.reducedMotion ? 'true' : 'false';
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // 忽略隐私浏览模式下的存储写入异常
    }
  }, [prefs]);

  const value = useMemo<AccessibilityContextValue>(
    () => ({
      ...prefs,
      setFontScale: (fontScale) => setPrefs((prev) => ({ ...prev, fontScale })),
      toggleHighContrast: () =>
        setPrefs((prev) => ({ ...prev, highContrast: !prev.highContrast })),
      toggleReducedMotion: () =>
        setPrefs((prev) => ({ ...prev, reducedMotion: !prev.reducedMotion })),
      resetPrefs: () => setPrefs(defaultPrefs),
    }),
    [prefs]
  );

  return (
    <AccessibilityContext.Provider value={value}>
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) throw new Error('useAccessibility must be used inside AccessibilityProvider.');
  return ctx;
}
