import { Component, type ErrorInfo, type ReactNode } from "react";
import { StatusAction, StatusScreen } from "./StatusScreen";

/** Last-resort fallback so a rendering bug never leaves a blank black screen. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error("[miniapp] render failed", error, info.componentStack);
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <StatusScreen
        title="Something went wrong."
        action={<StatusAction onClick={() => window.location.reload()}>Reload</StatusAction>}
      >
        Please try again. Your bag is saved.
      </StatusScreen>
    );
  }
}
