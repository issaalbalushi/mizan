import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { 
  useGetTransactions, 
  getGetTransactionsQueryKey,
  useGetAccounts,
  getGetAccountsQueryKey,
  useGetCategories,
  getGetCategoriesQueryKey,
  useCreateTransaction,
  useDeleteTransaction
} from "@workspace/api-client-react";
import { format } from "date-fns";
import { Card, CardContent } from "@/components/ui/card";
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
import { Plus, Trash2, ArrowUpRight, ArrowDownRight, Filter } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Calendar as CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";

const transactionSchema = z.object({
  accountId: z.coerce.number().min(1, "Account is required"),
  categoryId: z.coerce.number().min(1, "Category is required"),
  type: z.enum(["income", "expense"]),
  amount: z.coerce.number().min(0.01, "Amount must be positive"),
  description: z.string().min(1, "Description is required"),
  descriptionAr: z.string().optional(),
  date: z.date()
});

export default function Transactions() {
  const { isRtl } = useLanguage();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [typeFilter, setTypeFilter] = useState<string>("all");
  
  const txType = typeFilter !== "all" ? (typeFilter as "income" | "expense") : undefined;
  const { data: transactions, isLoading } = useGetTransactions(
    txType ? { type: txType } : undefined,
    { query: { queryKey: getGetTransactionsQueryKey(txType ? { type: txType } : undefined) } }
  );
  
  const { data: accounts } = useGetAccounts({ query: { queryKey: getGetAccountsQueryKey() } });
  const { data: categories } = useGetCategories({ query: { queryKey: getGetCategoriesQueryKey() } });
  
  const createTransaction = useCreateTransaction();
  const deleteTransaction = useDeleteTransaction();

  const [isAddOpen, setIsAddOpen] = useState(false);

  const form = useForm<z.infer<typeof transactionSchema>>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: "expense",
      amount: 0,
      description: "",
      descriptionAr: "",
      date: new Date()
    }
  });

  const onSubmit = (values: z.infer<typeof transactionSchema>) => {
    createTransaction.mutate({ 
      data: {
        ...values,
        date: values.date.toISOString()
      } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTransactionsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetAccountsQueryKey() }); // Refresh balances
        setIsAddOpen(false);
        form.reset();
        toast({ title: isRtl ? "تمت إضافة المعاملة" : "Transaction added" });
      }
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
      style: 'currency',
      currency: 'SAR',
    }).format(amount);
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-serif font-bold text-primary">{isRtl ? "المعاملات" : "Transactions"}</h1>
          <p className="text-muted-foreground">{isRtl ? "سجل معاملاتك المالية" : "Your financial transaction history"}</p>
        </div>
        
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[140px]">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{isRtl ? "الكل" : "All"}</SelectItem>
              <SelectItem value="income">{isRtl ? "دخل" : "Income"}</SelectItem>
              <SelectItem value="expense">{isRtl ? "مصروفات" : "Expense"}</SelectItem>
            </SelectContent>
          </Select>

          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 flex-1 sm:flex-none">
                <Plus className="w-4 h-4" />
                {isRtl ? "معاملة جديدة" : "New Transaction"}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>{isRtl ? "إضافة معاملة" : "Add Transaction"}</DialogTitle>
              </DialogHeader>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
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
                              <SelectItem value="expense">{isRtl ? "مصروف" : "Expense"}</SelectItem>
                              <SelectItem value="income">{isRtl ? "دخل" : "Income"}</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="amount"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>{isRtl ? "المبلغ" : "Amount"}</FormLabel>
                          <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="accountId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{isRtl ? "الحساب" : "Account"}</FormLabel>
                        <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value ? field.value.toString() : undefined}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={isRtl ? "اختر الحساب" : "Select account"} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {accounts?.map(acc => (
                              <SelectItem key={acc.id} value={acc.id.toString()}>{isRtl ? acc.nameAr : acc.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="categoryId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{isRtl ? "الفئة" : "Category"}</FormLabel>
                        <Select onValueChange={(val) => field.onChange(parseInt(val))} value={field.value ? field.value.toString() : undefined}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder={isRtl ? "اختر الفئة" : "Select category"} />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {categories?.map(cat => (
                              <SelectItem key={cat.id} value={cat.id.toString()}>
                                <div className="flex items-center gap-2">
                                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: cat.color }} />
                                  {isRtl ? cat.nameAr : cat.name}
                                </div>
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="description"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Description</FormLabel>
                          <FormControl><Input {...field} /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="descriptionAr"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>الوصف</FormLabel>
                          <FormControl><Input {...field} dir="rtl" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <FormField
                    control={form.control}
                    name="date"
                    render={({ field }) => (
                      <FormItem className="flex flex-col">
                        <FormLabel>{isRtl ? "التاريخ" : "Date"}</FormLabel>
                        <Popover>
                          <PopoverTrigger asChild>
                            <FormControl>
                              <Button
                                variant={"outline"}
                                className={cn("w-full pl-3 text-left font-normal", !field.value && "text-muted-foreground")}
                              >
                                {field.value ? format(field.value, "PPP") : <span>Pick a date</span>}
                                <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                              </Button>
                            </FormControl>
                          </PopoverTrigger>
                          <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                              mode="single"
                              selected={field.value}
                              onSelect={field.onChange}
                              disabled={(date) => date > new Date()}
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <Button type="submit" className="w-full" disabled={createTransaction.isPending}>
                    {isRtl ? "إضافة" : "Add"}
                  </Button>
                </form>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card className="border-border/50 shadow-sm overflow-hidden bg-card">
        {isLoading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        ) : transactions && transactions.length > 0 ? (
          <div className="divide-y divide-border/50">
            {transactions.map(tx => (
              <div key={tx.id} className="p-4 flex items-center justify-between hover:bg-muted/50 transition-colors group">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-10 h-10 rounded-full flex items-center justify-center shrink-0",
                    tx.type === "expense" ? "bg-destructive/10 text-destructive" : "bg-chart-3/10 text-chart-3"
                  )}>
                    {tx.type === "expense" ? <ArrowDownRight className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
                  </div>
                  <div>
                    <p className="font-medium text-foreground">{isRtl ? tx.descriptionAr || tx.description : tx.description}</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground mt-0.5">
                      <span>{format(new Date(tx.date), "MMM d, yyyy")}</span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: tx.category?.color || '#ccc' }}></span>
                        {isRtl ? tx.category?.nameAr : tx.category?.name}
                      </span>
                      <span>•</span>
                      <span>{isRtl ? tx.account?.nameAr : tx.account?.name}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "font-serif font-bold text-lg",
                    tx.type === "expense" ? "text-foreground" : "text-chart-3"
                  )}>
                    {tx.type === "expense" ? "-" : "+"}{formatCurrency(tx.amount)}
                  </div>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="opacity-0 group-hover:opacity-100 hover:text-destructive hover:bg-destructive/10"
                    onClick={() => {
                      if(confirm(isRtl ? "هل أنت متأكد من الحذف؟" : "Are you sure you want to delete?")) {
                        deleteTransaction.mutate({ id: tx.id }, {
                          onSuccess: () => {
                            queryClient.invalidateQueries({ queryKey: getGetTransactionsQueryKey() });
                            toast({ title: isRtl ? "تم الحذف" : "Deleted" });
                          }
                        })
                      }
                    }}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-16 text-center flex flex-col items-center justify-center">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
              <ArrowRightLeft className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-xl font-serif font-medium mb-2">{isRtl ? "لا توجد معاملات" : "No transactions found"}</h3>
            <p className="text-muted-foreground">
              {isRtl ? "أضف معاملتك الأولى لبدء التتبع" : "Add your first transaction to start tracking"}
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}

import { ArrowRightLeft } from "lucide-react";
