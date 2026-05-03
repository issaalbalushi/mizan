import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import {
  useCalculateZakat,
  useGetZakatRecords,
  useSaveZakatRecord,
  getGetZakatRecordsQueryKey,
} from "@workspace/api-client-react";
import type { ZakatResult, ZakatRecord } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Calculator, CheckCircle, Info, Save } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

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
  cash: 0,
  gold: 0,
  silver: 0,
  investments: 0,
  receivables: 0,
  tradeGoods: 0,
  otherAssets: 0,
  liabilities: 0,
  currency: "SAR",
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

  const calculateZakat = useCalculateZakat();
  const createRecord = useSaveZakatRecord();

  const fmt = (amount: number) =>
    new Intl.NumberFormat(isRtl ? "ar-SA" : "en-US", {
      style: "currency",
      currency: inputs.currency || "SAR",
    }).format(amount);

  const handleChange = (field: keyof ZakatInputs) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputs((prev) => ({ ...prev, [field]: parseFloat(e.target.value) || 0 }));
  };

  const handleCalculate = () => {
    calculateZakat.mutate(
      { data: inputs },
      {
        onSuccess: (data) => {
          setResult(data);
        },
        onError: () => {
          toast({ title: isRtl ? "حدث خطأ" : "Calculation failed", variant: "destructive" });
        },
      }
    );
  };

  const handleSave = () => {
    if (!result) return;
    createRecord.mutate(
      {
        data: {
          zakatYear: new Date().getFullYear().toString(),
          inputs,
          result,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetZakatRecordsQueryKey() });
          toast({ title: isRtl ? "تم حفظ حساب الزكاة" : "Zakat record saved" });
        },
      }
    );
  };

  const fields: { key: keyof ZakatInputs; label: string; labelAr: string; hint?: string; hintAr?: string }[] = [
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

      {/* Info banner */}
      <div className="flex gap-3 bg-secondary/10 border border-secondary/20 rounded-lg p-4">
        <Info className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
        <p className="text-sm text-foreground/80">
          {isRtl
            ? "يُحتسب النصاب هنا وفق معيار الفضة (595 جراماً ≈ 1,487 ريال سعودي)، وهو الأكثر شيوعاً عند الفقهاء المعاصرين لزكاة المال. ويبلغ معدل الزكاة 2.5% من الثروة الصافية الخاضعة للزكاة بعد مرور الحول."
            : "Nisab is calculated using the silver standard (595g ≈ SAR 1,487), the most widely applied by contemporary scholars for monetary assets. Zakat rate is 2.5% of net zakatable wealth held for one lunar year (hawl)."}
        </p>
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
              {isRtl ? "أدخل القيم بالريال السعودي" : "Enter values in SAR"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {fields.map(({ key, label, labelAr, hint, hintAr }) => (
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
                    <span className="font-medium text-destructive">- {fmt(result.totalLiabilities)}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between">
                    <span className="font-medium">{isRtl ? "صافي الثروة الزكوية" : "Net Zakatable Wealth"}</span>
                    <span className="font-bold text-primary">{fmt(result.netZakatableWealth)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{isRtl ? "نصاب الفضة" : "Silver Nisab"}</span>
                    <span>{fmt(result.nisabThreshold)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">{isRtl ? "معدل الزكاة" : "Zakat Rate"}</span>
                    <span>{(result.zakatRate * 100).toFixed(1)}%</span>
                  </div>
                </div>

                <Button
                  variant="outline"
                  className="w-full"
                  onClick={handleSave}
                  disabled={createRecord.isPending}
                >
                  <Save className="w-4 h-4 mr-2" />
                  {isRtl ? "حفظ هذا الحساب" : "Save This Calculation"}
                </Button>
              </CardContent>
            </Card>
          ) : (
            <Card className="border-dashed border-2 bg-muted/30">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <Calculator className="w-12 h-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">
                  {isRtl ? "أدخل أصولك ثم اضغط «احسب الزكاة»" : "Enter your assets and press Calculate Zakat"}
                </p>
              </CardContent>
            </Card>
          )}

          {/* History */}
          {recordsLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : records && records.length > 0 ? (
            <div className="space-y-3">
              <h2 className="text-xl font-serif font-bold">{isRtl ? "السجل" : "History"}</h2>
              {records.map((record: ZakatRecord) => (
                <Card key={record.id} className="border-border/50">
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">
                          {record.zakatYear
                            ? `${isRtl ? "عام" : "Year"} ${record.zakatYear}`
                            : format(new Date(record.createdAt), "PPP")}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {isRtl ? "صافي الثروة:" : "Net wealth:"} {fmt(record.result?.netZakatableWealth ?? 0)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">{isRtl ? "الزكاة المستحقة" : "Zakat Due"}</p>
                        <p className="text-lg font-serif font-bold text-primary">{fmt(record.result?.zakatDue ?? 0)}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
