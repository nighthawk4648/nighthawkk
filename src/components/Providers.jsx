'use client';

import { SWRConfig } from 'swr';
import { AuthProvider } from '@/contexts/AuthContext';
import AuthModal from '@/components/Auth/AuthModal';
import AdBlockWall from '@/components/Shared/GoogleAdsense/AdBlockWall';
import CookieNotice from '@/components/Shared/CookieNotice';
import MarketingPrompt from '@/components/Shared/MarketingPrompt';
import PromoPopup from '@/components/Shared/PromoPopup';
import { OFFER_URL } from '@/hooks/useOffer';

export default function Providers({ children, offer }) {
  return (
    <SWRConfig value={{ fallback: offer ? { [OFFER_URL]: offer } : {} }}>
    <AuthProvider>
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
