import { motion } from 'motion/react';

interface DicePairProps {
  dice: [number, number];
  rollSeq: number;
  size?: 'sm' | 'md';
}

const PIP_POSITIONS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [28, 24],
    [72, 24],
    [28, 50],
    [72, 50],
    [28, 76],
    [72, 76],
  ],
};

function SingleDie({ value, rollSeq, index, size }: { value: number; rollSeq: number; index: number; size: 'sm' | 'md' }) {
  const pips = PIP_POSITIONS[value] ?? PIP_POSITIONS[1];
  const dim = size === 'sm' ? 'w-10 h-10 rounded-lg' : 'w-12 h-12 rounded-xl';
  const pipDim = size === 'sm' ? 'w-1.5 h-1.5' : 'w-2 h-2';

  return (
    <motion.div
      key={`${rollSeq}-${index}`}
      initial={rollSeq > 0 ? { rotate: index === 0 ? -190 : 190, scale: 0.72, y: -12 } : false}
      animate={{ rotate: 0, scale: 1, y: 0 }}
      transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
      className={`relative ${dim} bg-gradient-to-br from-[#FFFDF7] via-[#F7F1E1] to-[#E6DCC3] border border-[#BFA878] shadow-[0_4px_12px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.9)] select-none`}
    >
      {pips.map(([x, y], i) => (
        <span
          key={i}
          style={{ left: `${x}%`, top: `${y}%` }}
          className={`absolute -translate-x-1/2 -translate-y-1/2 ${pipDim} rounded-full ${
            value === 1 ? 'bg-[#A62626]' : 'bg-[#14261F]'
          } shadow-[inset_0_1px_1px_rgba(0,0,0,0.45)]`}
        />
      ))}
    </motion.div>
  );
}

export function DicePair({ dice, rollSeq, size = 'md' }: DicePairProps) {
  const isDouble = dice[0] === dice[1] && rollSeq > 0;
  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2.5">
        <SingleDie value={dice[0]} rollSeq={rollSeq} index={0} size={size} />
        <SingleDie value={dice[1]} rollSeq={rollSeq} index={1} size={size} />
      </div>
      {rollSeq > 0 && (
        <div className="text-left">
          <div className="font-mono tabular-nums text-lg font-bold text-[#F5F1E6] leading-none">
            {dice[0] + dice[1]}
          </div>
          <div className="text-[11px] text-[#D4AF37] font-medium mt-0.5 whitespace-nowrap">
            {isDouble ? '¡Dobles!' : `${dice[0]} + ${dice[1]}`}
          </div>
        </div>
      )}
    </div>
  );
}
