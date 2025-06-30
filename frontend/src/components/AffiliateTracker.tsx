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
        const refCode = searchParams.get('ref');

        if (refCode) {
            // For the cookie to be sent with cross-origin API requests (e.g., from
            // localhost:3000 to localhost:8000), it must have SameSite='None'.
            // Browsers require cookies with SameSite='None' to also have the Secure attribute.
            Cookies.set(AFFILIATE_COOKIE_NAME, refCode, {
                expires: 30, // 30 days
                path: '/',
                sameSite: 'None',
                secure: true, // Modern browsers often allow this for localhost as well
            });
        }
    }, [searchParams]); // Effect runs when search params change

    return null; // This component does not render any UI
};

export default AffiliateTracker;