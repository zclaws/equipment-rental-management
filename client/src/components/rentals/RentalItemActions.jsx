import {
  Eye,
  CalendarDays,
  ArrowLeftRight,
  CalendarPlus,
} from "lucide-react";

import {
  canRescheduleRentalItem,
  canReplaceRentalItem,
  canExtendRentalItem,
} from "../../utils/rentalUtils";

export default function RentalItemActions({
  item,
  rental,
  disabled = false,
  onViewDetails,
  onReschedule,
  onReplace,
  onExtend,
}) {
  const actions = [
    {
      label: "View item details",
      icon: Eye,
      visible: true,
      handler: onViewDetails,
    },
    {
      label: "Reschedule reservation",
      icon: CalendarDays,
      visible: canRescheduleRentalItem(item, rental),
      handler: onReschedule,
    },
    {
      label: "Replace equipment unit",
      icon: ArrowLeftRight,
      visible: canReplaceRentalItem(item, rental),
      handler: onReplace,
    },
    {
      label: "Extend rental item",
      icon: CalendarPlus,
      visible: canExtendRentalItem(item, rental),
      handler: onExtend,
    },
  ];

  return (
    <div className="rental-item-actions">
      {actions
        .filter((action) => action.visible)
        .map((action) => {
          const Icon = action.icon;

          return (
            <button
              key={action.label}
              type="button"
              className="rental-item-action-button"
              title={action.label}
              aria-label={action.label}
              disabled={disabled || !action.handler}
              onClick={() => action.handler?.(item)}
            >
              <Icon size={17} aria-hidden="true" />
            </button>
          );
        })}
    </div>
  );
}