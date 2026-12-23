import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  showTagline?: boolean;
  className?: string;
  onClick?: () => void;
}

export const OpenBanqueIcon: React.FC<{ size?: number | string; className?: string }> = ({ 
  size = 36, 
  className = '' 
}) => {
  return (
    <img
      src="/logo.png"
      alt="Open Banque"
      width={size}
      height={size}
      className={`flex-shrink-0 object-contain rounded-[24%] drop-shadow-md ${className}`}
      style={{ width: size, height: size }}
    />
  );
};

export const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showText = true,
  showTagline = false,
  className = '',
  onClick
}) => {
  const sizeMap = {
    sm: { icon: 28, text: 'text-lg', subtext: 'text-[8px]' },
    md: { icon: 38, text: 'text-xl', subtext: 'text-[9px]' },
    lg: { icon: 48, text: 'text-2xl', subtext: 'text-[10px]' },
    xl: { icon: 64, text: 'text-4xl', subtext: 'text-xs' }
  };

  const currentSize = sizeMap[size];

  return (
    <div 
      className={`inline-flex items-center gap-3 select-none ${onClick ? 'cursor-pointer' : ''} ${className}`}
      onClick={onClick}
    >
      <OpenBanqueIcon size={currentSize.icon} />
      
      {showText && (
        <div className="flex flex-col leading-none">
          <div className="flex items-center tracking-wider font-sans">
            <span className={`${currentSize.text} font-black text-white`}>OPEN</span>
            <span className={`${currentSize.text} font-bold text-emerald-400 ml-1.5`}>BANQUE</span>
          </div>
          {showTagline && (
            <span className={`${currentSize.subtext} font-semibold uppercase tracking-[0.25em] text-emerald-500/80 mt-1`}>
              The Future of Banking
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default Logo;
