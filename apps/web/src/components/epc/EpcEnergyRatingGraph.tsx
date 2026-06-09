'use client';

import type { Ref } from 'react';

const EPC_RATINGS = ['A', 'B', 'C', 'D', 'E', 'F', 'G'] as const;
type EpcRating = (typeof EPC_RATINGS)[number];

const bands = [
  { rating: 'A' as EpcRating, scoreLabel: '92+', y: 25, width: 78, letterX: 107, bandClass: 'band-a', scoreClass: 'band-a-score' },
  { rating: 'B' as EpcRating, scoreLabel: '81-91', y: 75, width: 118, letterX: 147, bandClass: 'band-b', scoreClass: 'band-b-score' },
  { rating: 'C' as EpcRating, scoreLabel: '69-80', y: 125, width: 158, letterX: 187, bandClass: 'band-c', scoreClass: 'band-c-score' },
  { rating: 'D' as EpcRating, scoreLabel: '55-68', y: 175, width: 198, letterX: 227, bandClass: 'band-d', scoreClass: 'band-d-score' },
  { rating: 'E' as EpcRating, scoreLabel: '39-54', y: 225, width: 238, letterX: 267, bandClass: 'band-e', scoreClass: 'band-e-score' },
  { rating: 'F' as EpcRating, scoreLabel: '21-38', y: 275, width: 278, letterX: 307, bandClass: 'band-f', scoreClass: 'band-f-score' },
  { rating: 'G' as EpcRating, scoreLabel: '1-20', y: 325, width: 318, letterX: 347, bandClass: 'band-g', scoreClass: 'band-g-score' },
];

function normalizeRating(rating?: string | null): EpcRating | null {
  const candidate = rating?.toUpperCase() as EpcRating | undefined;
  return candidate && EPC_RATINGS.includes(candidate) ? candidate : null;
}

function ratingFromScore(score?: number | null): EpcRating | null {
  if (score == null) return null;
  if (score >= 92) return 'A';
  if (score >= 81) return 'B';
  if (score >= 69) return 'C';
  if (score >= 55) return 'D';
  if (score >= 39) return 'E';
  if (score >= 21) return 'F';
  if (score >= 1) return 'G';
  return null;
}

function getRatingMarker(rating?: string | null, score?: number | null) {
  const r = normalizeRating(rating) ?? ratingFromScore(score);
  return bands.find((b) => b.rating === r) ?? null;
}

function formatMarkerText(score?: number | null, rating?: EpcRating | null): string | null {
  if (!rating) return null;
  return score == null ? rating : `${score} ${rating}`;
}

export function EpcEnergyRatingGraph({
  currentRating, currentScore, potentialRating, potentialScore, className, svgRef,
}: {
  currentRating?: string | null;
  currentScore?: number | null;
  potentialRating?: string | null;
  potentialScore?: number | null;
  className?: string;
  svgRef?: Ref<SVGSVGElement>;
}) {
  const current = getRatingMarker(currentRating, currentScore);
  const potential = getRatingMarker(potentialRating, potentialScore);
  const currentText = formatMarkerText(currentScore, current?.rating);
  const potentialText = formatMarkerText(potentialScore, potential?.rating);

  return (
    <div className={className}>
      <svg
        ref={svgRef}
        width="615"
        height="100%"
        viewBox="0 0 615 376"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={`EPC rating chart. Current: ${currentRating ?? 'not recorded'}. Potential: ${potentialRating ?? 'not recorded'}.`}
        className="h-auto w-full max-w-[615px] epc-graph"
      >
        <style>{`
          .epc-graph .letter { font-size:40px; font-family:sans-serif; fill:#0b0c0c; font-weight:bold; }
          .epc-graph .small { font-size:20px; font-family:sans-serif; fill:#0b0c0c; font-weight:bold; }
          .epc-graph .band-a { fill:#00C781; } .epc-graph .band-b { fill:#19b459; }
          .epc-graph .band-c { fill:#8dce46; } .epc-graph .band-d { fill:#ffd500; }
          .epc-graph .band-e { fill:#fcaa65; } .epc-graph .band-f { fill:#ef8023; }
          .epc-graph .band-g { fill:#e9153b; }
          .epc-graph .band-a-score { fill:#64C7A4; } .epc-graph .band-b-score { fill:#72CA8B; }
          .epc-graph .band-c-score { fill:#b4df86; } .epc-graph .band-d-score { fill:#ffe666; }
          .epc-graph .band-e-score { fill:#fdc79b; } .epc-graph .band-f-score { fill:#f4ac71; }
          .epc-graph .band-g-score { fill:#f2738a; }
          .epc-graph line.inner-border { stroke:#b1b4b6; stroke-width:1; }
          .epc-graph .rating-label-value { font-size:19px; font-family:sans-serif; fill:#0b0c0c; font-weight:bold; }
        `}</style>

        <line x1="72" y1="0" x2="72" y2="376" className="inner-border" />
        <line x1="410" y1="0" x2="410" y2="376" className="inner-border" />
        <line x1="510" y1="0" x2="510" y2="376" className="inner-border" />
        <line x1="0" y1="25" x2="615" y2="25" className="inner-border" />
        <line x1="0" y1="0" x2="615" y2="0" className="inner-border" />
        <line x1="0" y1="0" x2="0" y2="376" className="inner-border" />
        <line x1="615" y1="376" x2="615" y2="0" className="inner-border" />
        <line x1="615" y1="376" x2="0" y2="376" className="inner-border" />

        {bands.map((b) => (
          <rect key={`band-${b.rating}`} width={b.width} height="50" x="72" y={b.y} className={b.bandClass} />
        ))}
        {bands.map((b) => (
          <rect key={`score-${b.rating}`} width="72" height="50" x="0" y={b.y} className={b.scoreClass} />
        ))}

        <text aria-hidden="true" x="0" y="0" className="letter">
          {bands.map((b) => <tspan key={b.rating} x={b.letterX} y={b.y + 39}>{b.rating}</tspan>)}
        </text>
        <text aria-hidden="true" x="0" y="0" className="small">
          {bands.map((b) => <tspan key={b.rating} x="8" y={b.y + 30}>{b.scoreLabel}</tspan>)}
        </text>
        <text aria-hidden="true" x="8" y="15" className="small" dominantBaseline="middle">Score</text>
        <text aria-hidden="true" x="85" y="15" className="small" dominantBaseline="middle">Energy rating</text>
        <text aria-hidden="true" x="460" y="15" className="small" textAnchor="middle" dominantBaseline="middle">Current</text>
        <text aria-hidden="true" x="565" y="15" className="small" textAnchor="middle" dominantBaseline="middle">Potential</text>

        {current && currentText ? (
          <svg aria-hidden="true" x="415" y={current.y} width="90" height="50">
            <polygon points="0,25 25,50 100,50 100,0 25,0 0,25" className={current.bandClass} />
            <text x="50" y="25" className="rating-label-value" textAnchor="middle" dominantBaseline="middle">{currentText}</text>
          </svg>
        ) : null}

        {potential && potentialText ? (
          <svg aria-hidden="true" x="515" y={potential.y} width="90" height="50">
            <polygon points="0,25 25,50 100,50 100,0 25,0 0,25" className={potential.bandClass} />
            <text x="50" y="25" className="rating-label-value" textAnchor="middle" dominantBaseline="middle">{potentialText}</text>
          </svg>
        ) : null}
      </svg>
    </div>
  );
}
