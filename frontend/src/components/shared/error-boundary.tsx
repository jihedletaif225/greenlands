'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { AlertCircle } from 'lucide-react';

interface Props {
    children: ReactNode;
    fallback?: ReactNode;
    sectionName?: string;
}

interface State {
    hasError: boolean;
    error?: Error;
}

export default class ErrorBoundary extends Component<Props, State> {
    public state: State = {
        hasError: false,
    };

    public static getDerivedStateFromError(error: Error): State {
        return { hasError: true, error };
    }

    public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
        console.error('Uncaught error:', error, errorInfo);
    }

    public render() {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return (
                <div className="p-4 border border-red-200 rounded-lg bg-red-50 flex flex-col items-center justify-center gap-2 text-red-800 h-full min-h-[100px]">
                    <AlertCircle className="h-6 w-6" />
                    <p className="text-sm font-medium">
                        Failed to load {this.props.sectionName || 'section'}.
                    </p>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => this.setState({ hasError: false })}
                        className="mt-2 bg-white hover:bg-red-50 border-red-200 text-red-700"
                    >
                        Retry
                    </Button>
                </div>
            );
        }

        return this.props.children;
    }
}
