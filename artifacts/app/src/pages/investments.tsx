import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { 
  useGetInvestments, 
  getGetInvestmentsQueryKey,
  useCreateInvestment,
  useDeleteInvestment
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, LineChart, TrendingUp, TrendingDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

const investmentSchema = z.object({
  name: z.string().min(1, "Name is required"),
  nameAr: z.string().min(1, "Arabic name is required"),
  type: z.enum(["sukuk", "etf", "gold", "real_estate", "stocks", "other"]),
  quantity: z.coerce.number().min(0.01),
  purchasePrice: z.coerce.number().min(0.01),
  currentPrice: z.coerce.number().min(0.01),
  currency: z.string().default("SAR"),
  institution: z.string().optional()
});

export default function Investments() {
  const { isRtl } = useLanguage();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: investments, isLoading } = useGetInvestments({ query: { queryKey: getGetInvestmentsQueryKey() } });
  const createInvestment = useCreateInvestment();
  const deleteInvestment = useDeleteInvestment();

  const [isAddOpen, setIsAddOpen] = useState(false);

  const form = useForm<z.infer<typeof investmentSchema>>({
    resolver: zodResolver(investmentSchema),
    defaultValues: {
      name: "",
      nameAr: "",
      type: "sukuk",
      quantity: 1,
      purchasePrice: 0,
      currentPrice: 0,
      currency: "SAR",
      institution: ""
    }
  });

  const onSubmit = (values: z.infer<typeof investmentSchema>) => {
    createInvestment.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetInvestmentsQueryKey() });
        setIsAddOpen(false);
        form.reset();
        toast({ title: isRtl ? "تمت إضافة الاستثمار" : "Investment added" });
      }
    });
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
      style: 'currency',
      currency: currency || 'SAR',
    }).format(amount);
  };

  const investmentTypes = [
    { value: "sukuk", label: "Sukuk", labelAr: "صكوك" },
    { value: "etf", label: "Halal ETF", labelAr: "صناديق متداولة حلال" },
    { value: "gold", label: "Gold", labelAr: "ذهب" },
    { value: "real_estate", label: "Real Estate", labelAr: "عقار" },
    { value: "stocks", label: "Stocks", labelAr: "أسهم" },
    { value: "other", label: "Other", labelAr: "أخرى" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-serif font-bold text-primary">{isRtl ? "الاستثمارات" : "Investments"}</h1>
          <p className="text-muted-foreground">{isRtl ? "تتبع محفظتك الاستثمارية المتوافقة مع الشريعة" : "Track your Shariah-compliant investment portfolio"}</p>
        </div>

        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              {isRtl ? "استثمار جديد" : "New Investment"}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{isRtl ? "إضافة استثمار" : "Add Investment"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="name"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Name</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="nameAr"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>الاسم بالعربية</FormLabel>
                        <FormControl><Input {...field} dir="rtl" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                
                <FormField
                  control={form.control}
                  name="type"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{isRtl ? "النوع" : "Type"}</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {investmentTypes.map(t => (
                            <SelectItem key={t.value} value={t.value}>{isRtl ? t.labelAr : t.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="grid grid-cols-3 gap-4">
                  <FormField
                    control={form.control}
                    name="quantity"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{isRtl ? "الكمية" : "Quantity"}</FormLabel>
                        <FormControl><Input type="number" step="any" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="purchasePrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{isRtl ? "سعر الشراء" : "Purchase Price"}</FormLabel>
                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="currentPrice"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{isRtl ? "السعر الحالي" : "Current Price"}</FormLabel>
                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={createInvestment.isPending}>
                  {isRtl ? "إضافة" : "Add"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map(i => (
            <Card key={i}>
              <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
              <CardContent><Skeleton className="h-16 w-full" /></CardContent>
            </Card>
          ))}
        </div>
      ) : investments && investments.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {investments.map(inv => (
            <Card key={inv.id} className="group hover:shadow-md transition-shadow border-border/50">
              <CardHeader className="pb-4">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl mb-1">{isRtl ? inv.nameAr : inv.name}</CardTitle>
                    <span className="inline-flex items-center rounded-full bg-secondary/10 px-2.5 py-0.5 text-xs font-medium text-secondary">
                      {isRtl ? investmentTypes.find(t => t.value === inv.type)?.labelAr : investmentTypes.find(t => t.value === inv.type)?.label}
                    </span>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="opacity-0 group-hover:opacity-100 hover:text-destructive hover:bg-destructive/10 -mt-2 -mr-2"
                    onClick={() => {
                      if(confirm(isRtl ? "حذف هذا الاستثمار؟" : "Delete this investment?")) {
                        deleteInvestment.mutate({ id: inv.id }, {
                          onSuccess: () => {
                            queryClient.invalidateQueries({ queryKey: getGetInvestmentsQueryKey() });
                            toast({ title: isRtl ? "تم الحذف" : "Deleted" });
                          }
                        });
                      }
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-serif font-bold mb-4">{formatCurrency(inv.totalValue, inv.currency)}</div>
                
                <div className="grid grid-cols-2 gap-4 pt-4 border-t border-border/50">
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">{isRtl ? "الربح / الخسارة" : "Gain / Loss"}</p>
                    <div className={`flex items-center gap-1 font-medium ${inv.gainLoss >= 0 ? "text-chart-3" : "text-destructive"}`}>
                      {inv.gainLoss >= 0 ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                      <span>{formatCurrency(Math.abs(inv.gainLoss), inv.currency)}</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">{isRtl ? "النسبة" : "Return %"}</p>
                    <div className={`font-medium ${inv.gainLoss >= 0 ? "text-chart-3" : "text-destructive"}`}>
                      {inv.gainLoss >= 0 ? "+" : ""}{inv.gainLossPercent.toFixed(2)}%
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-card rounded-lg border border-dashed flex flex-col items-center justify-center">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
            <LineChart className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-serif font-medium mb-2">{isRtl ? "لا توجد استثمارات" : "No investments found"}</h3>
          <p className="text-muted-foreground mb-6 max-w-sm">
            {isRtl ? "أضف أصولك المتوافقة مع الشريعة لتتبع أدائها." : "Add your Shariah-compliant assets to track their performance."}
          </p>
          <Button onClick={() => setIsAddOpen(true)}>{isRtl ? "إضافة استثمار" : "Add Investment"}</Button>
        </div>
      )}
    </div>
  );
}
