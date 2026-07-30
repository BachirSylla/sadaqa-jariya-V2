import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext';
import { formatFCFA, formatFCFACompact } from '../../lib/format';

const CATEGORICAL = ['#0B5D3B', '#C9A227', '#0F7A4E', '#E0BD63', '#34d399', '#0369a1', '#9d6b1f', '#14b8a6', '#65a30d'];

function TooltipBox({ active, payload, label, money }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-card dark:border-white/10 dark:bg-[#101c16]">
      {label && <p className="mb-1 font-semibold text-slate-700 dark:text-slate-200">{label}</p>}
      {payload.map((p: any, i: number) => (
        <p key={i} className="font-medium text-slate-600 dark:text-slate-300">
          {p.name && p.name !== 'value' ? `${p.name} : ` : ''}
          {money ? formatFCFA(p.value) : p.value}
        </p>
      ))}
    </div>
  );
}

export function ContributionsAreaChart({ data }: { data: { label: string; value: number }[] }) {
  const { theme } = useTheme();
  const grid = theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)';
  const axis = theme === 'dark' ? '#64748b' : '#94a3b8';
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
        <defs>
          <linearGradient id="areaGreen" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0B5D3B" stopOpacity={0.35} />
            <stop offset="100%" stopColor="#0B5D3B" stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: axis }} axisLine={false} tickLine={false} />
        <YAxis
          tick={{ fontSize: 11, fill: axis }}
          axisLine={false}
          tickLine={false}
          width={54}
          tickFormatter={(v) => formatFCFACompact(v).replace(' FCFA', '')}
        />
        <Tooltip content={<TooltipBox money />} cursor={{ stroke: grid, strokeWidth: 1 }} />
        <Area
          type="monotone"
          dataKey="value"
          name="Cotisations"
          stroke="#0B5D3B"
          strokeWidth={2.5}
          fill="url(#areaGreen)"
          dot={{ r: 3, fill: '#C9A227', strokeWidth: 0 }}
          activeDot={{ r: 5 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function CollectedVsSpentChart({ data }: { data: { label: string; Collecté: number; Dépensé: number }[] }) {
  const { theme } = useTheme();
  const axis = theme === 'dark' ? '#64748b' : '#94a3b8';
  return (
    <ResponsiveContainer width="100%" height={260}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -6, bottom: 0 }} barGap={4}>
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: axis }} axisLine={false} tickLine={false} />
        <YAxis
          tick={{ fontSize: 11, fill: axis }}
          axisLine={false}
          tickLine={false}
          width={54}
          tickFormatter={(v) => formatFCFACompact(v).replace(' FCFA', '')}
        />
        <Tooltip content={<TooltipBox money />} cursor={{ fill: 'rgba(11,93,59,0.05)' }} />
        <Bar dataKey="Collecté" fill="#0B5D3B" radius={[5, 5, 0, 0]} maxBarSize={26} />
        <Bar dataKey="Dépensé" fill="#C9A227" radius={[5, 5, 0, 0]} maxBarSize={26} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CategoryDonut({ data, money = true }: { data: { name: string; value: number }[]; money?: boolean }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  if (total === 0) return <EmptyChart />;
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <ResponsiveContainer width={180} height={180}>
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius={54} outerRadius={80} paddingAngle={2} stroke="none">
            {data.map((_, i) => (
              <Cell key={i} fill={CATEGORICAL[i % CATEGORICAL.length]} />
            ))}
          </Pie>
          <Tooltip content={<TooltipBox money={money} />} />
        </PieChart>
      </ResponsiveContainer>
      <ul className="flex-1 space-y-2">
        {data.map((d, i) => (
          <li key={d.name} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: CATEGORICAL[i % CATEGORICAL.length] }} />
            <span className="flex-1 truncate text-slate-600 dark:text-slate-300">{d.name}</span>
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              {money ? formatFCFACompact(d.value) : d.value}
            </span>
            <span className="w-10 text-right text-xs text-slate-400">{Math.round((d.value / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function HorizontalBars({ data, money = true }: { data: { name: string; value: number }[]; money?: boolean }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  if (data.length === 0) return <EmptyChart />;
  return (
    <ul className="space-y-3">
      {data.map((d, i) => (
        <li key={d.name}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="truncate text-slate-600 dark:text-slate-300">{d.name}</span>
            <span className="font-semibold text-slate-800 dark:text-slate-100">
              {money ? formatFCFACompact(d.value) : d.value}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-white/5">
            <div
              className="h-full rounded-full"
              style={{ width: `${(d.value / max) * 100}%`, background: CATEGORICAL[i % CATEGORICAL.length] }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-40 items-center justify-center text-sm text-slate-400">Pas encore de données à afficher</div>
  );
}
