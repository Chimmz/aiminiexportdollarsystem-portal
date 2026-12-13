'use client';

import { useId } from 'react';
import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { cn } from '@/lib/utils';

// Generic single-series day trend -- same gradient-area shape as
// usage-line-chart.tsx (that one's dataKey/label are hardcoded to
// "tokens", which is specific to one user's own usage; this is the admin
// Overview's reusable counterpart for whichever cross-user series it's
// handed: revenue one call, signups the next).

function formatShortDate(value: string): string {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

// A serializable discriminant, not a function prop -- this component is
// rendered from a Server Component (admin/page.tsx), which can't pass a
// closure across the server/client boundary ("Functions cannot be passed
// directly to Client Components"). Add a case here rather than ever
// going back to a valueFormatter prop.
type ValueFormat = 'number' | 'currency';

function formatValue(value: number, format: ValueFormat): string {
  if (format === 'currency') return `₦${value.toLocaleString('en-US')}`;
  return value.toLocaleString('en-US');
}

interface TrendLineChartProps {
  data: { date: string; value: number }[];
  seriesLabel: string;
  valueFormat?: ValueFormat;
  className?: string;
}

export function TrendLineChart({
  data,
  seriesLabel,
  valueFormat = 'number',
  className,
}: TrendLineChartProps) {
  const gradientId = `trend-${useId()}`;
  const chartConfig: ChartConfig = {
    value: { label: seriesLabel, color: 'var(--primary)' },
  };

  return (
    <ChartContainer config={chartConfig} className={cn('h-28 w-full', className)}>
      <AreaChart data={data} margin={{ left: 0, right: 8, top: 4, bottom: 0 }}>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-value)" stopOpacity={0.175} />
            <stop offset="95%" stopColor="var(--color-value)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="3 3" />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={6}
          minTickGap={28}
          interval="preserveStartEnd"
          tickFormatter={formatShortDate}
          fontSize={10}
        />
        <ChartTooltip
          content={
            <ChartTooltipContent
              labelFormatter={(v) => formatShortDate(String(v))}
              formatter={(value) => formatValue(Number(value), valueFormat)}
            />
          }
        />
        <Area
          dataKey="value"
          type="monotone"
          stroke="var(--color-value)"
          strokeWidth={2}
          fill={`url(#${gradientId})`}
          dot={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}
