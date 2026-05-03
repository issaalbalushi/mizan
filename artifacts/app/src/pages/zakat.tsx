import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import {
  useCalculateZakat,
  useGetZakatRecords,
  useSaveZakatRecord,
  useGetGoldPrice,
  getGetZakatRecordsQueryKey,
  getGetGoldPriceQueryKey,
} from "@workspace/api-client-react";
import type { ZakatResult, ZakatRecord } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Calculator, CheckCircle, Info, Save, TrendingUp } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { GCC_CURRENCIES } from "@/lib/currencies";

interface ZakatInputs {
  cash: number;
  gold: number;
  silver: number;
  investments: number;
  receivables: number;
  tradeGoods: number;
  otherAssets: number;
  liabilities: number;
  currency: string;
}

const defaultInputs: ZakatInputs = {
  cash: 0, gold: 0, silver: 0, investments: 0,
  receivables: 0, tradeGoods: 0, otherAssets: 0, liabilities: 0, currency: "SAR",
};

export default function Zakat() {
  const { isRtl } = useLanguage();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [inputs, setInputs] = useState<ZakatInputs>(defaultInputs);
  const [result, setResult] = useState<ZakatResult | null>(null);

  const { data: records, isLoading: recordsLoading } = useGetZakatRecords({
    query: { queryKey: getGetZakatRecordsQueryKey() },
  });

  const { data: goldPrice, isLoading: goldPriceLoading } = useGetGoldPrice({
    query: { queryKey: getGetGoldPriceQueryKey(), staleTime: 60 * 60 * 1000 },
  });

  const calculateZakat = useCalculateZakat();
  const createRecord = useSaveZakatRecord();

  const selectedCurrency = GCC_CURRENCIES.find(c => c.code === inputs.currency) ?? GCC_CURRENCIES[0];
  const liveNisab = goldPrice?.nisabByCurrency?.[inputs.currency] ?? null;

  const fmt = (amount: number) =>
    new Intl.NumberFormat(isRtl ? "ar-SA" : "en-US", {
      style: "currency",
      currency: inputs.currency,
    }).format(amount);

  const handleChange = (key: keyof ZakatInputs) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputs(prev => ({ ...prev, [key]: parseFloat(e.target.value) || 0 }));
  };

  const handleCalculate = () => {
    calculateZakat.mutate(
      {
        data: {
          cash: inputs.cash, gold: inputs.gold, silver: inputs.silver,
          investments: inputs.investments, receivables: inputs.receivables,
          tradeGoods: inputs.tradeGoods, otherAssets: inputs.otherAssets,
          liabilities: inputs.liabilities, currency: inputs.currency,
        },
      },
      { onSuccess: (data) => setResult(data) }
    );
  };

  const handleSave = () => {
    if (!result) return;
    const year = new Date().getFullYear().toString();
    createRecord.mutate(
      { data: { zakatYear: year, inputs, result } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetZakatRecordsQueryKey() });
          toast({ title: isRtl ? "تم حفظ حساب الزكاة" : "Zakat record saved" });
        },
      }
    );
  };

  const numericFields: { key: keyof ZakatInputs; label: string; labelAr: string; hint?: string; hintAr?: string }[] = [
    { key: "cash", label: "Cash & Bank Balances", labelAr: "النقد وأرصدة البنوك", hint: "All halal savings and current accounts", hintAr: "جميع حسابات التوفير والحسابات الجارية الحلال" },
    { key: "gold", label: "Gold Value", labelAr: "قيمة الذهب", hint: "Current market value of gold owned for > 1 lunar year", hintAr: "القيمة السوقية الحالية للذهب المملوك منذ أكثر من حول" },
    { key: "silver", label: "Silver Value", labelAr: "قيمة الفضة", hint: "Current market value of silver", hintAr: "القيمة السوقية الحالية للفضة" },
    { key: "investments", label: "Halal Investments", labelAr: "الاستثمارات الحلال", hint: "Sukuk, halal ETFs, stocks — current value", hintAr: "الصكوك والصناديق الإسلامية والأسهم — القيمة الحالية" },
    { key: "receivables", label: "Receivables", labelAr: "المستحقات", hint: "Loans you expect to be repaid", hintAr: "القروض التي تتوقع استردادها" },
    { key: "tradeGoods", label: "Trade Goods", labelAr: "بضائع تجارية", hint: "Inventory held for business/resale", hintAr: "المخزون المحتفظ به للتجارة أو إعادة البيع" },
    { key: "otherAssets", label: "Other Zakatable Assets", labelAr: "أصول أخرى خاضعة للزكاة", hint: "Any other assets intended for trade", hintAr: "أي أصول أخرى مُعدّة للتجارة" },
    { key: "liabilities", label: "Liabilities (Debts)", labelAr: "الديون والالتزامات", hint: "Outstanding debts due within the year", hintAr: "الديون المستحقة خلال العام" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-serif font-bold text-primary">{isRtl ? "الزكاة" : "Zakat"}</h1>
        <p className="text-muted-foreground">
          {isRtl ? "احسب زكاتك وفق السنة النبوية المشرفة" : "Calculate your Zakat according to the Sunnah"}
        </p>
      </div>

      {/* Live gold price banner */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="flex gap-3 bg-secondary/10 border border-secondary/20 rounded-lg p-4">
          <Info className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
          <p className="text-sm text-foreground/80">
            {isRtl
              ? "يُحتسب النصاب وفق معيار الذهب (85 جراماً)، وهو المعيار المعتمد لدى أغلب المؤسسات المالية الإسلامية. معدل الزكاة 2.5% من صافي الثروة الزكوية بعد مرور الحول."
              : "Nisab uses the gold standard (85g), adopted by most Islamic finance institutions. Zakat rate is 2.5% of net zakatable wealth held for one lunar year (hawl)."}
          </p>
        </div>

        <Card className="border-secondary/20 bg-secondary/5">
          <CardContent className="pt-4 pb-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-secondary" />
              <span className="text-sm font-medium text-secondary">
                {isRtl ? "سعر الذهب المباشر (85 جرام)" : "Live Gold Price (85g Nisab)"}
              </span>
              {goldPrice?.isFallback && (
                <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                  {isRtl ? "تقديري" : "est."}
                </span>
              )}
            </div>
            {goldPriceLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-6 w-32" />
                <Skeleton className="h-4 w-48" />
              </div>
            ) : goldPrice ? (
              <div className="space-y-1">
                <p className="text-xl font-bold font-serif">
                  {isRtl
                    ? `${(goldPrice.nisabByCurrency?.[inputs.currency] ?? 0).toLocaleString("ar-SA")} ${selectedCurrency.symbol}`
                    : `${selectedCurrency.symbol} ${(goldPrice.nisabByCurrency?.[inputs.currency] ?? 0).toLocaleString()}`}
                </p>
                <p className="text-xs text-muted-foreground">
                  {isRtl
                    ? `الذهب: ${goldPrice.goldSarPerGram.toFixed(2)} ر.س/جرام • محدَّث: ${format(new Date(goldPrice.lastUpdated), "HH:mm")}`
                    : `Gold: SAR ${goldPrice.goldSarPerGram.toFixed(2)}/g • Updated: ${format(new Date(goldPrice.lastUpdated), "HH:mm")}`}
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Input form */}
        <Card className="border-border/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calculator className="w-5 h-5 text-primary" />
              {isRtl ? "أدخل أصولك" : "Enter Your Assets"}
            </CardTitle>
            <CardDescription>
              {isRtl ? "أدخل القيم بالعملة المختارة" : "Enter values in your selected currency"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Currency selector */}
            <div className="space-y-1.5">
              <Label>{isRtl ? "العملة" : "Currency"}</Label>
              <Select value={inputs.currency} onValueChange={(val) => setInputs(prev => ({ ...prev, currency: val }))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GCC_CURRENCIES.map(c => (
                    <SelectItem key={c.code} value={c.code}>
                      {c.flag} {c.code} — {isRtl ? c.nameAr : c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {liveNisab && (
                <p className="text-xs text-muted-foreground">
                  {isRtl ? `النصاب الحالي: ` : `Current nisab: `}
                  <span className="font-medium text-secondary">
                    {new Intl.NumberFormat(isRtl ? "ar-SA" : "en-US", { style: "currency", currency: inputs.currency }).format(liveNisab)}
                  </span>
                </p>
              )}
            </div>

            <Separator />

            {numericFields.map(({ key, label, labelAr, hint, hintAr }) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={key} className={key === "liabilities" ? "text-destructive" : ""}>
                  {isRtl ? labelAr : label}
                </Label>
                <Input
                  id={key}
                  type="number"
                  min="0"
                  step="0.01"
                  value={inputs[key] === 0 ? "" : inputs[key]}
                  onChange={handleChange(key)}
                  placeholder="0.00"
                  className={key === "liabilities" ? "border-destructive/30" : ""}
                />
                {(hint || hintAr) && (
                  <p className="text-xs text-muted-foreground">{isRtl ? hintAr : hint}</p>
                )}
              </div>
            ))}

            <Button
              className="w-full mt-4"
              onClick={handleCalculate}
              disabled={calculateZakat.isPending}
            >
              <Calculator className="w-4 h-4 mr-2" />
              {isRtl ? "احسب الزكاة" : "Calculate Zakat"}
            </Button>
          </CardContent>
        </Card>

        {/* Result */}
        <div className="space-y-6">
          {calculateZakat.isPending ? (
            <Card>
              <CardContent className="pt-6 space-y-4">
                <Skeleton className="h-8 w-1/2" />
                <Skeleton className="h-16 w-3/4" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ) : result ? (
            <Card className={`border-2 ${result.isAboveNisab ? "border-primary/30 bg-primary/5" : "border-border/50"}`}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle className={`w-5 h-5 ${result.isAboveNisab ? "text-primary" : "text-muted-foreground"}`} />
                  {isRtl ? "نتيجة الحساب" : "Calculation Result"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {result.isAboveNisab ? (
                  <div className="text-center py-4 bg-primary rounded-lg text-primary-foreground">
                    <p className="text-sm opacity-80 mb-1">{isRtl ? "الزكاة المستحقة" : "Zakat Due"}</p>
                    <p className="text-4xl font-serif font-bold">{fmt(result.zakatDue)}</p>
                  </div>
                ) : (
                  <div className="text-center py-4 bg-muted rounded-lg">
                    <p className="text-muted-foreground text-sm mb-1">{isRtl ? "لا تجب الزكاة" : "Zakat Not Obligatory"}</p>
                    <p className="text-lg font-medium">{isRtl ? "ثروتك دون النصاب" : "Your wealth is below the nisab threshold"}</p>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{isRtl ? "إجمالي الأصول الزكوية" : "Total Zakatable Assets"}</span>
                    <span className="font-medium">{fmt(result.totalZakatableAssets)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{isRtl ? "إجمالي الديون" : "Total Liabilities"}</span>
                    <span className="font-medium text-destructive">{fmt(result.totalLiabilities)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-sm font-semibold">
                    <span className="font-medium">{isRtl ? "صافي الثروة الزكوية" : "Net Zakatable Wealth"}</span>
                    <span className="font-bold text-primary">{fmt(result.netZakatableWealth)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{isRtl ? "نصاب الذهب (85 جرام)" : "Gold Nisab (85g)"}</span>
                    <span>{fmt(result.nisabThreshold)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{isRtl ? "معدل الزكاة" : "Zakat Rate"}</span>
                    <span>2.5%</span>
                  </div>
                </div>

                {result.isAboveNisab && (
                  <Button onClick={handleSave} disabled={createRecord.isPending} variant="outline" className="w-full">
                    <Save className="w-4 h-4 mr-2" />
                    {isRtl ? "حفظ السجل" : "Save Record"}
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed border-2 border-border/40">
              <CardContent className="pt-8 pb-8 text-center text-muted-foreground">
                <Calculator className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>{isRtl ? "أدخل أصولك واضغط احسب الزكاة" : "Enter your assets and press Calculate Zakat"}</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* History */}
      {recordsLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : records && records.length > 0 ? (
        <div className="space-y-3">
          <h2 className="text-xl font-serif font-bold">{isRtl ? "السجل" : "History"}</h2>
          {records.map((record: ZakatRecord) => (
            <Card key={record.id} className="border-border/50">
              <CardContent className="pt-4 pb-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{isRtl ? `السنة الهجرية: ${record.zakatYear}` : `Year: ${record.zakatYear}`}</p>
                    <p className="text-sm text-muted-foreground">{format(new Date(record.createdAt), "PPP")}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-serif font-bold text-primary">
                      {new Intl.NumberFormat(isRtl ? "ar-SA" : "en-US", {
                        style: "currency",
                        currency: (record.result as ZakatResult).currency ?? "SAR",
                      }).format((record.result as ZakatResult).zakatDue)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {(record.result as ZakatResult).isAboveNisab
                        ? (isRtl ? "زكاة واجبة" : "Zakat obligatory")
                        : (isRtl ? "دون النصاب" : "Below nisab")}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : null}
    </div>
  );
}
