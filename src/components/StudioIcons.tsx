import React from 'react';
import { BlockType } from '../game/types';

interface StudentAvatarProps {
  caffeine: number;
  mental: number;
  temp: number;
  size?: number;
}

/** Expressive architecture student portrait reacting to caffeine, mental & laptop heat */
export const StudentAvatar: React.FC<StudentAvatarProps> = ({
  caffeine,
  mental,
  temp,
  size = 52,
}) => {
  const health = Math.min(caffeine, mental, 100 - temp);
  const mood: 'fresh' | 'tired' | 'critical' =
    health >= 55 ? 'fresh' : health >= 28 ? 'tired' : 'critical';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-label={`Ekspresi mahasiswa: ${mood === 'fresh' ? 'Segar' : mood === 'tired' ? 'Mata Panda' : 'Kritis Ngantuk'}`}
      className="shrink-0 select-none"
    >
      {/* Background drafting circle */}
      <circle
        cx="32"
        cy="32"
        r="30"
        fill={mood === 'fresh' ? '#fef3c7' : mood === 'tired' ? '#fed7aa' : '#fecaca'}
        stroke="#0f172a"
        strokeWidth="2.5"
      />
      {/* Hair back */}
      <path
        d="M16 30C16 17 23 11 32 11C41 11 48 17 48 30V36H16V30Z"
        fill="#1e293b"
      />
      {/* Shirt (black architecture student turtleneck/hoodie) */}
      <path
        d="M14 57C16 47 22 44 32 44C42 44 48 47 50 57"
        fill="#0f172a"
      />
      {/* Ears */}
      <circle cx="17.5" cy="34" r="3.5" fill="#f1c29b" stroke="#0f172a" strokeWidth="1.8" />
      <circle cx="46.5" cy="34" r="3.5" fill="#f1c29b" stroke="#0f172a" strokeWidth="1.8" />
      {/* Face */}
      <path
        d="M19 28C19 21 24.5 18 32 18C39.5 18 45 21 45 28V35C45 42.5 39.5 47 32 47C24.5 47 19 42.5 19 35V28Z"
        fill="#f6cfa8"
        stroke="#0f172a"
        strokeWidth="2.2"
      />
      {/* Messy bangs */}
      <path
        d="M18 27C20 19 28 16 37 18C42 19 45 22 46 27C43 24 40 23 36 25C33 22 29 22 25 25C22 23 20 25 18 27Z"
        fill="#1e293b"
      />
      {/* Pencil tucked behind ear */}
      <g transform="rotate(-18 47 29)">
        <rect x="44" y="20" width="3.5" height="16" rx="1" fill="#eab308" stroke="#0f172a" strokeWidth="1.2" />
        <polygon points="44,20 47.5,20 45.75,16" fill="#fde68a" stroke="#0f172a" strokeWidth="1" />
      </g>

      {/* Dark eye bags (mata panda) */}
      {mood !== 'fresh' && (
        <>
          <ellipse
            cx="26"
            cy="34.8"
            rx="4.2"
            ry={mood === 'critical' ? 2.6 : 1.9}
            fill="#64748b"
            opacity={mood === 'critical' ? 0.65 : 0.4}
          />
          <ellipse
            cx="38"
            cy="34.8"
            rx="4.2"
            ry={mood === 'critical' ? 2.6 : 1.9}
            fill="#64748b"
            opacity={mood === 'critical' ? 0.65 : 0.4}
          />
        </>
      )}

      {/* Glasses */}
      <rect x="21.5" y="28.5" width="9" height="7" rx="1.8" fill="rgba(255,255,255,0.28)" stroke="#0f172a" strokeWidth="1.8" />
      <rect x="33.5" y="28.5" width="9" height="7" rx="1.8" fill="rgba(255,255,255,0.28)" stroke="#0f172a" strokeWidth="1.8" />
      <line x1="30.5" y1="31.5" x2="33.5" y2="31.5" stroke="#0f172a" strokeWidth="1.8" />

      {/* Eyes */}
      {mood === 'fresh' && (
        <>
          <circle cx="26" cy="32" r="1.9" fill="#0f172a" />
          <circle cx="38" cy="32" r="1.9" fill="#0f172a" />
          <circle cx="26.7" cy="31.2" r="0.6" fill="#fff" />
          <circle cx="38.7" cy="31.2" r="0.6" fill="#fff" />
        </>
      )}
      {mood === 'tired' && (
        <>
          <line x1="23.5" y1="31.2" x2="28.5" y2="31.2" stroke="#0f172a" strokeWidth="1.8" />
          <line x1="35.5" y1="31.2" x2="40.5" y2="31.2" stroke="#0f172a" strokeWidth="1.8" />
          <circle cx="26" cy="32.8" r="1.4" fill="#0f172a" />
          <circle cx="38" cy="32.8" r="1.4" fill="#0f172a" />
        </>
      )}
      {mood === 'critical' && (
        <>
          <path d="M24 30.8L28 33.4M28 30.8L24 33.4" stroke="#991b1b" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M36 30.8L40 33.4M40 30.8L36 33.4" stroke="#991b1b" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}

      {/* Mouth */}
      {mood === 'fresh' && (
        <path d="M27.5 39.5C29.5 41.8 34.5 41.8 36.5 39.5" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
      )}
      {mood === 'tired' && (
        <path d="M27 40.5C29 39 31 41.5 33 40C35 38.8 36 40.8 37.5 40" stroke="#0f172a" strokeWidth="1.8" strokeLinecap="round" />
      )}
      {mood === 'critical' && (
        <ellipse cx="32" cy="41.2" rx="3.5" ry="2.6" fill="#7f1d1d" stroke="#0f172a" strokeWidth="1.5" />
      )}

      {/* Sweat drop when stressed or laptop hot */}
      {(mood !== 'fresh' || temp >= 70) && (
        <path
          d="M44 20C44 20 47.5 24 47.5 26C47.5 27.6 46 28.8 44 28.8C42 28.8 40.5 27.6 40.5 26C40.5 24 44 20 44 20Z"
          fill="#38bdf8"
          stroke="#0f172a"
          strokeWidth="1.3"
        />
      )}

      {/* Steam puff when laptop overheats */}
      {temp >= 80 && (
        <g opacity="0.9">
          <circle cx="13" cy="18" r="3" fill="#e2e8f0" stroke="#475569" strokeWidth="1" />
          <circle cx="10" cy="13" r="2.2" fill="#f1f5f9" stroke="#64748b" strokeWidth="0.8" />
        </g>
      )}
    </svg>
  );
};

export const CoffeeCupIcon: React.FC<{ className?: string; steaming?: boolean }> = ({
  className = 'w-6 h-6',
  steaming = true,
}) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    {steaming && (
      <g stroke="#78350f" strokeWidth="1.8" strokeLinecap="round">
        <path d="M10 10C9 8 11 6 10 4" className="animate-steam" />
        <path d="M15 9C14 7 16 5 15 3" className="animate-steam" style={{ animationDelay: '0.4s' }} />
        <path d="M20 10C19 8 21 6 20 4" className="animate-steam" style={{ animationDelay: '0.8s' }} />
      </g>
    )}
    <path d="M7 13H23V22C23 25.3 20.3 28 17 28H13C9.7 28 7 25.3 7 22V13Z" fill="#fffbeb" stroke="#0f172a" strokeWidth="2.2" />
    <path d="M9 15H21V18H9V15Z" fill="#451a03" />
    <path d="M23 15H25.5C27.2 15 28.5 16.3 28.5 18C28.5 19.7 27.2 21 25.5 21H23" stroke="#0f172a" strokeWidth="2.2" />
    <line x1="5" y1="28.5" x2="25" y2="28.5" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

export const LaptopFanIcon: React.FC<{ className?: string; hot?: boolean }> = ({
  className = 'w-6 h-6',
  hot = false,
}) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    {/* Smoke when hot */}
    {hot && (
      <g className="animate-steam">
        <circle cx="10" cy="5" r="2.2" fill="#94a3b8" />
        <circle cx="16" cy="4" r="2.6" fill="#cbd5e1" />
        <circle cx="22" cy="5.5" r="1.9" fill="#94a3b8" />
      </g>
    )}
    <rect x="5" y="9" width="22" height="15" rx="2" fill={hot ? '#fee2e2' : '#e0f2fe'} stroke="#0f172a" strokeWidth="2.2" />
    <g
      transform="translate(16, 16.5)"
    >
      <g className={hot ? 'animate-spin-fan-fast' : 'animate-spin-fan'}>
        <path d="M0 -4.8C2.2 -4.8 3.2 -2 0 0C-3.2 -2 -2.2 -4.8 0 -4.8Z" fill={hot ? '#dc2626' : '#0284c7'} />
        <path d="M4.8 0C4.8 2.2 2 3.2 0 0C2 -3.2 4.8 -2.2 4.8 0Z" fill={hot ? '#dc2626' : '#0284c7'} />
        <path d="M0 4.8C-2.2 4.8 -3.2 2 0 0C3.2 2 2.2 4.8 0 4.8Z" fill={hot ? '#dc2626' : '#0284c7'} />
        <path d="M-4.8 0C-4.8 -2.2 -2 -3.2 0 0C-2 3.2 -4.8 2.2 -4.8 0Z" fill={hot ? '#dc2626' : '#0284c7'} />
        <circle r="1.4" fill="#0f172a" />
      </g>
    </g>
    <path d="M2.5 24H29.5L27.5 27.5H4.5L2.5 24Z" fill="#475569" stroke="#0f172a" strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const CutterKnifeIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <g transform="rotate(-40 16 16)">
      <polygon points="16,2 20,7 19,11 13,11 13,7" fill="#cbd5e1" stroke="#0f172a" strokeWidth="1.6" />
      <rect x="11.5" y="10" width="9" height="19" rx="2" fill="#dc2626" stroke="#0f172a" strokeWidth="2" />
      <rect x="14" y="14" width="4" height="5" rx="0.8" fill="#0f172a" />
      <line x1="14" y1="22" x2="18" y2="22" stroke="#7f1d1d" strokeWidth="1.5" />
      <line x1="14" y1="25" x2="18" y2="25" stroke="#7f1d1d" strokeWidth="1.5" />
    </g>
  </svg>
);

