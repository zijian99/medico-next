import type { BodyPartId } from '@/types/models';

interface BodyPartRegion {
  id: BodyPartId;
  label: string;
  shape: 'circle' | 'rect';
  coords: { cx?: number; cy?: number; r?: number; x?: number; y?: number; width?: number; height?: number; rx?: number };
}

export const BODY_PART_REGIONS: BodyPartRegion[] = [
  { id: 'head', label: 'Head', shape: 'circle', coords: { cx: 110, cy: 36, r: 22 } },
  { id: 'left_shoulder', label: 'Left Shoulder', shape: 'rect', coords: { x: 142, y: 66, width: 26, height: 22, rx: 10 } },
  { id: 'right_shoulder', label: 'Right Shoulder', shape: 'rect', coords: { x: 52, y: 66, width: 26, height: 22, rx: 10 } },
  { id: 'chest', label: 'Chest', shape: 'rect', coords: { x: 80, y: 68, width: 60, height: 52, rx: 12 } },
  { id: 'stomach', label: 'Stomach', shape: 'rect', coords: { x: 82, y: 124, width: 56, height: 52, rx: 12 } },
  { id: 'right_arm', label: 'Right Arm', shape: 'rect', coords: { x: 46, y: 92, width: 24, height: 74, rx: 10 } },
  { id: 'left_arm', label: 'Left Arm', shape: 'rect', coords: { x: 150, y: 92, width: 24, height: 74, rx: 10 } },
  { id: 'right_hand', label: 'Right Hand', shape: 'rect', coords: { x: 44, y: 170, width: 24, height: 28, rx: 10 } },
  { id: 'left_hand', label: 'Left Hand', shape: 'rect', coords: { x: 152, y: 170, width: 24, height: 28, rx: 10 } },
  { id: 'right_leg', label: 'Right Leg', shape: 'rect', coords: { x: 82, y: 182, width: 24, height: 106, rx: 10 } },
  { id: 'left_leg', label: 'Left Leg', shape: 'rect', coords: { x: 114, y: 182, width: 24, height: 106, rx: 10 } },
  { id: 'right_foot', label: 'Right Foot', shape: 'rect', coords: { x: 76, y: 292, width: 30, height: 20, rx: 8 } },
  { id: 'left_foot', label: 'Left Foot', shape: 'rect', coords: { x: 114, y: 292, width: 30, height: 20, rx: 8 } },
];

interface BodyMapProps {
  selected: BodyPartId[];
  onToggle: (part: BodyPartId) => void;
}

export function BodyMap({ selected, onToggle }: BodyMapProps) {
  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 220 330"
        className="h-80 w-56 select-none"
        role="group"
        aria-label="Interactive human body diagram"
      >
        {BODY_PART_REGIONS.map((region) => {
          const isSelected = selected.includes(region.id);
          const commonProps = {
            role: 'button' as const,
            tabIndex: 0,
            'aria-label': region.label,
            'aria-pressed': isSelected,
            onClick: () => onToggle(region.id),
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onToggle(region.id);
              }
            },
            className: `cursor-pointer transition-colors outline-none focus-visible:stroke-teal-700 focus-visible:stroke-2 ${
              isSelected
                ? 'fill-teal-600 stroke-teal-800'
                : 'fill-slate-200 stroke-slate-400 hover:fill-teal-200'
            }`,
          };

          if (region.shape === 'circle') {
            return (
              <circle
                key={region.id}
                cx={region.coords.cx}
                cy={region.coords.cy}
                r={region.coords.r}
                {...commonProps}
              >
                <title>{region.label}</title>
              </circle>
            );
          }

          return (
            <rect
              key={region.id}
              x={region.coords.x}
              y={region.coords.y}
              width={region.coords.width}
              height={region.coords.height}
              rx={region.coords.rx}
              {...commonProps}
            >
              <title>{region.label}</title>
            </rect>
          );
        })}
      </svg>
      <p className="mt-2 text-xs text-slate-500">
        Click or press Enter on any body area to select or deselect
      </p>
    </div>
  );
}
