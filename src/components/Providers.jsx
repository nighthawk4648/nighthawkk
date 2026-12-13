'use client';

import { AuthProvider } from '@/contexts/AuthContext';
import AuthModal from '@/components/Auth/AuthModal';
import AdBlockWall from '@/components/Shared/GoogleAdsense/AdBlockWall';
import CookieNotice from '@/components/Shared/CookieNotice';
import MarketingPrompt from '@/components/Shared/MarketingPrompt';
// PromoPopup (src/components/Shared/PromoPopup.jsx) is off between promotions: give it a new image and KEY, then render it below again

export default function Providers({ children }) {
  return (
    <AuthProvider>
      {children}
      <CookieNotice />
      <MarketingPrompt />
      <AdBlockWall />
      <AuthModal />
    </AuthProvider>
  );
}
