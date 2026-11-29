'use client';

import { AuthProvider } from '@/contexts/AuthContext';
import AuthModal from '@/components/Auth/AuthModal';
import AdBlockWall from '@/components/Shared/GoogleAdsense/AdBlockWall';
import CookieNotice from '@/components/Shared/CookieNotice';
import MarketingPrompt from '@/components/Shared/MarketingPrompt';
import PromoPopup from '@/components/Shared/PromoPopup';

export default function Providers({ children }) {
  return (
    <AuthProvider>
      {children}
      <CookieNotice />
      <MarketingPrompt />
      <PromoPopup />
      <AdBlockWall />
      <AuthModal />
    </AuthProvider>
  );
}
