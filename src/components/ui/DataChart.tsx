interface ChartPoint {
  label: string;
  value: number;
}

interface DataChartProps {
  title: string;
  type?: 'bar' | 'line';
  unit?: string;
  source?: string;
  data: ChartPoint[];
}

export function DataChart({ title, type = 'bar', unit = '', source, data }: DataChartProps) {
  if (!data || data.length === 0) return null;

  const maxVal = Math.max(...data.map((d) => d.value), 1);
  const niceMax = Math.ceil(maxVal * 1.15);

  return (
    <figure className="my-7 sm:my-10 bg-white border border-charcoal-200 p-4 sm:p-6">
      <div className="mb-4 sm:mb-5 border-b border-charcoal-100 pb-3">
        <span className="text-[11px] font-sans font-semibold uppercase tracking-widest text-burgundy-500 block mb-1">
          Data Visualisation
        </span>
        <h4 className="font-serif text-base sm:text-lg font-semibold text-charcoal-700 leading-snug">{title}</h4>
      </div>

      {type === 'line' ? (
        <div className="w-full overflow-x-auto pb-1">
          <svg
            viewBox="0 0 560 220"
            className="w-full min-w-[440px] sm:min-w-0 h-52 sm:h-56 font-sans"
            role="img"
            aria-label={title}
          >
            {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
              const y = 180 - tick * 145;
              const val = Math.round(niceMax * tick);
              return (
                <g key={tick}>
                  <line x1="48" y1={y} x2="536" y2={y} stroke="#e6e6e6" strokeDasharray="3 3" />
                  <text x="40" y={y + 4} textAnchor="end" fontSize="11" fill="#666">
                    {val}
                  </text>
                </g>
              );
            })}
            <polyline
              fill="none"
              stroke="#1a3a5c"
              strokeWidth="2.5"
              points={data
                .map((d, idx) => {
                  const x =
                    data.length === 1 ? 290 : 72 + (idx / (data.length - 1)) * (510 - 72);
                  const y = 180 - (d.value / niceMax) * 145;
                  return `${x},${y}`;
                })
                .join(' ')}
            />
            {data.map((d, idx) => {
              const x = data.length === 1 ? 290 : 72 + (idx / (data.length - 1)) * (510 - 72);
              const y = 180 - (d.value / niceMax) * 145;
              return (
                <g key={d.label}>
                  <circle cx={x} cy={y} r="4.5" fill="#8b1a2b" stroke="#fff" strokeWidth="1.5" />
                  <text x={x} y={y - 10} textAnchor="middle" fontSize="11" fontWeight="600" fill="#1a3a5c">
                    {d.value}
                    {unit}
                  </text>
                  <text x={x} y="204" textAnchor="middle" fontSize="11" fill="#444">
                    {d.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      ) : (
        <div className="space-y-4">
          {data.map((item) => {
            const pct = Math.max(2, Math.min(100, (item.value / niceMax) * 100));
            return (
              <div key={item.label}>
                <div className="flex items-baseline justify-between text-sm mb-1.5">
                  <span className="font-medium text-charcoal-600">{item.label}</span>
                  <span className="font-mono text-xs font-semibold text-navy-600">
                    {item.value}
                    {unit}
                  </span>
                </div>
                <div className="w-full h-5 bg-charcoal-50 border border-charcoal-100 overflow-hidden">
                  <div
                    className="h-full bg-navy-500 transition-all duration-300"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {source && (
        <figcaption className="mt-4 pt-3 border-t border-charcoal-100 text-xs text-charcoal-400">
          Source: {source}
        </figcaption>
      )}
    </figure>
  );
}
