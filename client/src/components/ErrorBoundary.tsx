import React, { Component, ReactNode } from "react";

type Props = { resetKey: string; children: ReactNode };

/** Catches render errors, and page code that fails to download after a new release. */
class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidUpdate(previous: Props) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" className="page py-20">
        <h1 className="title text-4xl">This page stopped working</h1>
        <p className="mt-3 text-lg text-muted">
          Reloading usually fixes it. Anything you were writing is kept on this device.
        </p>
        <button type="button" className="btn btn-solid mt-6" onClick={() => window.location.reload()}>
          Reload the page
        </button>
      </div>
    );
  }
}

export default ErrorBoundary;
