// src/components/ui/tunisian-phone-input.tsx
import React from 'react';
import { cn } from '@/lib/utils'; // Assumes you have the cn utility from shadcn/ui

export interface TunisianPhoneInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  value: string | undefined;
  onValueChange: (value: string | undefined) => void;
}

const TunisianPhoneInput = React.forwardRef<HTMLInputElement, TunisianPhoneInputProps>(
  ({ className, value, onValueChange, disabled, ...props }, ref) => {
    
    // Formats the local number for better readability, e.g., "21 345 678"
    const formatLocalNumber = (num: string) => {
      const digits = num.replace(/\D/g, '');
      if (digits.length > 5) {
        return `${digits.slice(0, 2)} ${digits.slice(2, 5)} ${digits.slice(5, 8)}`;
      }
      if (digits.length > 2) {
        return `${digits.slice(0, 2)} ${digits.slice(2, 5)}`;
      }
      return digits;
    };
    
    // Gets only the local number (without +216)
    const localNumber = value ? value.replace('+216', '') : '';

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      // Allow only digits and limit to 8
      const inputValue = e.target.value.replace(/\D/g, '').slice(0, 8);
      
      // If not empty, prepend the country code. Otherwise, pass undefined.
      const newValue = inputValue ? `+216${inputValue}` : undefined;
      onValueChange(newValue);
    };

    return (
      <div
        className={cn(
          "flex h-10 w-full items-center rounded-md border border-input bg-background text-sm ring-offset-background",
          // This is key: mimics shadcn/ui input focus style on the container
          "focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2",
          // Mimics disabled style
          disabled && "cursor-not-allowed opacity-50"
        )}
      >
        <div className="flex h-full items-center justify-center px-3">
          <span className="text-muted-foreground">🇹🇳 +216</span>
        </div>
        <input
          type="tel"
          ref={ref}
          value={formatLocalNumber(localNumber)}
          onChange={handleChange}
          disabled={disabled}
          className={cn(
            // Core styles for the <input> element itself
            "h-full flex-1 bg-transparent p-0 pl-2 placeholder:text-muted-foreground",
            // Remove default browser styles for focus and border
            "focus-visible:outline-none focus-visible:ring-0 focus-visible:ring-offset-0 border-0",
            className
          )}
          {...props}
        />
      </div>
    );
  }
);
TunisianPhoneInput.displayName = 'TunisianPhoneInput';

export { TunisianPhoneInput };