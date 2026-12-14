import { useState } from 'react';
import { SquadMember } from '../data/squad';

interface FaceAvatarProps {
  member: SquadMember;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showRing?: boolean;
  /** Keep Arnab sideways if true (for comedic horizontal mode) */
  keepSideways?: boolean;
}

const SIZE_CLASSES: Record<NonNullable<FaceAvatarProps['size']>, string> = {
  xs: 'w-8 h-8',
  sm: 'w-11 h-11',
  md: 'w-16 h-16',
  lg: 'w-24 h-24',
  xl: 'w-28 h-28 sm:w-32 sm:h-32',
};

export function FaceAvatar({
  member,
  size = 'md',
  className = '',
  showRing = true,
  keepSideways = false,
}: FaceAvatarProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full bg-slate-800 select-none ${SIZE_CLASSES[size]} ${
        showRing ? 'ring-2 ring-offset-2 ring-offset-[#161B2A]' : ''
      } ${className}`}
      style={showRing ? { ['--tw-ring-color' as string]: member.accentColor } : undefined}
    >
      {!imgError ? (
        <img
          src={member.image}
          alt={`${member.name} — ${member.title}`}
          referrerPolicy="no-referrer"
          draggable={false}
          onError={() => setImgError(true)}
          className={`w-full h-full object-cover transition-transform duration-200 ${
            !keepSideways ? member.cssRotateClass : ''
          }`}
          style={{ objectPosition: member.cssObjectPosition }}
        />
      ) : (
        <div
          className="w-full h-full flex items-center justify-center font-display font-extrabold text-slate-950 text-lg"
          style={{ backgroundColor: member.accentColor }}
        >
          {member.name.slice(0, 2).toUpperCase()}
        </div>
      )}
    </div>
  );
}
