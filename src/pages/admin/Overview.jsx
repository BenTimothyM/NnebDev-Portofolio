import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Code2, Eye, FolderGit2, Mail, Users } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { QUERY_KEYS } from '../../hooks/usePortfolioData';
import { useTheme } from '../../hooks/useTheme';
import { AdminTableSkeleton } from '../../components/Skeletons';

function getBucketKey(isoString, range) {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return null;
  if (range === 'monthly') {
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  }
  if (range === 'weekly') {
    const start = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    const day = start.getUTCDay();
    start.setUTCDate(start.getUTCDate() - day);
    return start.toISOString().slice(0, 10);
  }
  return d.toISOString().slice(0, 10);
}

function formatBucketLabel(key, range) {
  if (range === 'monthly') {
    const [year, month] = key.split('-');
    const date = new Date(Date.UTC(Number(year), Number(month) - 1, 1));
    return new Intl.DateTimeFormat('en-US', { month: 'short', year: '2-digit' }).format(date);
  }
  const date = new Date(`${key}T00:00:00Z`);
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date);
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xs border border-hairline bg-surface px-3 py-2 type-mono-sm text-ink">
      <p className="mb-1 font-bold">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="text-muted">
          {entry.name}: <span className="text-ink">{entry.value}</span>
        </p>
      ))}
    </div>
  );
}

export function Overview() {
  const { theme } = useTheme();
  const [range, setRange] = useState('daily');

  const viewsQuery = useQuery({
    queryKey: QUERY_KEYS.pageViews,
    queryFn: async () => {
      if (!supabase) return [];
      const { data, error } = await supabase
        .from('page_views')
        .select('visitor_session, device_type, created_at')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const countsQuery = useQuery({
    queryKey: ['admin_counts'],
    queryFn: async () => {
      if (!supabase) {
        return { projects: 0, certificates: 0, skills: 0, unreadMessages: 0 };
      }
      const [projects, certificates, skills, unread] = await Promise.all([
        supabase.from('projects').select('id', { count: 'exact', head: true }),
        supabase.from('certificates').select('id', { count: 'exact', head: true }),
        supabase.from('skills').select('id', { count: 'exact', head: true }),
        supabase
          .from('messages')
          .select('id', { count: 'exact', head: true })
          .eq('is_read', false),
      ]);
      return {
        projects: projects.count ?? 0,
        certificates: certificates.count ?? 0,
        skills: skills.count ?? 0,
        unreadMessages: unread.count ?? 0,
      };
    },
  });

  const stats = useMemo(() => {
    const rows = viewsQuery.data || [];
    const sessions = new Set(rows.map((r) => r.visitor_session));
    const bucketMap = new Map();

    for (const row of rows) {
      const key = getBucketKey(row.created_at, range);
      if (!key) continue;
      if (!bucketMap.has(key)) {
        bucketMap.set(key, { key, views: 0, sessions: new Set() });
      }
      const entry = bucketMap.get(key);
      entry.views += 1;
      entry.sessions.add(row.visitor_session);
    }

    const chartData = Array.from(bucketMap.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(range === 'daily' ? -14 : -12)
      .map((entry) => ({
        label: formatBucketLabel(entry.key, range),
        views: entry.views,
        unique: entry.sessions.size,
      }));

    return {
      totalViews: rows.length,
      uniqueVisitors: sessions.size,
      chartData,
    };
  }, [viewsQuery.data, range]);

  const colors =
    theme === 'dark'
      ? { views: '#FFFFFF', unique: '#737373', grid: '#262626', tick: '#A3A3A3' }
      : { views: '#000000', unique: '#737373', grid: '#E5E5E5', tick: '#525252' };

  const cards = [
    { label: 'total page views', value: stats.totalViews, icon: Eye },
    { label: 'unique visitors', value: stats.uniqueVisitors, icon: Users },
    { label: 'projects', value: countsQuery.data?.projects ?? 0, icon: FolderGit2 },
    { label: 'certificates', value: countsQuery.data?.certificates ?? 0, icon: Award },
    { label: 'skills', value: countsQuery.data?.skills ?? 0, icon: Code2 },
    { label: 'unread messages', value: countsQuery.data?.unreadMessages ?? 0, icon: Mail },
  ];

  return (
    <div className="space-y-6">
      <div>
        <p className="type-mono-sm text-muted">analytics</p>
        <h1 className="type-h1 text-ink">overview</h1>
      </div>

      {viewsQuery.isLoading || countsQuery.isLoading ? (
        <AdminTableSkeleton rows={4} />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {cards.map(({ label, value, icon: Icon }) => (
              <div key={label} className="card p-5">
                <div className="flex items-center justify-between text-muted">
                  <span className="type-label">{label}</span>
                  <Icon className="h-4 w-4" />
                </div>
                <p className="type-metric-xl mt-2 text-ink">{value.toLocaleString()}</p>
              </div>
            ))}
          </div>

          <div className="card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="type-h2 text-ink">visitor traffic</h2>
                <p className="text-[13px] text-muted">
                  Page views vs. unique browser sessions on <code className="font-mono">/</code>
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-xs border border-hairline bg-bg p-1">
                {['daily', 'weekly', 'monthly'].map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setRange(opt)}
                    className={`rounded-xs px-2.5 py-1 text-[12px] font-medium lowercase transition-colors ${
                      range === opt
                        ? 'bg-accent text-accent-fg'
                        : 'text-muted hover:text-ink'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>

            {stats.chartData.length === 0 ? (
              <div className="border border-hairline bg-bg py-16 text-center text-[13px] text-muted">
                No traffic recorded yet. Public visits to <code className="font-mono">/</code> will appear here.
              </div>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={stats.chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke={colors.grid} strokeDasharray="3 3" vertical={false} />
                    <XAxis
                      dataKey="label"
                      stroke={colors.grid}
                      tick={{ fill: colors.tick, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    />
                    <YAxis
                      allowDecimals={false}
                      stroke={colors.grid}
                      tick={{ fill: colors.tick, fontSize: 11, fontFamily: 'JetBrains Mono' }}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="views" name="Page Views" fill={colors.views} radius={[0, 0, 0, 0]} />
                    <Bar dataKey="unique" name="Unique Visitors" fill={colors.unique} radius={[0, 0, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
