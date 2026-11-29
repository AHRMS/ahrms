// Lightweight chart pieces drawn with plain SVG and CSS, so no extra package is needed.

export function Donut({ segments, size = 210, stroke = 34, centerTop, centerBottom }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = segments.reduce((s, x) => s + (x.value || 0), 0);
  let offset = 0;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
        {total > 0 &&
          segments.map((s) => {
            const len = c * ((s.value || 0) / total);
            const el = (
              <circle
                key={s.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                fill="none"
                stroke={s.color}
                strokeWidth={stroke}
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
              />
            );
            offset += len;
            return el;
          })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-2xl font-bold tabular-nums text-[#0b2545]">{centerTop}</div>
          <div className="text-xs text-slate-500">{centerBottom}</div>
        </div>
      </div>
    </div>
  );
}

function niceTop(v) {
  if (!v || v <= 0) return 10;
  const raw = v * 1.15;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = mag / 2 >= 1 ? mag / 2 : mag;
  return Math.max(4, Math.ceil(raw / step) * step);
}

export function BarChart({ bars, height = 230 }) {
  const top = niceTop(Math.max(0, ...bars.map((b) => b.value || 0)));
  const ticks = [1, 0.75, 0.5, 0.25, 0].map((f) => Math.round(top * f));

  return (
    <div className="flex gap-3">
      <div className="flex flex-col justify-between pb-7 text-right text-xs text-slate-400" style={{ height }}>
        {ticks.map((t, i) => (
          <span key={i} className="leading-none">{t}</span>
        ))}
      </div>
      <div className="relative flex-1">
        {/* gridlines */}
        <div className="absolute inset-x-0 top-0 flex flex-col justify-between border-b border-slate-200" style={{ height: height - 28 }}>
          {ticks.map((t, i) => (
            <div key={i} className="border-t border-dashed border-slate-200/80" style={{ height: 0 }} />
          ))}
        </div>
        {/* bars */}
        <div className="relative flex items-end justify-around gap-3" style={{ height }}>
          {bars.map((b) => {
            const pct = top > 0 ? ((b.value || 0) / top) * 100 : 0;
            return (
              <div key={b.label} className="flex h-full w-full flex-col items-center justify-end">
                <span className="mb-1 text-xs font-semibold tabular-nums text-slate-600">{b.value || 0}</span>
                <div
                  className="w-[62%] max-w-16 rounded-t-md transition-all"
                  style={{ height: `calc((100% - 28px) * ${pct / 100})`, minHeight: b.value ? 3 : 0, background: b.color }}
                />
                <span className="mt-2 h-5 text-center text-xs text-slate-500">{b.label}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
