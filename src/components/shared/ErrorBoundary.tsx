import {AlertTriangle, RotateCcw} from 'lucide-react';
import * as React from 'react';
import {Button} from '@/components/ui/button';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected rendering error occurred.',
    };
  }

  public override componentDidCatch(error: Error): void {
    console.error('[Global Pulse ErrorBoundary]', error);
  }

  private handleReset = () => {
    this.setState({hasError: false, message: ''});
  };

  public override render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-[320px] flex-col items-center justify-center rounded-lg border border-border bg-card p-8 text-center"
        >
          <AlertTriangle className="mb-3 h-6 w-6 text-destructive" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-foreground">
            Display error encountered
          </h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">{this.state.message}</p>
          <Button variant="outline" size="sm" className="mt-5" onClick={this.handleReset}>
            <RotateCcw className="h-3.5 w-3.5" />
            Retry view
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
