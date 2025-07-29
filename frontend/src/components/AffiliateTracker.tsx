// src/components/AffiliateTracker.tsx
'use client';

import { useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Cookies from 'js-cookie';

const AFFILIATE_COOKIE_NAME = 'affiliate_ref_code';

/**
 * A client component that checks for an affiliate 'ref' code in the URL
 * search parameters and sets a cookie if found. This component renders nothing.
 */
const AffiliateTracker = () => {
    const searchParams = useSearchParams();

    useEffect(() => {
        const refCode = searchParams?.get('ref');
        const existingCode = Cookies.get(AFFILIATE_COOKIE_NAME);

        if (refCode && !existingCode) {
            // Only set the cookie if it does not already exist (first click wins)
            Cookies.set(AFFILIATE_COOKIE_NAME, refCode, {
                expires: 30, // 30 days
                path: '/',
                sameSite: 'None',
                secure: true, // Modern browsers often allow this for localhost as well
            });
            // TODO: Add click tracking API call here for analytics
        }
        // If you want last-click wins, change the condition to always set the cookie
    }, [searchParams]); // Effect runs when search params change

    return null; // This component does not render any UI
};

export default AffiliateTracker;