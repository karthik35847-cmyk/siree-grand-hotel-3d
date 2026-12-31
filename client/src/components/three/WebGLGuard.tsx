import React, { useEffect, useState } from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends React.Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { fallback: React.ReactNode; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

export function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl =
      canvas.getContext('webgl2', { failIfMajorPerformanceCaveat: false }) ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(gl);
  } catch {
    return false;
  }
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(media.matches);
    const listener = (e: MediaQueryListEvent) => setReduced(e.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, []);

  return reduced;
}

interface WebGLGuardProps {
  fallback: React.ReactNode;
  children: React.ReactNode;
  allowReducedMotionFallback?: boolean;
}

export function WebGLGuard({
  fallback,
  children,
  allowReducedMotionFallback = false,
}: WebGLGuardProps) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    setSupported(detectWebGLSupport());
  }, []);

  if (supported === null) {
    return <>{fallback}</>;
  }

  if (!supported || (allowReducedMotionFallback && reducedMotion)) {
    return <>{fallback}</>;
  }

  return <CanvasErrorBoundary fallback={fallback}>{children}</CanvasErrorBoundary>;
}
