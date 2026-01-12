import React from 'react'
import { Star } from 'lucide-react'

export default function Rating({
  rating = 0,
  size = 4,
  count,
  className,
  colorClass = "text-primary fill-primary"
}: {
  rating: number
  size?: number
  count?: number
  className?: string
  colorClass?: string
}) {
  const fullStars = Math.floor(rating)
  const partialStar = rating % 1
  const emptyStars = 5 - Math.ceil(rating)

  return (
    <div className={`flex items-center gap-1 ${className}`}>
      <div
        className='flex items-center'
        aria-label={`Rating: ${rating} out of 5 stars`}
      >
        {[...Array(fullStars)].map((_, i) => (
          <Star
            key={`full-${i}`}
            className={`w-${size} h-${size} ${colorClass}`}
          />
        ))}
        {partialStar > 0 && (
          <div className='relative'>
            <Star className={`w-${size} h-${size} text-muted-foreground`} />
            <div
              className='absolute top-0 left-0 overflow-hidden'
              style={{ width: `${partialStar * 100}%` }}
            >
              <Star className={`w-${size} h-${size} ${colorClass}`} />
            </div>
          </div>
        )}
        {[...Array(emptyStars)].map((_, i) => (
          <Star
            key={`empty-${i}`}
            className={`w-${size} h-${size} text-muted-foreground`}
          />
        ))}
      </div>
      {count !== undefined && (
        <span className="text-xs text-muted-foreground ml-1">({count})</span>
      )}
    </div>
  )
}
