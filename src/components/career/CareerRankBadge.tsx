import React, { useId } from 'react';
import { BadgeMetalTier, BadgeMotifId, CareerRankDefinition } from '../../types/careerRank';

interface CareerRankBadgeProps {
  rank: CareerRankDefinition;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  provisional?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CareerRankBadgeProps['size']>, string> = {
  xs: 'w-7 h-7',
  sm: 'w-10 h-10',
  md: 'w-16 h-16',
  lg: 'w-22 h-22',
};

interface TierPalette {
  outerStart: string;
  outerEnd: string;
  innerCore: string;
  innerEdge: string;
  accent: string;
  highlight: string;
}

const TIER_PALETTES: Record<BadgeMetalTier, TierPalette> = {
  navy_steel: {
    outerStart: '#64748B',
    outerEnd: '#334155',
    innerCore: '#0B192C',
    innerEdge: '#94A3B8',
    accent: '#CBD5E1',
    highlight: '#38BDF8',
  },
  titanium: {
    outerStart: '#94A3B8',
    outerEnd: '#475569',
    innerCore: '#0F2138',
    innerEdge: '#E2E8F0',
    accent: '#38BDF8',
    highlight: '#E2E8F0',
  },
  brushed_silver: {
    outerStart: '#F8FAFC',
    outerEnd: '#94A3B8',
    innerCore: '#0B192C',
    innerEdge: '#F1F5F9',
    accent: '#E2E8F0',
    highlight: '#38BDF8',
  },
  aerospace_gold: {
    outerStart: '#FDE68A',
    outerEnd: '#B45309',
    innerCore: '#091526',
    innerEdge: '#FBBF24',
    accent: '#FCD34D',
    highlight: '#FEF3C7',
  },
};

function renderMotif(motif: BadgeMotifId, accent: string, highlight: string): React.ReactNode {
  switch (motif) {
    // Pathway A: Aircraft Maintenance Engineering
    case 'ame_compass_cadet':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <circle cx="48" cy="45" r="14" strokeOpacity="0.85" />
          <path d="M48 27v6M48 57v6M30 45h6M60 45h6" />
          <polygon points="48,33 52,45 48,55 44,45" fill={highlight} stroke="none" />
          <circle cx="48" cy="45" r="2.2" fill="#0B192C" stroke="none" />
        </g>
      );

    case 'ame_caliper_wire':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Vernier caliper frame + twisting pliers */}
          <path d="M35 31v29M35 35h24M35 42h18" />
          <path d="M47 35v10l4 3" stroke={highlight} />
          <path d="M31 31l4-4 4 4" />
          <path d="M51 54l9-9M54 58l9-9" stroke={highlight} />
          <circle cx="57" cy="52" r="2.2" fill={accent} stroke="none" />
        </g>
      );

    case 'ame_torque_spanner':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Open-end spanner + torque gauge arc */}
          <path d="M33 57l20-20" strokeWidth="3.2" />
          <path d="M53 37a6 6 0 1 1 5-9l-3 3 3 3 3-3a6 6 0 0 1-8 6z" fill={highlight} stroke="none" />
          <path d="M36 33a16 16 0 0 1 24 0" stroke={highlight} strokeDasharray="3 2.5" />
          <circle cx="33" cy="57" r="3" fill={accent} stroke="none" />
        </g>
      );

    case 'ame_twin_wrench_airframe':
      return (
        <g stroke={accent} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Crossed wrenches behind fuselage silhouette */}
          <path d="M34 57l26-26M60 57L34 31" strokeOpacity="0.65" strokeWidth="2.6" />
          <path
            d="M48 26l3 10 13 6v3l-13-2v11l5 4v2.5l-8-1.5-8 1.5V58l5-4V43l-13 2v-3l13-6 3-10z"
            fill={highlight}
            stroke="none"
          />
        </g>
      );

    case 'ame_micrometer_chevron':
      return (
        <g stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* C-frame micrometer */}
          <path d="M42 30c-9 0-13 6-13 13s4 13 13 13" strokeWidth="2.8" />
          <path d="M42 30v7M42 56v-7" />
          <rect x="46" y="38" width="18" height="8" rx="1.5" stroke={highlight} />
          <path d="M50 38v8M54 38v8M58 38v8M64 42h4" stroke={highlight} />
        </g>
      );

    case 'ame_systems_circuit':
      return (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Avionics & hydraulic bus nodes */}
          <rect x="41" y="38" width="14" height="14" rx="2.5" stroke={highlight} strokeWidth="2.3" />
          <path d="M48 27v11M48 52v11M29 45h12M55 45h12M35 33l7 6M61 33l-7 6M35 57l7-6M61 57l-7-6" />
          <circle cx="48" cy="27" r="2.2" fill={highlight} stroke="none" />
          <circle cx="29" cy="45" r="2.2" fill={accent} stroke="none" />
          <circle cx="67" cy="45" r="2.2" fill={accent} stroke="none" />
          <circle cx="48" cy="63" r="2.2" fill={highlight} stroke="none" />
        </g>
      );

    case 'ame_turbofan_rotor':
      return (
        <g stroke={accent} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* High-bypass turbofan blades & spinner */}
          <circle cx="48" cy="45" r="17" stroke={highlight} strokeWidth="2.2" />
          <circle cx="48" cy="45" r="5" fill={highlight} stroke="none" />
          <path d="M48 28c3 5 3 9 0 12M63 36c-5 2-9 4-11 7M63 54c-4-4-8-6-11-6M48 62c-3-5-3-9 0-12M33 54c5-2 9-4 11-7M33 36c4 4 8 6 11 6" />
          <circle cx="48" cy="45" r="1.8" fill="#0B192C" stroke="none" />
        </g>
      );

    case 'ame_core_cross_section':
      return (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Axial turbine core cross-section */}
          <path d="M28 38l9-6h22l9 6v14l-9 6H37l-9-6z" strokeOpacity="0.85" />
          <path d="M39 32v26M45 34v22M51 35v20M57 32v26" stroke={highlight} strokeWidth="2.2" />
          <path d="M28 45h40" strokeDasharray="3 2" />
        </g>
      );

    case 'ame_airworthiness_seal':
      return (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Airworthiness release seal + inspection check */}
          <circle cx="48" cy="45" r="15" stroke={highlight} strokeWidth="2.2" />
          <circle cx="48" cy="45" r="10.5" strokeDasharray="2.5 2.5" />
          <path d="M42.5 45.5l4 4 8-8.5" stroke={highlight} strokeWidth="2.8" />
          <path d="M31 35l5 3M65 35l-5 3M31 55l5-3M65 55l-5-3" />
        </g>
      );

    case 'ame_master_compressor':
      return (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Master 12-blade compressor halo + north star */}
          <circle cx="48" cy="45" r="17" stroke={highlight} strokeWidth="2.2" />
          <path d="M48 28v5M48 57v5M31 45h5M60 45h5M36 33l3.5 3.5M56.5 53.5L60 57M60 33l-3.5 3.5M39.5 53.5L36 57" />
          <polygon
            points="48,32 51.5,41.5 61,45 51.5,48.5 48,58 44.5,48.5 35,45 44.5,41.5"
            fill={highlight}
            stroke="none"
          />
          <circle cx="48" cy="45" r="2.6" fill="#091526" stroke="none" />
        </g>
      );

    // Pathway B: Aerospace / Aeronautical Engineering
    case 'aero_divider_airfoil':
      return (
        <g stroke={accent} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Drafting divider & cambered airfoil */}
          <path d="M48 28L38 56M48 28l10 28" stroke={highlight} />
          <circle cx="48" cy="28" r="2.5" fill={highlight} stroke="none" />
          <path d="M31 48c7-6 18-7 34-1-12 3-23 3-34 1z" fill={accent} fillOpacity="0.22" />
        </g>
      );

    case 'aero_protractor_lift':
      return (
        <g stroke={accent} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Protractor arc + lift vector */}
          <path d="M31 53a17 17 0 0 1 34 0H31z" />
          <path d="M48 53V30M43 35l5-5 5 5" stroke={highlight} strokeWidth="2.4" />
          <path d="M39 46l3 2M57 46l-3 2" />
        </g>
      );

    case 'aero_rib_streamline':
      return (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Airfoil rib + laminar airflow streamlines */}
          <path d="M31 35c10-3 22-3 34 0M29 56c12 2 24 2 38 0" strokeOpacity="0.7" />
          <path
            d="M32 45c6-5 17-6 32-1-10 3-21 4-32 1z"
            fill={highlight}
            fillOpacity="0.25"
            stroke={highlight}
            strokeWidth="2.2"
          />
          <circle cx="44" cy="44" r="1.8" fill={highlight} stroke="none" />
          <circle cx="52" cy="44.5" r="1.5" fill={highlight} stroke="none" />
        </g>
      );

    case 'aero_mach_planform':
      return (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Mach shock cone + swept wing planform */}
          <path d="M48 27L29 59M48 27l19 32" stroke={highlight} strokeDasharray="3.5 2.5" />
          <path
            d="M48 31l3 9 11 9v3l-11-3v7l4 3v2l-7-1.5-7 1.5v-2l4-3v-7l-11 3v-3l11-9 3-9z"
            fill={accent}
            stroke="none"
          />
        </g>
      );

    case 'aero_brayton_axis':
      return (
        <g stroke={accent} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Closed thermodynamic cycle loop + axis */}
          <path d="M34 55V31M34 55h28" strokeOpacity="0.65" />
          <path
            d="M38 51c3-8 6-14 10-16 6-3 11 0 13 6-4 5-10 8-23 10z"
            stroke={highlight}
            strokeWidth="2.3"
            fill={highlight}
            fillOpacity="0.2"
          />
          <circle cx="48" cy="35" r="2.2" fill={highlight} stroke="none" />
        </g>
      );

    case 'aero_flight_vector':
      return (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Flight-control 3-axis vector diamond */}
          <polygon points="48,29 64,45 48,61 32,45" stroke={highlight} strokeWidth="2.2" />
          <path d="M48 29v32M32 45h32" strokeOpacity="0.7" />
          <polygon points="48,37 54,45 48,53 42,45" fill={highlight} stroke="none" />
        </g>
      );

    case 'aero_wireframe_wing':
      return (
        <g stroke={accent} strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Parametric CAD swept wing grid */}
          <path d="M30 52l14-20h14L46 56z" stroke={highlight} strokeWidth="2.2" />
          <path d="M35 45h16M39 39h15M44 32l-4 21M51 32l-5 24" strokeOpacity="0.85" />
        </g>
      );

    case 'aero_supersonic_delta':
      return (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Supersonic delta planform & shock ring */}
          <circle cx="48" cy="46" r="16" strokeDasharray="4 3" strokeOpacity="0.7" />
          <polygon points="48,27 63,56 48,50 33,56" fill={highlight} stroke="none" />
          <path d="M48 27v27" stroke="#0B192C" strokeWidth="1.8" />
        </g>
      );

    case 'aero_orbital_ring':
      return (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* High-altitude trajectory ring & twin vectors */}
          <ellipse cx="48" cy="45" rx="18" ry="8" transform="rotate(-22 48 45)" stroke={highlight} strokeWidth="2.2" />
          <ellipse cx="48" cy="45" rx="18" ry="8" transform="rotate(22 48 45)" strokeOpacity="0.8" />
          <polygon points="48,33 53,45 48,57 43,45" fill={highlight} stroke="none" />
        </g>
      );

    case 'aero_apex_delta':
      return (
        <g stroke={accent} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
          {/* Apex aerospace delta + mach halo + star */}
          <circle cx="48" cy="45" r="17" stroke={highlight} strokeWidth="2.1" />
          <polygon points="48,26 64,55 48,48 32,55" fill={highlight} stroke="none" />
          <polygon points="48,36 51,42 57,43 52,47 53,53 48,50 43,53 44,47 39,43 45,42" fill="#091526" stroke="none" />
        </g>
      );
  }
}

