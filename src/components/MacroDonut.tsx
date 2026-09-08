import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { fmtGrams } from '../lib/calc';
import { useChartTheme } from '../theme';
import type { MacroKey } from '../types';
import { MACRO_LABELS } from '../types';

export interface DonutSlice {
  name: string;
  emoji: string;
  value: number;
  color: string;
}

export type MacroPeriod = 'weekly' | 'daily';

interface Props {
  macro: MacroKey;
  period: MacroPeriod;
  slices: DonutSlice[];
  totalG: number;
  targetG: number;
  onTargetChange: (g: number) => void;
}

function SliceTooltip({
  active,
  payload,
  totalG,
  macro,
}: {
  active?: boolean;
  payload?: Array<{ payload: DonutSlice }>;
  totalG: number;
  macro: MacroKey;
}) {
  if (!active || !payload?.length) return null;
  const slice = payload[0].payload;
  const pct = totalG > 0 ? Math.round((slice.value / totalG) * 100) : 0;
  return (
    <div className="viz-tooltip">
      <div className="tt-title">
        <span>{slice.emoji}</span> {slice.name}
      </div>
      <div className="tt-detail">
        {fmtGrams(slice.value)} of {MACRO_LABELS[macro].toLowerCase()} · {pct}% of this cart
      </div>
    </div>
  );
}

export default function MacroDonut({
  macro,
  period,
  slices,
  totalG,
  targetG,
  onTargetChange,
}: Props) {
  const theme = useChartTheme();
  const periodLabel = period === 'weekly' ? 'weekly' : 'daily';
  const pct = targetG > 0 ? (totalG / targetG) * 100 : 0;
  const over = pct > 100;
  const ringData =
    pct <= 0
      ? [{ value: 1, fill: theme.track }]
      : [
          { value: Math.min(pct, 100), fill: over ? theme.critical : theme.accent },
          { value: Math.max(100 - pct, 0), fill: theme.track },
        ];
  const hasFood = slices.length > 0;
  const sliceData = hasFood
    ? slices
    : [{ name: 'Empty', emoji: '', value: 1, color: theme.grid }];

  return (
    <div className="card donut-card">
      <h2>{MACRO_LABELS[macro]}</h2>
      <div className="donut-wrap">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            {/* Inner donut: which foods contribute grams of this macro */}
            <Pie
              data={sliceData}
              dataKey="value"
              nameKey="name"
              innerRadius="52%"
              outerRadius="74%"
              startAngle={90}
              endAngle={-270}
              stroke={theme.surface}
              strokeWidth={2}
              isAnimationActive={false}
            >
              {sliceData.map((s, i) => (
                <Cell key={i} fill={s.color} />
              ))}
            </Pie>
            {/* Outer ring: progress toward the weekly target */}
            <Pie
              data={ringData}
              dataKey="value"
              innerRadius="82%"
              outerRadius="96%"
              startAngle={90}
              endAngle={-270}
              cornerRadius={4}
              stroke={theme.surface}
              strokeWidth={2}
              isAnimationActive={false}
            >
              {ringData.map((s, i) => (
                <Cell key={i} fill={s.fill} />
              ))}
            </Pie>
            {hasFood && (
              <Tooltip
                content={<SliceTooltip totalG={totalG} macro={macro} />}
                wrapperStyle={{ outline: 'none', zIndex: 10 }}
              />
            )}
          </PieChart>
        </ResponsiveContainer>
        <div className="donut-center">
          <div className="big">{fmtGrams(totalG)}</div>
          <div className="of">of {fmtGrams(targetG)}</div>
          {over && <div className="over">▲ {fmtGrams(totalG - targetG)} over</div>}
        </div>
      </div>
      <div className="donut-pct">
        {targetG > 0 ? `${Math.round(pct)}% of ${periodLabel} target` : 'No target set'}
      </div>
      <div className="target-input">
        <label htmlFor={`target-${macro}`}>{period === 'weekly' ? 'Weekly' : 'Daily'} target</label>
        <input
          id={`target-${macro}`}
          type="number"
          min={0}
          step={period === 'weekly' ? 10 : 5}
          value={Math.round(targetG)}
          onChange={(e) => onTargetChange(Math.max(0, Number(e.target.value) || 0))}
        />
        <span>g</span>
      </div>
    </div>
  );
}
