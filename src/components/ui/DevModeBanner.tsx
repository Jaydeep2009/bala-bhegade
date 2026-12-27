import React from 'react';

export interface DevModeBannerProps {
  className?: string;
}

export const DevModeBanner: React.FC<DevModeBannerProps> = () => {
  // Portal backend runs on Cloudflare D1 & KV via /api/cms/*; no dev banner needed.
  return null;
};

export default DevModeBanner;
