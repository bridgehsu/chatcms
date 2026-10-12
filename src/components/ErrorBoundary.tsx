import { Component, type ErrorInfo, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { error: Error | null };

/** 捕获渲染期错误，避免整窗白屏 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[ErrorBoundary]", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div
        style={{
          padding: 24,
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          color: "var(--text, #111)",
          maxWidth: 640,
        }}
      >
        <h1 style={{ fontSize: 18, margin: "0 0 8px" }}>页面渲染出错</h1>
        <p style={{ margin: "0 0 12px", color: "var(--text-dim, #666)" }}>
          {this.state.error.message || String(this.state.error)}
        </p>
        <button
          type="button"
          onClick={() => {
            this.setState({ error: null });
            window.location.hash = "#/chat";
            window.location.reload();
          }}
        >
          回到会话并刷新
        </button>
      </div>
    );
  }
}

export default ErrorBoundary;
