import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/utils/format';

export interface MonthlyChartPoint {
  label: string;
  deposits: number;
  withdrawals: number;
}

interface MonthlyTransactionChartProps {
  data: MonthlyChartPoint[];
  title?: string;
  subtitle?: string;
}

export function MonthlyTransactionChart({
  data,
  title = 'Transaction Flow',
  subtitle = 'Simulated deposits vs. withdrawals & transfers',
}: MonthlyTransactionChartProps) {
  return (
    <Card className="h-full">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#F8FAFC]">{title}</h3>
          <p className="text-xs text-[#94A3B8]">{subtitle}</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-[#94A3B8]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#10B981]" />
            Deposits
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#38BDF8]" />
            Outflows
          </span>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
            <defs>
              <linearGradient id="depositGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="outflowGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(148,163,184,0.1)" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="label"
              stroke="#64748B"
              fontSize={11}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              stroke="#64748B"
              fontSize={11}
              tickLine={false}
              axisLine={false}
              tickFormatter={(val: number) => `$${Math.round(val / 100)}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: '#111C30',
                borderColor: 'rgba(148,163,184,0.2)',
                borderRadius: '12px',
                fontSize: '12px',
                color: '#F8FAFC',
              }}
              formatter={(value: unknown, name: unknown) => [
                formatCurrency(Number(value ?? 0)),
                String(name) === 'deposits' ? 'Deposits' : 'Outflows',
              ]}
            />
            <Area
              type="monotone"
              dataKey="deposits"
              stroke="#10B981"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#depositGrad)"
            />
            <Area
              type="monotone"
              dataKey="withdrawals"
              stroke="#38BDF8"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#outflowGrad)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
