import {
  useGetDashboardSummary,
  getGetDashboardSummaryQueryKey,
  useGetDashboardMonthlyTrends,
  getGetDashboardMonthlyTrendsQueryKey,
} from "@workspace/api-client-react";
import { useLanguage } from "@/lib/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Wallet, TrendingUp, TrendingDown, HeartHandshake } from "lucide-react";
import { format } from "date-fns";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const CHART_COLORS = [
  "#2D6A4F",
  "#52B788",
  "#B7E4C7",
  "#74C69D",
  "#40916C",
  "#1B4332",
  "#95D5B2",
  "#D8F3DC",
];

export default function Dashboard() {
  const { isRtl } = useLanguage();
  const { data: summary, isLoading } = useGetDashboardSummary({
    query: { queryKey: getGetDashboardSummaryQueryKey() },
  });
  const { data: monthlyTrends, isLoading: trendsLoading } =
    useGetDashboardMonthlyTrends({
      query: { queryKey: getGetDashboardMonthlyTrendsQueryKey() },
    });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(isRtl ? "ar-SA" : "en-US", {
      style: "currency",
      currency: "SAR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatTooltipValue = (value: number) => formatCurrency(value);

  if (isLoading) {
    return (
      <div className="space-y-6 animate-in fade-in">
        <h1 className="text-3xl font-serif font-bold text-primary">
          {isRtl ? "نظرة عامة" : "Overview"}
        </h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-8 w-8 rounded-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!summary) return null;

  const trendData = monthlyTrends?.map((m) => ({
    name: isRtl ? m.monthAr : m.month,
    [isRtl ? "الدخل" : "Income"]: m.income,
    [isRtl ? "المصروفات" : "Expenses"]: m.expenses,
  })) ?? [];

  const incomeKey = isRtl ? "الدخل" : "Income";
  const expensesKey = isRtl ? "المصروفات" : "Expenses";

  const pieData = summary.spendingByCategory.map((cat) => ({
    name: isRtl ? cat.categoryNameAr || cat.categoryName : cat.categoryName,
    value: cat.amount,
    color: cat.color,
  }));

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-serif font-bold text-primary">
          {isRtl ? "نظرة عامة" : "Overview"}
        </h1>
        <p className="text-muted-foreground">
          {isRtl ? "ملخص لمركزك المالي" : "A summary of your financial position"}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-primary text-primary-foreground border-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium opacity-90">
              {isRtl ? "صافي الثروة" : "Net Worth"}
            </CardTitle>
            <div className="w-8 h-8 rounded-full bg-primary-foreground/20 flex items-center justify-center">
              <Wallet className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(summary.netWorth)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {isRtl ? "إجمالي الاستثمارات" : "Total Investments"}
            </CardTitle>
            <div className="w-8 h-8 rounded-full bg-secondary/20 text-secondary flex items-center justify-center">
              <TrendingUp className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(summary.totalInvestments)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {isRtl ? "الإنفاق الشهري" : "Monthly Spend"}
            </CardTitle>
            <div className="w-8 h-8 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
              <TrendingDown className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(summary.monthlyExpenses)}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {isRtl ? "الزكاة المستحقة (تقديري)" : "Zakat Due (Est.)"}
            </CardTitle>
            <div className="w-8 h-8 rounded-full bg-accent/20 text-accent flex items-center justify-center">
              <HeartHandshake className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(summary.zakatDue)}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-serif">
              {isRtl ? "الدخل مقابل المصروفات (6 أشهر)" : "Income vs Expenses (6 months)"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {trendsLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : trendData.length > 0 ? (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={trendData}
                  margin={{ top: 4, right: 8, left: 8, bottom: 4 }}
                  barCategoryGap="30%"
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) =>
                      new Intl.NumberFormat("en-US", {
                        notation: "compact",
                        maximumFractionDigits: 0,
                      }).format(v)
                    }
                    width={52}
                  />
                  <Tooltip
                    formatter={formatTooltipValue}
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: 13,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 13 }} />
                  <Bar dataKey={incomeKey} fill="#40916C" radius={[4, 4, 0, 0]} />
                  <Bar dataKey={expensesKey} fill="#E63946" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                {isRtl ? "لا توجد بيانات" : "No data available"}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-serif">
              {isRtl ? "الإنفاق حسب الفئة" : "Spending by Category"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius="55%"
                      outerRadius="80%"
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.color || CHART_COLORS[index % CHART_COLORS.length]}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      formatter={formatTooltipValue}
                      contentStyle={{
                        background: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                        fontSize: 13,
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-col gap-2 min-w-[130px]">
                  {pieData.map((entry, index) => (
                    <div key={index} className="flex items-center gap-2 text-sm">
                      <div
                        className="w-3 h-3 rounded-full flex-shrink-0"
                        style={{
                          backgroundColor:
                            entry.color || CHART_COLORS[index % CHART_COLORS.length],
                        }}
                      />
                      <span className="text-muted-foreground truncate">{entry.name}</span>
                      <span className="font-medium ml-auto">{formatCurrency(entry.value)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-64 text-muted-foreground">
                {isRtl ? "لا توجد بيانات إنفاق" : "No spending data available"}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-serif">
            {isRtl ? "المعاملات الأخيرة" : "Recent Transactions"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {summary.recentTransactions.length > 0 ? (
            <div className="space-y-4">
              {summary.recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0"
                >
                  <div>
                    <p className="font-medium">
                      {isRtl ? tx.descriptionAr || tx.description : tx.description}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {format(new Date(tx.date), "PPP")}
                    </p>
                  </div>
                  <div
                    className={`font-semibold ${
                      tx.type === "expense" ? "text-destructive" : "text-chart-3"
                    }`}
                  >
                    {tx.type === "expense" ? "-" : "+"}
                    {formatCurrency(tx.amount)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              {isRtl ? "لا توجد معاملات أخيرة" : "No recent transactions"}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
