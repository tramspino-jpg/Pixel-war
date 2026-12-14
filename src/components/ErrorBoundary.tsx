import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let msg = error.message || 'Đã xảy ra lỗi không mong muốn.';
    try {
      const parsed = JSON.parse(msg);
      if (parsed && typeof parsed.error === 'string') {
        msg = `Lỗi đồng bộ dữ liệu (${parsed.operationType || 'firebase'}): ${parsed.error}`;
      }
    } catch {
      // keep raw message
    }
    return { hasError: true, errorMessage: msg };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-full min-h-screen lobby-aurora-bg flex items-center justify-center p-4">
          <div className="w-full max-w-md pixel-panel bg-[#1e1518] border-[#ff4d4f] p-6 text-center space-y-4">
            <div className="mx-auto w-12 h-12 rounded-full bg-[#ff4d4f]/20 border-2 border-[#ff4d4f] flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-[#ff8787]" />
            </div>
            <h1 className="font-arcade text-xl font-bold text-[#ffd43b]">
              HỆ THỐNG GẶP SỰ CỐ
            </h1>
            <p className="text-xs sm:text-sm text-[#e7d4d8] leading-relaxed break-words">
              {this.state.errorMessage}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="pixel-btn w-full py-2.5 bg-[#ffd43b] text-[#111412] font-bold text-sm flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>TẢI LẠI TRÒ CHƠI</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
