import { motion } from 'motion/react';
import type { GradeGenderStat } from '../utils/portalLogic';

interface StudentChartProps {
  data: GradeGenderStat[];
  loading?: boolean;
}

export function StudentChart({ data, loading }: StudentChartProps) {
  const maxVal = Math.max(
    10,
    ...data.map((d) => Math.max(d.male, d.female)),
  );
  const yCeiling = Math.ceil(maxVal / 10) * 10 || 50;
  const ticks = [yCeiling, Math.round(yCeiling * 0.66), Math.round(yCeiling * 0.33), 0];

  if (loading) {
    return <div className="h-56 rounded-xl skeleton-shimmer" />;
  }

  return (
    <div className="w-full">
      <div className="flex items-center justify-center gap-6 mb-4 text-xs font-medium text-slate-700">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#1472E8]" />
          <span>Siswa (L)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-[#10A352]" />
          <span>Siswi (P)</span>
        </div>
      </div>

      <div className="relative h-52 flex">
        <div className="flex flex-col justify-between pr-3 pb-7 text-[11px] font-medium text-slate-400 tabular-nums text-right w-9 shrink-0">
          {ticks.map((t, i) => (
            <span key={i}>{t}</span>
          ))}
        </div>

        <div className="relative flex-1 flex flex-col">
          <div className="relative flex-1 border-b border-slate-200 flex items-end justify-around gap-2 px-2">
            {/* Horizontal guide lines */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none">
              {ticks.map((_, i) => (
                <div key={i} className="w-full border-t border-slate-100" />
              ))}
            </div>

            {data.map((item, idx) => {
              const malePct = Math.min(100, Math.round((item.male / yCeiling) * 100));
              const femalePct = Math.min(100, Math.round((item.female / yCeiling) * 100));
              return (
                <div key={item.grade} className="relative z-10 flex-1 flex items-end justify-center gap-1.5 h-full pt-5">
                  <div className="flex flex-col items-center justify-end h-full w-4 sm:w-6">
                    <span className="text-[10px] font-semibold text-slate-700 mb-1 tabular-nums">
                      {item.male}
                    </span>
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.45, delay: idx * 0.05 }}
                      style={{
                        height: `${Math.max(item.male > 0 ? 6 : 2, malePct)}%`,
                        transformOrigin: 'bottom',
                      }}
                      className="w-full rounded-t-md bg-gradient-to-t from-[#0A3D8F] to-[#1D82F5]"
                      title={`${item.label} Siswa: ${item.male}`}
                    />
                  </div>
                  <div className="flex flex-col items-center justify-end h-full w-4 sm:w-6">
                    <span className="text-[10px] font-semibold text-slate-700 mb-1 tabular-nums">
                      {item.female}
                    </span>
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.45, delay: idx * 0.05 + 0.04 }}
                      style={{
                        height: `${Math.max(item.female > 0 ? 6 : 2, femalePct)}%`,
                        transformOrigin: 'bottom',
                      }}
                      className="w-full rounded-t-md bg-gradient-to-t from-[#0C6B37] to-[#18B85F]"
                      title={`${item.label} Siswi: ${item.female}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-around pt-2 px-2">
            {data.map((item) => (
              <span key={item.grade} className="text-[11px] font-medium text-slate-600 text-center flex-1">
                {item.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