export const GlueBottleIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <polygon points="14,3 18,3 19,10 13,10" fill="#fef08a" stroke="#0f172a" strokeWidth="2" />
    <rect x="9" y="10" width="14" height="19" rx="2.5" fill="#facc15" stroke="#0f172a" strokeWidth="2.2" />
    <rect x="11.5" y="14" width="9" height="10" fill="#ffffff" stroke="#0f172a" strokeWidth="1.4" />
    <line x1="13.5" y1="17.5" x2="18.5" y2="17.5" stroke="#dc2626" strokeWidth="2" />
    <line x1="13.5" y1="21" x2="18.5" y2="21" stroke="#0f172a" strokeWidth="1.5" />
  </svg>
);

export const HeadphonesIcon: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
    <path d="M6 19V16C6 10.5 10.5 6 16 6C21.5 6 26 10.5 26 16V19" stroke="#0f172a" strokeWidth="2.8" strokeLinecap="round" />
    <rect x="4" y="17" width="6" height="10" rx="2.5" fill="#10b981" stroke="#0f172a" strokeWidth="2" />
    <rect x="22" y="17" width="6" height="10" rx="2.5" fill="#10b981" stroke="#0f172a" strokeWidth="2" />
    <circle cx="16" cy="21" r="1.4" fill="#0f172a" />
    <path d="M17.4 21V14L20.5 13V19.5" stroke="#0f172a" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const MiniTreeIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="#16a34a" stroke="#052e16" strokeWidth="1.8" />
    <circle cx="9.2" cy="9.5" r="4" fill="#4ade80" opacity="0.65" />
    <circle cx="14.5" cy="13.5" r="3.5" fill="#15803d" opacity="0.7" />
    <circle cx="12" cy="12" r="1.6" fill="#052e16" />
  </svg>
);

