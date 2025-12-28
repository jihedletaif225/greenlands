// frontend/src/components/shared/order/order-timeline.tsx
'use client';

import React from 'react';
import { getOrderTimeline } from '@/lib/order-status-utils';
import { Check, Circle, Clock } from 'lucide-react';

interface OrderTimelineProps {
  currentStatus: string;
  className?: string;
}

export default function OrderTimeline({ currentStatus, className = '' }: OrderTimelineProps) {
  const timeline = getOrderTimeline(currentStatus);

  return (
    <div className={`space-y-4 ${className}`}>
      <h3 className="text-lg font-semibold text-foreground mb-4">Order Progress</h3>
      
      <div className="relative">
        {timeline.map((step, index) => {
          const isLast = index === timeline.length - 1;
          
          return (
            <div key={step.status} className="relative flex items-center">
              {/* Timeline line */}
              {!isLast && (
                <div 
                  className={`
                    absolute left-4 top-8 w-0.5 h-8 
                    ${step.completed ? 'bg-green-500' : 'bg-gray-200'}
                  `} 
                />
              )}
              
              {/* Status indicator */}
              <div className="relative flex items-center">
                <div 
                  className={`
                    flex items-center justify-center w-8 h-8 rounded-full border-2 
                    ${step.completed 
                      ? 'bg-green-500 border-green-500 text-white' 
                      : step.current 
                        ? 'bg-blue-500 border-blue-500 text-white' 
                        : 'bg-white border-gray-300 text-gray-400'
                    }
                  `}
                >
                  {step.completed ? (
                    <Check className="h-4 w-4" />
                  ) : step.current ? (
                    <Clock className="h-4 w-4" />
                  ) : (
                    <Circle className="h-4 w-4" />
                  )}
                </div>
                
                {/* Status label */}
                <div className="ml-4">
                  <p 
                    className={`
                      text-sm font-medium 
                      ${step.completed || step.current 
                        ? 'text-foreground' 
                        : 'text-muted-foreground'
                      }
                    `}
                  >
                    {step.label}
                  </p>
                  {step.current && (
                    <p className="text-xs text-blue-600 mt-1">
                      Current status
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}