function renderOuterFrame(
  tier: BadgeMetalTier,
  chevrons: 1 | 2 | 3 | 4,
  outerGradId: string,
  palette: TierPalette
) {
  if (tier === 'navy_steel') {
    // Shield silhouette + bottom cadet chevrons
    return (
      <>
        <path
          d="M48 8L80 18v26c0 20-13.5 34.5-32 42C29.5 78.5 16 64 16 44V18L48 8z"
          fill={`url(#${outerGradId})`}
        />
        <path
          d="M48 12.5L75.5 21v22.5c0 17.5-11.5 30-27.5 36.8C32 73.5 20.5 61 20.5 43.5V21L48 12.5z"
          fill={palette.innerCore}
          stroke={palette.innerEdge}
          strokeWidth="1.5"
        />
        {Array.from({ length: chevrons }).map((_, i) => {
          const y = 70 - i * 4.5;
          return (
            <path
              key={i}
              d={`M39 ${y}l9 4 9-4`}
              fill="none"
              stroke={palette.accent}
              strokeWidth="2"
              strokeLinecap="round"
            />
          );
        })}
      </>
    );
  }

  if (tier === 'titanium') {
    // Chamfered octagon with side wing stubs & chevrons
    return (
      <>
        <path d="M12 40h10v10H12l-4-5zM84 40H74v10h10l4-5z" fill={`url(#${outerGradId})`} />
        <polygon
          points="33,10 63,10 82,29 82,61 63,80 33,80 14,61 14,29"
          fill={`url(#${outerGradId})`}
        />
        <polygon
          points="35,14.5 61,14.5 77.5,31 77.5,59 61,75.5 35,75.5 18.5,59 18.5,31"
          fill={palette.innerCore}
          stroke={palette.innerEdge}
          strokeWidth="1.5"
        />
        {Array.from({ length: chevrons }).map((_, i) => {
          const y = 71 - i * 4.2;
          return (
            <path
              key={i}
              d={`M38 ${y}l10 3.8 10-3.8`}
              fill="none"
              stroke={palette.accent}
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          );
        })}
      </>
    );
  }

  if (tier === 'brushed_silver') {
    // Swept dual-wing aerospace crest
    return (
      <>
        <path
          d="M6 34l18 4-3 6-11-2zm84 0l-18 4 3 6 11-2zM9 46l14 2-2 5-9-1zm78 0l-14 2 2 5 9-1z"
          fill={`url(#${outerGradId})`}
        />
        <path
          d="M48 8l28 11 4 28-14 25-18 12-18-12-14-25 4-28z"
          fill={`url(#${outerGradId})`}
        />
        <path
          d="M48 12.5l24 9.5 3.5 24.5-12.5 22-15 10.2-15-10.2-12.5-22L24 22z"
          fill={palette.innerCore}
          stroke={palette.innerEdge}
          strokeWidth="1.6"
        />
        {/* Rank level pips */}
        {Array.from({ length: chevrons }).map((_, i) => {
          const offset = (i - (chevrons - 1) / 2) * 7;
          return (
            <circle
              key={i}
              cx={48 + offset}
              cy={71}
              r="1.9"
              fill={palette.highlight}
            />
          );
        })}
      </>
    );
  }

  // Aerospace Gold: Crowned dual-wing master crest with turbine bezel ticks
  return (
    <>
      <path
        d="M4 30l21 5-3 6-14-3zm88 0l-21 5 3 6 14-3zM7 42l17 3-2 5-12-2zm82 0l-17 3 2 5 12-2zM12 53l13 2-1 4.5-9-1.5zm72 0l-13 2 1 4.5 9-1.5z"
        fill={`url(#${outerGradId})`}
      />
      <polygon points="48,5 53,12 43,12" fill={palette.accent} />
      <circle cx="48" cy="46" r="32" fill={`url(#${outerGradId})`} />
      <circle
        cx="48"
        cy="46"
        r="27.5"
        fill={palette.innerCore}
        stroke={palette.innerEdge}
        strokeWidth="1.7"
      />
      <circle
        cx="48"
        cy="46"
        r="24"
        fill="none"
        stroke={palette.accent}
        strokeWidth="0.9"
        strokeDasharray="2 3"
        strokeOpacity="0.65"
      />
      {Array.from({ length: chevrons }).map((_, i) => {
        const offset = (i - (chevrons - 1) / 2) * 7.5;
        return (
          <polygon
            key={i}
            points={`${48 + offset},69 ${50 + offset},72 ${48 + offset},75 ${46 + offset},72`}
            fill={palette.accent}
          />
        );
      })}
    </>
  );
}

export const CareerRankBadge: React.FC<CareerRankBadgeProps> = ({
  rank,
  size = 'md',
  provisional = false,
  className = '',
}) => {
  const reactId = useId().replace(/:/g, '');
  const outerGradId = `rank-grad-${rank.id}-${reactId}`;
  const palette = TIER_PALETTES[rank.metalTier];
  const label = `${rank.title} (${rank.code}${provisional ? ', Provisional' : ''})`;

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
      title={label}
    >
      <svg
        viewBox="0 0 96 90"
        role="img"
        aria-label={label}
        className={`w-full h-full drop-shadow-sm ${provisional ? 'opacity-95' : ''}`}
      >
        <title>{label}</title>
        <desc>{`${rank.frameworkStageLabel} — ${rank.description}`}</desc>
        <defs>
          <linearGradient id={outerGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.outerStart} />
            <stop offset="100%" stopColor={palette.outerEnd} />
          </linearGradient>
        </defs>

        {renderOuterFrame(rank.metalTier, rank.chevronCount, outerGradId, palette)}
        {renderMotif(rank.insigniaMotif, palette.accent, palette.highlight)}
      </svg>
    </span>
  );
};
