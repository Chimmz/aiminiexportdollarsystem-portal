'use client';

import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { cn } from '@/lib/utils';

// Horizontal, not vertical columns -- the category axis here is a name or
// email, which runs far too long to sit upright under a column without
// colliding with its neighbors. A single series (tokens) needs no legend
// box per the dataviz skill -- the card title already says what's plotted
// -- so this only ever carries the bar's own direct value label, at the
// tip, same convention TrendLineChart/UsageLineChart already use for
// color (var(--primary), not a categorical palette).
const chartConfig: ChartConfig = {
  tokens: { label: 'Tokens', color: 'var(--primary)' },
};

function formatTokens(value: number): string {
  return value.toLocaleString('en-US');
}

interface TokenSpendBarChartProps {
  data: { name: string; tokens: number }[];
  className?: string;
}

export function TokenSpendBarChart({ data, className }: TokenSpendBarChartProps) {
  // Longest label sets the axis width so a long email doesn't get
  // truncated -- capped so one outlier name can't eat the whole chart.
  const longestLabel = Math.max(0, ...data.map((d) => d.name.length));
  const yAxisWidth = Math.min(180, Math.max(80, longestLabel * 6.5));

  return (
    <ChartContainer config={chartConfig} className={cn('aspect-auto h-96 w-full', className)}>
      <BarChart data={data} layout="vertical" margin={{ left: 0, right: 32, top: 4, bottom: 0 }}>
        <CartesianGrid horizontal={false} strokeDasharray="3 3" />
        <XAxis type="number" tickLine={false} axisLine={false} fontSize={10} />
        <YAxis
          type="category"
          dataKey="name"
          tickLine={false}
          axisLine={false}
          width={yAxisWidth}
          fontSize={11}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent formatter={(value) => formatTokens(Number(value))} />}
        />
        <Bar dataKey="tokens" fill="var(--color-tokens)" radius={[0, 4, 4, 0]} barSize={22}>
          <LabelList
            dataKey="tokens"
            position="right"
            className="fill-foreground"
            fontSize={11}
            formatter={(value) => (value == null ? '' : formatTokens(Number(value)))}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
}
