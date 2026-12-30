'use client';

import { useEffect } from 'react';
import { SWRConfig } from 'swr';
import { AuthProvider } from '@/contexts/AuthContext';
import AuthModal from '@/components/Auth/AuthModal';
import AdBlockWall from '@/components/Shared/GoogleAdsense/AdBlockWall';
import CookieNotice from '@/components/Shared/CookieNotice';
import CountVisit from '@/components/Shared/CountVisit';
import MarketingPrompt from '@/components/Shared/MarketingPrompt';
import PromoPopup from '@/components/Shared/PromoPopup';
import { OFFER_URL } from '@/hooks/useOffer';
import { getStore } from '@/utils/freeDownloads';
import { keepVisitSource } from '@/utils/visitSource';

export default function Providers({ children, offer }) {
  // The root layout stays mounted, so this runs once per page load: the first page view
  useEffect(() => {
    keepVisitSource(getStore(), { address: window.location.href, referrer: document.referrer });
  }, []);

  return (
    <SWRConfig value={{ fallback: offer ? { [OFFER_URL]: offer } : {} }}>
    <AuthProvider>
      {/* First, so the page is counted before anything on it reports an action */}
      <CountVisit />
      {children}
      <CookieNotice />
      <MarketingPrompt />
      <PromoPopup />
      <AdBlockWall />
      <AuthModal />
    </AuthProvider>
    </SWRConfig>
  );
}
