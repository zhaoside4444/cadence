import React from 'react';
import { Equipment } from '../types/workout';
import { getEquipmentBadgeClasses } from '../utils/storage';

interface EquipmentBadgeProps {
  equipment: Equipment;
  size?: 'sm' | 'md' | 'lg';
}

export const EquipmentBadge: React.FC<EquipmentBadgeProps> = ({ equipment, size = 'md' }) => {
  const sizeClass =
    size === 'sm'
      ? 'w-5 h-5 text-[11px] rounded'
      : size === 'lg'
        ? 'w-8 h-8 text-sm rounded-lg'
        : 'w-6 h-6 text-xs rounded-md';

  return (
    <span
      title={`${equipment.name} (${equipment.load})`}
      className={`inline-flex items-center justify-center font-mono-tabular font-extrabold shrink-0 select-none ${sizeClass} ${getEquipmentBadgeClasses(equipment.color)}`}
    >
      {equipment.badge}
    </span>
  );
};

interface EquipmentLegendBarProps {
  equipmentList: Equipment[];
  highlightedIds?: Set<string>;
}

export const EquipmentLegendBar: React.FC<EquipmentLegendBarProps> = ({
  equipmentList,
  highlightedIds,
}) => {
  if (equipmentList.length === 0) return null;

  return (
    <div
      aria-label="Légende du matériel"
      className="flex items-center gap-x-4 gap-y-1 flex-wrap px-1 py-1 text-xs sm:text-sm text-zinc-300"
    >
      {equipmentList.map((eq) => {
        const isUsed = !highlightedIds || highlightedIds.size === 0 || highlightedIds.has(eq.id);
        return (
          <div
            key={eq.id}
            className={`flex items-center gap-2 transition-opacity ${
              isUsed ? 'opacity-100' : 'opacity-40'
            }`}
          >
            <EquipmentBadge equipment={eq} size="sm" />
            <span className="font-medium text-zinc-100 whitespace-nowrap">{eq.name}</span>
            {eq.load && (
              <span className="text-zinc-400 font-mono-tabular whitespace-nowrap">{eq.load}</span>
            )}
          </div>
        );
      })}
    </div>
  );
};