export const SetSquareRuler: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 180 180" fill="none" className={className} aria-hidden="true">
    <path
      d="M12 168V18L162 168H12Z"
      fill="rgba(224, 242, 254, 0.34)"
      stroke="rgba(15, 23, 42, 0.55)"
      strokeWidth="2.5"
    />
    <path
      d="M36 144V74L106 144H36Z"
      fill="rgba(124, 88, 60, 0.2)"
      stroke="rgba(15, 23, 42, 0.45)"
      strokeWidth="1.8"
    />
    {Array.from({ length: 13 }).map((_, i) => (
      <line
        key={i}
        x1={12}
        y1={36 + i * 10}
        x2={i % 2 === 0 ? 22 : 17}
        y2={36 + i * 10}
        stroke="rgba(15, 23, 42, 0.55)"
        strokeWidth="1.2"
      />
    ))}
    {Array.from({ length: 13 }).map((_, i) => (
      <line
        key={`b-${i}`}
        x1={26 + i * 10}
        y1={168}
        x2={26 + i * 10}
        y2={i % 2 === 0 ? 158 : 163}
        stroke="rgba(15, 23, 42, 0.55)"
        strokeWidth="1.2"
      />
    ))}
    <text x="42" y="159" fontSize="8" fill="rgba(15,23,42,0.65)" fontFamily="monospace" fontWeight="700">
      45° · SKALA 1:100
    </text>
  </svg>
);

