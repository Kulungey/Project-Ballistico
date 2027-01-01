import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error?.message || 'Unexpected UI error.' };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Handled gracefully by fallback UI
  }

  handleReset = () => {
    this.setState({ hasError: false, message: '' });
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-screen w-full pitch-backdrop flex items-center justify-center p-6">
        <div className="sketch-modal max-w-md w-full p-6 text-[#161513] flex flex-col gap-3">
          <div className="font-mono text-[10px] font-bold text-[#57534a]">DISPLAY RECOVERY</div>
          <h1 className="font-display text-3xl font-bold leading-tight">STOPPAGE ON THE PITCH</h1>
          <p className="text-xs leading-relaxed">
            A display issue interrupted this screen. Your saved career is safe in browser storage.
          </p>
          <p className="border border-[#161513] bg-[#e3dac6] px-2.5 py-1.5 font-mono text-[10px] break-words">
            {this.state.message}
          </p>
          <div className="flex gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleReset}
              className="sketch-btn-primary flex-1 py-2 font-mono text-xs font-bold"
            >
              Try Again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="sketch-btn flex-1 py-2 font-mono text-xs font-bold"
            >
              Reload App
            </button>
          </div>
        </div>
      </div>
    );
  }
}
