'use client';

import { AuthProvider } from '@/contexts/AuthContext';
import AuthModal from '@/components/Auth/AuthModal';
import AdBlockWall from '@/components/Shared/GoogleAdsense/AdBlockWall';
import CookieNotice from '@/components/Shared/CookieNotice';

export default function Providers({ children }) {
  return (
    <AuthProvider>
      {children}
      <CookieNotice />
      <AdBlockWall />
      <AuthModal />
    </AuthProvider>
  );
}