export const MosquitoSvg: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 80 80" fill="none" className={className} aria-hidden="true">
    {/* Fluttering translucent wings */}
    <g transform="translate(40, 34)">
      <ellipse cx="-16" cy="-8" rx="16" ry="6" transform="rotate(-24 -16 -8)" fill="rgba(241,245,249,0.85)" stroke="#0f172a" strokeWidth="1.8" className="animate-wing" />
      <ellipse cx="16" cy="-8" rx="16" ry="6" transform="rotate(24 16 -8)" fill="rgba(241,245,249,0.85)" stroke="#0f172a" strokeWidth="1.8" className="animate-wing" />
    </g>
    {/* Thin angled legs */}
    <path d="M35 38L16 50L10 60" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M45 38L64 50L70 60" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M36 44L22 58L24 68" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M44 44L58 58L56 68" stroke="#0f172a" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    {/* Abdomen & thorax */}
    <ellipse cx="40" cy="48" rx="6" ry="13" fill="#334155" stroke="#0f172a" strokeWidth="2.2" />
    <line x1="35" y1="45" x2="45" y2="45" stroke="#f8fafc" strokeWidth="1.5" />
    <line x1="34.5" y1="50" x2="45.5" y2="50" stroke="#f8fafc" strokeWidth="1.5" />
    <line x1="35.5" y1="55" x2="44.5" y2="55" stroke="#f8fafc" strokeWidth="1.5" />
    <circle cx="40" cy="34" r="6" fill="#0f172a" />
    {/* Angry red eyes */}
    <circle cx="37.5" cy="31.5" r="2.2" fill="#ef4444" />
    <circle cx="42.5" cy="31.5" r="2.2" fill="#ef4444" />
    {/* Needle proboscis */}
    <line x1="40" y1="28" x2="40" y2="10" stroke="#0f172a" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

/** Crisp top-down architectural drafting graphic inside a placed 6x6 grid cell */
export const BlockCellArtwork: React.FC<{ type: BlockType; locked?: boolean }> = ({ type, locked }) => {
  if (type === 'massa') {
    return (
      <div className="relative flex h-full w-full items-center justify-center hatch-massa">
        <div className="h-[68%] w-[68%] border border-amber-950/60 bg-amber-500/40" />
        <span className="absolute bottom-0.5 right-1 font-mono-tech text-[8px] font-bold leading-none text-amber-950/80">
          M
        </span>
      </div>
    );
  }
  if (type === 'sirkulasi') {
    return (
      <div className="relative flex h-full w-full items-center justify-center">
        <svg viewBox="0 0 24 24" className="h-5 w-5 text-slate-800/80" fill="none">
          <path d="M4 12H20M14 7L20 12L14 17" stroke="currentColor" strokeWidth="2.2" strokeDasharray="3 2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }
  if (type === 'vegetasi') {
    return (
      <div className="relative flex h-full w-full items-center justify-center">
        <MiniTreeIcon className="h-[72%] w-[72%] max-h-9 max-w-9" />
      </div>
    );
  }
  if (type === 'atap') {
    return (
      <div className="relative flex h-full w-full items-center justify-center hatch-atap">
        <svg viewBox="0 0 24 24" className="h-full w-full text-sky-950/50" fill="none">
          <line x1="0" y1="0" x2="24" y2="24" stroke="currentColor" strokeWidth="1.4" />
          <line x1="24" y1="0" x2="0" y2="24" stroke="currentColor" strokeWidth="1.4" />
          <rect x="7" y="7" width="10" height="10" stroke="currentColor" strokeWidth="1.3" fill="rgba(224,242,254,0.35)" />
        </svg>
      </div>
    );
  }
  if (type === 'furnitur') {
    return (
      <div className="relative flex h-full w-full items-center justify-center">
        <svg viewBox="0 0 24 24" className="h-[68%] w-[68%] max-h-8 max-w-8 text-rose-950" fill="none">
          <circle cx="12" cy="7.5" r="3" fill="currentColor" />
          <path d="M6.5 18.5C6.5 14.5 9 12 12 12C15 12 17.5 14.5 17.5 18.5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      </div>
    );
  }
  // Lem Korea permanent patch
  return (
    <div className="relative flex h-full w-full items-center justify-center bg-yellow-300">
      <div className="flex flex-col items-center leading-none text-slate-900">
        <span className="font-mono-tech text-[9px] font-bold">LEM</span>
        {locked && <span className="text-[8px] font-bold text-red-700">LOCK</span>}
      </div>
    </div>
  );
};
