import React from 'react';

export interface LotusIconProps {
  className?: string;
  variant?: 'bjp' | 'saffron' | 'green' | 'mono';
  'aria-hidden'?: boolean;
}

/**
 * Renders the official Bharatiya Janata Party (BJP) Lotus emblem PNG asset.
 */
export const LotusIcon: React.FC<LotusIconProps> = ({
  className = 'w-6 h-6',
  'aria-hidden': ariaHidden = true,
}) => {
  return (
    <img
      src="/images/bjp-lotus.png"
      alt={ariaHidden ? '' : 'BJP Lotus'}
      aria-hidden={ariaHidden}
      className={`object-contain select-none flex-shrink-0 ${className}`}
      decoding="async"
    />
  );
};

export default LotusIcon;
