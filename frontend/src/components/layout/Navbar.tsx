// src/components/layout/Navbar.tsx
'use client';

import React, {
  useState,
  FormEvent,
  ChangeEvent,
  useEffect,
  useRef,
  useCallback,
  Suspense, // Keep Suspense
} from 'react';
import Link from 'next/link';
import Image from 'next/image'; // Use Next.js Image for optimization
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { FiMapPin, FiSearch, FiShoppingCart, FiGlobe } from 'react-icons/fi';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import api from '@/utils/axios'; // Use configured instance
import debounce from 'lodash.debounce';
import styles from './Navbar.module.css'; // Using CSS Modules primarily

// --- Types ---
interface Category {
  id: number | string;
  name: string;
  slug: string;
}

// --- Helper: Get Dashboard Path ---
// Pure function, can be outside the component
const getDashboardPath = (role: string | undefined): string => {
  switch (role?.toLowerCase()) { // Use lowercase for robustness
    case 'admin': return '/dashboard/admin';
    case 'vendor': return '/dashboard/vendor';
    case 'affiliate': return '/dashboard/affiliate';
    case 'customer':
    default: return '/dashboard/customer';
  }
};

// --- Main Navbar Content Component ---
function NavbarContent() {
  // --- Hooks ---
  const { isAuthenticated: derivedIsAuthenticated, user, logout } = useAuth(); // Get derived value for comparison if needed
  const { getItemCount } = useCart();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // --- State ---
  // Initialize state from URL search params on initial client render
  const [searchTerm, setSearchTerm] = useState(() => searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(() => searchParams.get('category__slug') || 'all');
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isAccountFlyoutOpen, setIsAccountFlyoutOpen] = useState(false);

  // --- Refs ---
  const accountFlyoutTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // --- Derived Values ---
  const cartCount = getItemCount(); // Get cart count

  // --- Data Fetching ---
  useEffect(() => {
    const fetchCategories = async () => {
      setCategoriesLoading(true);
      setCategoriesError(null);
      try {
        // Use the configured 'api' instance
        const response = await api.get('/categories/');
        const data: Category[] = response.data?.results || response.data || [];
        setCategories(data);
        console.log("[Navbar] Categories fetched successfully.");
      } catch (err: any) {
        console.error("[Navbar] Category fetch error:", err);
        const message = err.response?.data?.detail || err.message || 'Could not load categories.';
        setCategoriesError(message);
      } finally {
        setCategoriesLoading(false);
      }
    };
    fetchCategories();
  }, []); // Fetch only on mount

  // --- URL Update Logic ---

  // Function to navigate to products page with current filters (using replace)
  const navigateToFilteredProducts = useCallback((currentSearch: string, currentCategorySlug: string) => {
    const queryParams = new URLSearchParams();
    if (currentSearch.trim()) {
      queryParams.set('search', currentSearch.trim());
    }
    if (currentCategorySlug && currentCategorySlug !== 'all') {
      queryParams.set('category__slug', currentCategorySlug);
    }
    const queryString = queryParams.toString();
    const targetUrl = `/products${queryString ? `?${queryString}` : ''}`;

    console.log(`[Navbar] Navigating (replace) to: ${targetUrl}`);
    router.replace(targetUrl, { scroll: false }); // Use replace for filter changes

  }, [router]); // Dependency: router

  // Debounced version for applying filters via URL change
  const debouncedNavigate = useRef(
    debounce((search: string, categorySlug: string) => {
      navigateToFilteredProducts(search, categorySlug);
    }, 500) // 500ms debounce
  ).current;

  // Effect to trigger debounced navigation ONLY when on the /products page
  useEffect(() => {
    if (pathname === '/products') {
      const currentUrlSearch = searchParams.get('search') || '';
      const currentUrlCategory = searchParams.get('category__slug') || 'all';

      if (searchTerm !== currentUrlSearch || selectedCategory !== currentUrlCategory) {
        console.log(`[Navbar /products] State changed. Debouncing URL update.`);
        debouncedNavigate(searchTerm, selectedCategory);
      } else {
        debouncedNavigate.cancel(); // Cancel if state matches URL
      }
    } else {
      // If not on /products, cancel any pending navigation from filter changes
      debouncedNavigate.cancel();
    }

    // Cleanup debounce on unmount or before next run
    return () => {
      debouncedNavigate.cancel();
    };
  }, [searchTerm, selectedCategory, pathname, searchParams, debouncedNavigate]);

  // Effect to Sync Navbar state FROM URL changes (e.g., back/forward)
  useEffect(() => {
    const urlSearch = searchParams.get('search') || '';
    const urlCategorySlug = searchParams.get('category__slug') || 'all';

    // Update state only if it differs from the URL to prevent loops
    if (urlSearch !== searchTerm) {
      setSearchTerm(urlSearch);
    }
    if (urlCategorySlug !== selectedCategory) {
      setSelectedCategory(urlCategorySlug);
    }
    // This effect ONLY depends on searchParams to react to URL changes
  }, [searchParams]); // Removed searchTerm, selectedCategory to prevent loops


  // --- Event Handlers ---
  const handleSearchChange = useCallback((event: ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(event.target.value); // Update state, useEffect handles URL update
  }, []); // No dependencies needed

  const handleCategoryChange = useCallback((event: ChangeEvent<HTMLSelectElement>) => {
    setSelectedCategory(event.target.value); // Update state, useEffect handles URL update
  }, []); // No dependencies needed

  // Handle explicit search submission (Enter key or button click)
  const handleSearchSubmit = useCallback((event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    debouncedNavigate.cancel(); // Cancel pending debounce

    const queryParams = new URLSearchParams();
    if (searchTerm.trim()) {
      queryParams.set('search', searchTerm.trim());
    }
    if (selectedCategory && selectedCategory !== 'all') {
      queryParams.set('category__slug', selectedCategory);
    }
    const queryString = queryParams.toString();
    const targetUrl = `/products${queryString ? `?${queryString}` : ''}`;

    console.log(`[Navbar] Navigating (push) to: ${targetUrl}`);
    router.push(targetUrl); // Use push for explicit search action
  }, [searchTerm, selectedCategory, router, debouncedNavigate]); // Dependencies

  // Handle Logout
  const handleLogout = useCallback(async () => {
    setIsLoggingOut(true);
    setLogoutError(null);
    try {
      await logout(); // Call logout from AuthContext
      // AuthContext handles redirection
      console.log("[Navbar] Logout successful.");
      setIsAccountFlyoutOpen(false); // Close flyout on logout
    } catch (err) {
      console.error("[Navbar] Logout error:", err);
      setLogoutError("Logout failed. Please try again.");
    } finally {
      setIsLoggingOut(false);
    }
  }, [logout]); // Dependency: logout function from context

  // --- Flyout Handlers ---
  const openAccountFlyout = useCallback(() => {
    if (accountFlyoutTimeoutRef.current) {
      clearTimeout(accountFlyoutTimeoutRef.current);
      accountFlyoutTimeoutRef.current = null;
    }
    setIsAccountFlyoutOpen(true);
  }, []);

  const closeAccountFlyout = useCallback((immediate = false) => {
    if (accountFlyoutTimeoutRef.current) {
      clearTimeout(accountFlyoutTimeoutRef.current);
    }
    if (immediate) {
      setIsAccountFlyoutOpen(false);
    } else {
      // Delay closing to allow moving mouse between link and flyout
      accountFlyoutTimeoutRef.current = setTimeout(() => {
        setIsAccountFlyoutOpen(false);
      }, 200); // Adjust delay as needed
    }
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (accountFlyoutTimeoutRef.current) {
        clearTimeout(accountFlyoutTimeoutRef.current);
      }
    };
  }, []);

  // --- Helper: Get Category Label ---
  const getSelectedCategoryLabel = useCallback((): string => {
    if (selectedCategory === 'all' || categoriesLoading || !categories) {
      return 'All';
    }
    const foundCategory = categories.find(cat => cat.slug === selectedCategory);
    return foundCategory ? foundCategory.name : 'All';
  }, [selectedCategory, categories, categoriesLoading]); // Dependencies

  // --- Robust Link Calculation (Core Fix) ---
  let finalAccountHref: string;
  let accountAriaLabel: string;
  let finalOrdersHref: string;

  if (user) {
    // User object exists: Authenticated, use role for paths
    const basePath = getDashboardPath(user.role); // Calculate base path once
    finalAccountHref = basePath;
    finalOrdersHref = `${basePath}/orders`;
    accountAriaLabel = `Hello, ${user.username}. View your account and lists.`;
  } else {
    // User object is null: Not authenticated, link to login
    finalAccountHref = "/login";
    finalOrdersHref = "/login"; // Orders link should also go to login
    accountAriaLabel = 'Sign in or view account and lists';
  }

  // --- Logging for Verification ---
  console.log('[Navbar] Render Check:', {
      derivedIsAuthenticated: derivedIsAuthenticated,
      userExists: !!user,
      userRole: user?.role,
      finalAccountHref: finalAccountHref,
      finalOrdersHref: finalOrdersHref
  });

  // --- Render ---
  return (
    <nav className={styles.navBelt} id="nav-belt">
      {/* Left Section */}
      <div className={styles.navLeft}>
        <Link href="/" className={styles.logoLink} aria-label="Greenlands Homepage">
          {/* Using Next.js Image for optimization. Ensure width/height are appropriate */}
          {/* Reverted to CSS Module class for consistency within this file */}
          <Image
            // Replace with your actual logo path in /public
            src="https://www.earth.com/assets/_next/image/?url=https%3A%2F%2Fcff2.earth.com%2Fuploads%2F2024%2F02%2F13130502%2Fgreenland-becoming-green_plants_vegetation_transformation_1m-1400x850.jpg&w=1200&q=75" // EXAMPLE PATH - CREATE THIS FILE
            alt="Greenlands Homepage"
            className={styles.logoImage} // Use CSS Module class
            width={100} // Specify width (adjust as needed)
            height={10} // Specify height (adjust as needed)
            priority // Load logo eagerly as it's critical LCP element
          />
        </Link>

        {/* Location Button (Example) */}
        <button className={styles.locationBtn} aria-label="Deliver to Tunisia">
          <FiMapPin size={16} className={styles.locationIcon} aria-hidden="true" />
          <div>
            <span className={styles.locLine1}>Deliver to</span>
            <span className={styles.locLine2}>Tunisia</span>
          </div>
        </button>
      </div>

      {/* Fill Section (Search) */}
      <div className={styles.navFill}>
        <form className={styles.searchForm} onSubmit={handleSearchSubmit} role="search" aria-label="Search Greenlands">
           {/* Category Dropdown */}
           <div className={styles.searchDropdownContainer}>
             <span className={styles.searchDropdownLabel} id="searchDropdownDescription">
               {getSelectedCategoryLabel()}
             </span>
             <span className={styles.searchDropdownIcon} aria-hidden="true"></span>
             <select
               className={styles.searchDropdown}
               value={selectedCategory}
               onChange={handleCategoryChange}
               disabled={categoriesLoading || !!categoriesError}
               aria-label="Select category"
               title={categoriesError ?? (categoriesLoading ? "Loading categories..." : "Select category")}
               aria-describedby="searchDropdownDescription"
             >
               <option value="all">All</option>
               {categories.map((cat) => (
                 <option key={cat.id} value={cat.slug}>
                   {cat.name}
                 </option>
               ))}
             </select>
          </div>
           {/* Search Input */}
           <input
            type="text"
            id="twotabsearchtextbox"
            className={styles.searchInput}
            placeholder={categoriesError ? "Search unavailable" : "Search Greenlands..."}
            value={searchTerm}
            onChange={handleSearchChange}
            aria-label="Search Greenlands" // More specific label
            disabled={!!categoriesError || categoriesLoading}
          />
           {/* Submit Button */}
           <button type="submit" className={styles.searchSubmit} aria-label="Go" disabled={!!categoriesError || categoriesLoading}>
            <FiSearch size={22} color="#111" />
          </button>
        </form>
         {/* Optional: Display category loading/error status */}
         {/* {categoriesLoading && <span className={styles.categoryStatus}>Loading categories...</span>} */}
         {/* {categoriesError && <span className={styles.categoryStatusError}>Error loading categories!</span>} */}
      </div>

      {/* Right Section */}
      <div className={styles.navRight}>
        {/* Language Selector (Example) */}
        <button className={styles.languageSelector} aria-label="Choose a language for shopping. Current language: English">
           <FiGlobe size={18} style={{marginRight: '4px'}}/>
           <span className={styles.languageCode}>EN</span>
           <span className={styles.languageArrow} aria-hidden="true"></span>
        </button>

        {/* Account & Flyout */}
        <div className={styles.accountContainer} onMouseEnter={openAccountFlyout} onMouseLeave={() => closeAccountFlyout()}>
          <Link
            href={finalAccountHref} // Use robust href
            className={styles.accountLink}
            aria-label={accountAriaLabel} // Use dynamic aria-label
          >
            <span className={styles.line1}>
              {user ? `Hello, ${user.username}` : 'Hello, sign in'}
            </span>
            <span className={styles.line2}>
              Account & Lists
              <span className={styles.line2Arrow} aria-hidden="true"></span>
            </span>
          </Link>
          {/* Flyout */}
           <div
             className={`${styles.accountFlyout} ${isAccountFlyoutOpen ? styles.accountFlyoutVisible : ''}`}
             onMouseEnter={openAccountFlyout} // Keep flyout open when mouse enters it
             onMouseLeave={() => closeAccountFlyout()} // Close when mouse leaves flyout
           >
              {user ? ( // Content shown when logged in
               <>
                 <div className={styles.flyoutSection}>
                   <h3 className={styles.flyoutTitle}>Your Account</h3>
                   {/* Use the correctly calculated base path */}
                   <Link href={finalAccountHref} className={styles.flyoutLink} onClick={() => closeAccountFlyout(true)}>Your Dashboard</Link>
                   <Link href={`${finalAccountHref}/profile`} className={styles.flyoutLink} onClick={() => closeAccountFlyout(true)}>Account Settings</Link>
                   {/* Add Link to Affiliate Products Page */}
                   {/* <li> */}
                       <Link href="/affiliate/products" className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100">
                           Affiliate Products
                       </Link>
                   {/* </li> */}
                   <Link href={finalOrdersHref} className={styles.flyoutLink} onClick={() => closeAccountFlyout(true)}>Your Orders</Link>
                 </div>
                 <div className={styles.flyoutSeparator}></div>
                 <button onClick={handleLogout} disabled={isLoggingOut} className={styles.flyoutButton}>
                    {isLoggingOut ? 'Signing Out...' : 'Sign Out'}
                 </button>
                 {logoutError && <p className={styles.flyoutError}>{logoutError}</p>}
               </>
             ) : ( // Content shown when logged out
               <>
                 <div className={styles.flyoutSectionCentered}>
                    <Link href="/login" className={styles.flyoutSignInButton} onClick={() => closeAccountFlyout(true)}>Sign in</Link>
                    <p className={styles.flyoutNewCustomer}>
                        New customer? <Link href="/register" className={styles.flyoutStartHereLink} onClick={() => closeAccountFlyout(true)}>Start here.</Link>
                    </p>
                 </div>
               </>
             )}
           </div>
         </div>

         {/* Orders Link */}
        <Link href={finalOrdersHref} className={styles.ordersLink}>
            <span className={styles.line1}>Returns</span>
            <span className={styles.line2}>& Orders</span>
        </Link>

         {/* Cart Link */}
        <Link href="/cart" className={styles.cartLink} aria-label={`${cartCount} items in cart`}>
          <div className={styles.cartIconContainer}>
            {/* Show count only if > 0 for cleaner look */}
            {cartCount > 0 && <span className={styles.cartCount} aria-hidden="true">{cartCount}</span>}
            <FiShoppingCart className={styles.cartIcon} aria-hidden="true" />
          </div>
          <span className={styles.cartText}>Cart</span>
        </Link>
      </div>
    </nav>
  );
}

// --- Default Export with Suspense ---
// Wrap NavbarContent in Suspense because it uses useSearchParams
export default function Navbar() {
  return (
    <Suspense fallback={<nav className={styles.navBeltFallback}>Loading Navigation...</nav>}>
      <NavbarContent />
    </Suspense>
  );
}
