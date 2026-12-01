/**
 * Shared presentation primitives for the CRM/analytics shell.
 *
 * These are pure markup: no data fetching, no state, no permission logic.
 * Pages keep owning their actions and their loading/empty decisions.
 */
import type { ReactNode } from 'react';

export function PageHeader({ eyebrow, title, meta, actions, live }: {
  eyebrow: string;
  title: string;
  meta?: ReactNode;
  actions?: ReactNode;
  live?: boolean;
}) {
  return (
    <header className="page-head">
      <div>
        <div className="page-eyebrow">{eyebrow}</div>
        <h1 className="page-title">{title}</h1>
        {meta != null && <div className="page-meta">{live && <span className="live-dot" />}{meta}</div>}
      </div>
      {actions != null && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function Kpi({ label, value, delta, note }: {
  label: string;
  value: ReactNode;
  delta?: { direction: 'up' | 'down'; text: string };
  note?: ReactNode;
}) {
  return (
    <div className="kpi">
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {(delta || note != null) && (
        <div className="kpi-foot">
          {delta && <span className={`delta ${delta.direction}`}>{delta.text}</span>}
          {note}
        </div>
      )}
    </div>
  );
}

export function KpiGrid({ children }: { children: ReactNode }) {
  return <div className="kpi-grid">{children}</div>;
}

export function Panel({ title, value, sub, actions, children, split }: {
  title: ReactNode;
  value?: ReactNode;
  sub?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  split?: boolean;
}) {
  return (
    <section className={`panel${split ? ' panel-split' : ''}`}>
      <div className="panel-head">
        <div>
          <div className="panel-title">{title}</div>
          {value != null && <div className="panel-value">{value}</div>}
          {sub != null && <div className="panel-sub">{sub}</div>}
        </div>
        {actions != null && <div className="page-actions">{actions}</div>}
      </div>
      <div className="panel-body">{children}</div>
    </section>
  );
}

/** Inline SVG sparkline. Cheap enough for a 100-row table; Recharts is not. */
export function Sparkline({ values, label }: { values: number[]; label?: string }) {
  if (values.length < 2) return <span className="muted" style={{ fontSize: 10 }}>—</span>;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const w = 92;
  const h = 26;
  const points = values.map((v, i) => {
    const x = (i / (values.length - 1)) * w;
    const y = h - 2 - ((v - min) / span) * (h - 6);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = `M${points.join(' L')}`;
  const area = `${line} L${w},${h} L0,${h} Z`;
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" role="img" aria-label={label ?? 'trend'}>
      <path d={area} fill="currentColor" opacity={0.14} />
      <path className="line" d={line} />
    </svg>
  );
}

/** The segmented meter from the CRM reference: filled blocks, not a slider. */
export function SegmentedMeter({ value, max = 100, segments = 14, warnBelow = 40 }: {
  value: number; max?: number; segments?: number; warnBelow?: number;
}) {
  const pct = Math.max(0, Math.min(1, max === 0 ? 0 : value / max));
  const on = Math.round(pct * segments);
  const warn = pct * 100 < warnBelow;
  return (
    <span className="segmeter" role="img" aria-label={`${Math.round(pct * 100)}%`}>
      {Array.from({ length: segments }, (_, i) => (
        <i key={i} className={i < on ? (warn ? 'warn' : 'on') : ''} />
      ))}
    </span>
  );
}

export function BarChart({ bars }: { bars: { label: string; value: number; hot?: boolean }[] }) {
  const max = Math.max(1, ...bars.map((bar) => bar.value));
  return (
    <div className="barchart">
      {bars.map((bar) => (
        <div className="bar-col" key={bar.label} title={`${bar.label}: ${bar.value}`}>
          <div className={`bar${bar.hot ? ' hot' : ''}`} style={{ height: `${Math.max(2, (bar.value / max) * 100)}%` }} />
          <span className="bar-label">{bar.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Breakdown({ rows }: {
  rows: { label: string; value: number; color?: 'blue' | 'amber' | 'violet' | 'red' | 'accent' }[];
}) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  return (
    <div className="breakdown">
      {rows.map((row) => (
        <div className="bd-row" key={row.label}>
          <span className="bd-label">{row.label}</span>
          <span className="bd-track">
            <span className={`bd-fill${row.color && row.color !== 'accent' ? ` ${row.color}` : ''}`} style={{ width: `${(row.value / max) * 100}%` }} />
          </span>
          <span className="bd-value">{row.value}</span>
        </div>
      ))}
    </div>
  );
}

export function GrowthPills({ items }: { items: { label: string; direction: 'up' | 'down'; text: string }[] }) {
  return (
    <div className="growth-pills">
      {items.map((item) => (
        <span className={`growth-pill ${item.direction}`} key={item.label} title={item.label}>
          {item.label} {item.text}
        </span>
      ))}
    </div>
  );
}

export function TabStrip<T extends string>({ tabs, value, onChange }: {
  tabs: { key: T; label: string; count?: number }[];
  value: T;
  onChange: (key: T) => void;
}) {
  return (
    <div className="tabstrip" role="tablist">
      {tabs.map((tab) => (
        <button
          key={tab.key}
          role="tab"
          aria-selected={value === tab.key}
          className={value === tab.key ? 'active' : ''}
          onClick={() => onChange(tab.key)}
        >
          {tab.label}{tab.count != null && tab.count > 0 ? ` ${tab.count}` : ''}
        </button>
      ))}
    </div>
  );
}
