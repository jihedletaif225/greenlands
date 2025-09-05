'use client'
import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button'
import { AlertTriangle } from 'lucide-react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error
  reset: () => void
}) {
  return (
    <div className="flex justify-center items-center min-h-screen bg-background">
      <div className="w-full max-w-md space-y-6 p-4">
        <Card className="shadow-lg border-border">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <AlertTriangle className="h-16 w-16 text-destructive" />
            </div>
            <CardTitle className="text-2xl font-bold text-foreground">Something went wrong!</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-destructive font-medium">{error.message}</p>
            <div className="flex gap-2 justify-center">
              <Button variant="outline" onClick={() => reset()}>
                Try again
              </Button>
              <Button 
                variant="outline" 
                onClick={() => (window.location.href = '/')}
              >
                Back To Home
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
