import { useState } from 'react';
import type { BodyPartId } from '@/types/models';

export interface BodyPartRegion {
  id: BodyPartId;
  label: string;
  view: 'front' | 'back' | 'both';
  shape: 'circle' | 'rect';
  coords: {
    cx?: number;
    cy?: number;
    r?: number;
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    rx?: number;
  };
}

export const BODY_PART_REGIONS: BodyPartRegion[] = [
  { id: 'head', label: 'Head', view: 'both', shape: 'circle', coords: { cx: 110, cy: 32, r: 21 } },
  { id: 'neck', label: 'Neck / Throat', view: 'both', shape: 'rect', coords: { x: 99, y: 54, width: 22, height: 14, rx: 6 } },
  { id: 'right_shoulder', label: 'Right Shoulder', view: 'both', shape: 'rect', coords: { x: 52, y: 70, width: 26, height: 22, rx: 10 } },
  { id: 'left_shoulder', label: 'Left Shoulder', view: 'both', shape: 'rect', coords: { x: 142, y: 70, width: 26, height: 22, rx: 10 } },
  { id: 'chest', label: 'Chest', view: 'front', shape: 'rect', coords: { x: 80, y: 72, width: 60, height: 50, rx: 12 } },
  { id: 'stomach', label: 'Stomach / Abdomen', view: 'front', shape: 'rect', coords: { x: 82, y: 126, width: 56, height: 52, rx: 12 } },
  { id: 'upper_back', label: 'Upper Back', view: 'back', shape: 'rect', coords: { x: 80, y: 72, width: 60, height: 52, rx: 12 } },
  { id: 'lower_back', label: 'Lower Back', view: 'back', shape: 'rect', coords: { x: 82, y: 128, width: 56, height: 50, rx: 12 } },
  { id: 'right_arm', label: 'Right Arm', view: 'both', shape: 'rect', coords: { x: 46, y: 96, width: 24, height: 74, rx: 10 } },
  { id: 'left_arm', label: 'Left Arm', view: 'both', shape: 'rect', coords: { x: 150, y: 96, width: 24, height: 74, rx: 10 } },
  { id: 'right_hand', label: 'Right Hand', view: 'both', shape: 'rect', coords: { x: 44, y: 174, width: 24, height: 26, rx: 10 } },
  { id: 'left_hand', label: 'Left Hand', view: 'both', shape: 'rect', coords: { x: 152, y: 174, width: 24, height: 26, rx: 10 } },
  { id: 'right_leg', label: 'Right Leg', view: 'both', shape: 'rect', coords: { x: 82, y: 184, width: 24, height: 104, rx: 10 } },
  { id: 'left_leg', label: 'Left Leg', view: 'both', shape: 'rect', coords: { x: 114, y: 184, width: 24, height: 104, rx: 10 } },
  { id: 'right_foot', label: 'Right Foot', view: 'both', shape: 'rect', coords: { x: 76, y: 292, width: 30, height: 20, rx: 8 } },
  { id: 'left_foot', label: 'Left Foot', view: 'both', shape: 'rect', coords: { x: 114, y: 292, width: 30, height: 20, rx: 8 } },
];

export function getBodyPartLabel(id: BodyPartId): string {
  return BODY_PART_REGIONS.find((r) => r.id === id)?.label ?? id;
}

interface BodyMapProps {
  selected: BodyPartId[];
  onToggle?: (part: BodyPartId) => void;
  readOnly?: boolean;
}

export function BodyMap({ selected, onToggle, readOnly = false }: BodyMapProps) {
  const [view, setView] = useState<'front' | 'back'>('front');
  const [hovered, setHovered] = useState<string | null>(null);

  const visibleRegions = BODY_PART_REGIONS.filter(
    (region) => region.view === 'both' || region.view === view
  );

  return (
    <div className="flex flex-col items-center">
      <div className="mb-3 inline-flex rounded-xl bg-slate-200/70 p-1">
        {(['front', 'back'] as const).map((side) => (
          <button
            key={side}
            type="button"
            onClick={() => setView(side)}
            className={`rounded-lg px-3.5 py-1 text-xs font-semibold capitalize transition-colors ${
              view === side
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {side} View
          </button>
        ))}
      </div>

      <svg
        key={view}
        viewBox="0 0 220 326"
        className={`animate-step-enter ${readOnly ? 'h-52 w-36' : 'h-80 w-56'} select-none`}
        role="group"
        aria-label={`Interactive human body diagram (${view} view)`}
      >
        {visibleRegions.map((region) => {
          const isSelected = selected.includes(region.id);
          const interactiveProps = readOnly
            ? {}
            : {
                role: 'button' as const,
                tabIndex: 0,
                'aria-label': region.label,
                'aria-pressed': isSelected,
                onClick: () => onToggle?.(region.id),
                onMouseEnter: () => setHovered(region.label),
                onMouseLeave: () => setHovered(null),
                onKeyDown: (e: React.KeyboardEvent) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onToggle?.(region.id);
                  }
                },
              };

          const className = readOnly
            ? isSelected
              ? 'fill-teal-600 stroke-teal-800'
              : 'fill-slate-200 stroke-slate-300'
            : `cursor-pointer transition-colors outline-none focus-visible:stroke-teal-800 focus-visible:stroke-2 ${
                isSelected
                  ? 'fill-teal-600 stroke-teal-800'
                  : 'fill-slate-200/90 stroke-slate-400 hover:fill-teal-200'
              }`;

          if (region.shape === 'circle') {
            return (
              <circle
                key={`${view}-${region.id}`}
                cx={region.coords.cx}
                cy={region.coords.cy}
                r={region.coords.r}
                className={className}
                {...interactiveProps}
              >
                <title>{region.label}</title>
              </circle>
            );
          }

          return (
            <rect
              key={`${view}-${region.id}`}
              x={region.coords.x}
              y={region.coords.y}
              width={region.coords.width}
              height={region.coords.height}
              rx={region.coords.rx}
              className={className}
              {...interactiveProps}
            >
              <title>{region.label}</title>
            </rect>
          );
        })}
      </svg>

      {!readOnly && (
        <p className="mt-2 h-4 text-xs font-medium text-teal-800">
          {hovered ? `Region: ${hovered}` : 'Click or press Enter on any area'}
        </p>
      )}
    </div>
  );
}
