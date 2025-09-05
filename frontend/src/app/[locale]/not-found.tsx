'use client'
import React from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button'
import { SearchX } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-background">
      <div className="w-full max-w-md space-y-6 p-4">
        <Card className="shadow-lg border-border">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <SearchX className="h-16 w-16 text-muted-foreground" />
            </div>
            <CardTitle className="text-2xl font-bold text-foreground">Page Not Found</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-muted-foreground">
              Could not find the requested resource
            </p>
            <Button 
              variant="outline" 
              onClick={() => (window.location.href = '/')}
            >
              Back to home
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
