import { useGetDashboardSummary, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { useLanguage } from "@/lib/i18n";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Wallet, TrendingUp, TrendingDown, HeartHandshake } from "lucide-react";
import { format } from "date-fns";

export default function Dashboard() {
  const { isRtl } = useLanguage();
  const { data: summary, isLoading } = useGetDashboardSummary({ query: { queryKey: getGetDashboardSummaryQueryKey() } });

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
      style: 'currency',
      currency: 'SAR',
    }).format(amount);
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-in fade-in">
        <h1 className="text-3xl font-serif font-bold text-primary">{isRtl ? "نظرة عامة" : "Overview"}</h1>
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

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-serif font-bold text-primary">{isRtl ? "نظرة عامة" : "Overview"}</h1>
        <p className="text-muted-foreground">{isRtl ? "ملخص لمركزك المالي" : "A summary of your financial position"}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-primary text-primary-foreground border-none">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium opacity-90">{isRtl ? "صافي الثروة" : "Net Worth"}</CardTitle>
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
            <CardTitle className="text-sm font-medium text-muted-foreground">{isRtl ? "إجمالي الاستثمارات" : "Total Investments"}</CardTitle>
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
            <CardTitle className="text-sm font-medium text-muted-foreground">{isRtl ? "الإنفاق الشهري" : "Monthly Spend"}</CardTitle>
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
            <CardTitle className="text-sm font-medium text-muted-foreground">{isRtl ? "الزكاة المستحقة (تقديري)" : "Zakat Due (Est.)"}</CardTitle>
            <div className="w-8 h-8 rounded-full bg-accent/20 text-accent flex items-center justify-center">
              <HeartHandshake className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(summary.zakatDue)}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-serif">{isRtl ? "المعاملات الأخيرة" : "Recent Transactions"}</CardTitle>
          </CardHeader>
          <CardContent>
            {summary.recentTransactions.length > 0 ? (
              <div className="space-y-4">
                {summary.recentTransactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                    <div>
                      <p className="font-medium">{isRtl ? tx.descriptionAr || tx.description : tx.description}</p>
                      <p className="text-sm text-muted-foreground">{format(new Date(tx.date), "PPP")}</p>
                    </div>
                    <div className={`font-semibold ${tx.type === "expense" ? "text-destructive" : "text-chart-3"}`}>
                      {tx.type === "expense" ? "-" : "+"}{formatCurrency(tx.amount)}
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

        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-serif">{isRtl ? "الإنفاق حسب الفئة" : "Spending by Category"}</CardTitle>
          </CardHeader>
          <CardContent>
            {summary.spendingByCategory.length > 0 ? (
              <div className="space-y-4">
                {summary.spendingByCategory.map((cat) => (
                  <div key={cat.categoryId} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                      <span>{isRtl ? cat.categoryNameAr : cat.categoryName}</span>
                    </div>
                    <span className="font-medium">{formatCurrency(cat.amount)}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                {isRtl ? "لا توجد بيانات إنفاق" : "No spending data available"}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
