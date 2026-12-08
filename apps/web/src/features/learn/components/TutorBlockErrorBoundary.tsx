import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle } from 'lucide-react';

export interface TutorBlockErrorBoundaryProps {
  fallbackTitle: string;
  rawCode?: string;
  children: ReactNode;
}

interface TutorBlockErrorBoundaryState {
  hasError: boolean;
}

/**
 * 单卡熔断边界：保证任意动态可视化卡片或交互卡片异常时只局部降级，不影响聊天上下文。
 */
export class TutorBlockErrorBoundary extends Component<
  TutorBlockErrorBoundaryProps,
  TutorBlockErrorBoundaryState
> {
  constructor(props: TutorBlockErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): TutorBlockErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // 局部降级展示，避免向全局泄露堆栈
  }

  render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="my-2.5 rounded-xl border border-amber-200/90 bg-amber-50/75 p-3 text-[12px] text-amber-900">
        <div className="flex items-center gap-2 font-medium">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-600" />
          <span>{this.props.fallbackTitle}渲染异常，已安全降级展示原始数据</span>
        </div>
        {this.props.rawCode && (
          <details className="mt-2">
            <summary className="cursor-pointer text-[11.5px] font-medium text-amber-800 hover:underline">
              查看原始结构数据
            </summary>
            <pre className="mt-2 max-h-56 overflow-auto rounded-lg border border-slate-800/80 bg-[#0d1117] p-2.5 font-mono text-[11px] leading-relaxed text-slate-200">
              <code>{this.props.rawCode}</code>
            </pre>
          </details>
        )}
      </div>
    );
  }
}
