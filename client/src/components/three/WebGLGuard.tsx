import React, { useState } from 'react';
import { detectWebGLSupport, usePrefersReducedMotion } from '../../utils/webgl';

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
  const [supported] = useState<boolean>(() => detectWebGLSupport());
  const reducedMotion = usePrefersReducedMotion();

  if (!supported || (allowReducedMotionFallback && reducedMotion)) {
    return <>{fallback}</>;
  }

  return <CanvasErrorBoundary fallback={fallback}>{children}</CanvasErrorBoundary>;
}
