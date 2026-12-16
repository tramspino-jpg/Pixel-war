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
        <div className="w-full h-full min-h-screen lobby-aurora-bg relative flex items-center justify-center p-4">
          <div className="pointer-events-none fixed inset-0 lobby-grid-overlay opacity-70" />
          <div className="relative z-10 w-full max-w-md vip-glass-card border-[#ff4d4f]/50 p-6 sm:p-7 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-[#341016] border border-[#ff4d4f]/70 flex items-center justify-center shadow-[0_0_24px_rgba(255,77,79,0.28)]">
              <AlertTriangle className="w-7 h-7 text-[#ff8787]" />
            </div>
            <div className="space-y-1.5">
              <h1 className="font-arcade text-xl font-bold text-[#ffd43b] tracking-wide">
                HỆ THỐNG GẶP SỰ CỐ
              </h1>
              <p className="text-xs sm:text-sm text-[#e7d4d8]/90 leading-relaxed break-words">
                {this.state.errorMessage}
              </p>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="pixel-btn play-cta w-full min-h-[44px] py-2.5 font-arcade font-bold text-sm flex items-center justify-center gap-2"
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
