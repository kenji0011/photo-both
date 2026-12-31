import { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  message: string;
}

const CHUNK_RELOAD_KEY = 'koma-booth-chunk-reload-at';

function isChunkLoadError(error: unknown): boolean {
  const msg =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : String(error ?? '');
  return /dynamically imported module|importing a module script failed|loading chunk|failed to fetch/i.test(
    msg,
  );
}

export function tryRecoverFromChunkError(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const lastReload = Number(window.sessionStorage.getItem(CHUNK_RELOAD_KEY) ?? '0');
    // Guard against infinite reload loops: at most one auto-reload per 30 seconds
    if (Date.now() - lastReload < 30_000) {
      return false;
    }
    window.sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'Unexpected error while loading the booth.',
    };
  }

  componentDidCatch(error: Error, _info: ErrorInfo): void {
    if (isChunkLoadError(error)) {
      tryRecoverFromChunkError();
    }
  }

  handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-[100svh] w-full items-center justify-center bg-[#F4F1EA] px-5 py-10 text-[#181715]">
        <div className="w-full max-w-md rounded-[24px] border border-[#181715]/12 bg-[#FAF9F6] p-7 text-center shadow-[0_20px_50px_-24px_rgba(24,23,21,0.3)]">
          <p className="font-mono text-[10px] tracking-[0.14em] text-[#D9381E] uppercase">
            KOMA Booth
          </p>
          <h1 className="mt-2 font-editorial text-[32px] leading-tight text-[#181715]">
            Something hiccuped.
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#57534C]">
            A fresh update or browser hiccup interrupted this screen. Tap reload
            to jump right back into the booth.
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="tactile-btn mt-6 inline-flex h-11 items-center justify-center rounded-full border border-[#181715] bg-[#181715] px-6 text-xs font-medium text-[#F4F1EA] hover:bg-[#262421] cursor-pointer"
          >
            Reload booth
          </button>
          {this.state.message && (
            <p className="mt-4 break-words font-mono text-[10px] text-[#8E8980]">
              {this.state.message}
            </p>
          )}
        </div>
      </div>
    );
  }
}
