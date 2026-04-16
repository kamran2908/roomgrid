import { getSlotColors, getSlotLetter } from '../constants/slots';

export default function SlotBadge({ slot, code, small = false }) {
  const displayCode = code || slot || '?';
  const colors = getSlotColors(displayCode);

  return (
    <span
      className={`inline-flex items-center justify-center font-bold rounded-md ${
        small ? 'px-1.5 py-0.5 text-xs min-w-[28px]' : 'px-2 py-1 text-xs min-w-[32px]'
      }`}
      style={{ backgroundColor: colors.bg, color: colors.text }}
      title={`Slot ${displayCode}`}
    >
      {displayCode}
    </span>
  );
}
