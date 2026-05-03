import { useState, useRef } from "react";
import { useLanguage } from "@/lib/i18n";
import { 
  useGetTransactions, 
  getGetTransactionsQueryKey,
  useGetAccounts,
  getGetAccountsQueryKey,
  useGetCategories,
  getGetCategoriesQueryKey,
  useCreateTransaction,
  useUpdateTransaction,
  useDeleteTransaction
} from "@workspace/api-client-react";
import type { Transaction } from "@workspace/api-client-react";
import { format } from "date-fns";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Plus, Trash2, Edit2, ArrowUpRight, ArrowDownRight, Filter, ArrowRightLeft, Upload, ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 20;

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
  const [page, setPage] = useState(0);

  const txType = typeFilter !== "all" ? (typeFilter as "income" | "expense") : undefined;
  const queryParams = {
    ...(txType ? { type: txType } : {}),
    page,
    limit: PAGE_SIZE,
  };
  const { data, isLoading } = useGetTransactions(
    queryParams,
    { query: { queryKey: getGetTransactionsQueryKey(queryParams) } }
  );

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / PAGE_SIZE);

  const { data: accounts } = useGetAccounts({ query: { queryKey: getGetAccountsQueryKey() } });
  const { data: categories } = useGetCategories({ query: { queryKey: getGetCategoriesQueryKey() } });

  const createTransaction = useCreateTransaction();
  const updateTransaction = useUpdateTransaction();
  const deleteTransaction = useDeleteTransaction();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [isCsvImporting, setIsCsvImporting] = useState(false);
  const [csvAccountId, setCsvAccountId] = useState<string>("");
  const [isCsvDialogOpen, setIsCsvDialogOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCsvImport = async (file: File) => {
    if (!csvAccountId) {
      toast({ title: isRtl ? "اختر حساباً أولاً" : "Please select an account first", variant: "destructive" });
      return;
    }
    setIsCsvImporting(true);
    try {
      const text = await file.text();
      const resp = await fetch(`/api/transactions/import?accountId=${csvAccountId}`, {
        method: "POST",
        headers: { "Content-Type": "text/csv" },
        body: text,
      });
      const data = await resp.json() as { imported?: number; skipped?: number; error?: string };
      if (!resp.ok) throw new Error(data.error ?? "Import failed");
      queryClient.invalidateQueries({ queryKey: getGetTransactionsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetAccountsQueryKey() });
      setIsCsvDialogOpen(false);
      toast({
        title: isRtl ? "تم الاستيراد" : "Import complete",
        description: isRtl
          ? `تم استيراد ${data.imported} معاملة${data.skipped ? `، تخطي ${data.skipped}` : ""}`
          : `Imported ${data.imported} transaction${(data.imported ?? 0) !== 1 ? "s" : ""}${data.skipped ? `, skipped ${data.skipped}` : ""}`,
      });
    } catch (err) {
      toast({ title: isRtl ? "فشل الاستيراد" : "Import failed", description: String(err), variant: "destructive" });
    } finally {
      setIsCsvImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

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

  const handleEdit = (tx: Transaction) => {
    setEditingId(tx.id);
    form.reset({
      accountId: tx.accountId,
      categoryId: tx.categoryId,
      type: tx.type as "income" | "expense",
      amount: tx.amount,
      description: tx.description,
      descriptionAr: tx.descriptionAr || "",
      date: new Date(tx.date)
    });
  };

  const invalidateTransactions = () => {
    queryClient.invalidateQueries({ queryKey: getGetTransactionsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetAccountsQueryKey() });
  };

  const onSubmit = (values: z.infer<typeof transactionSchema>) => {
    const payload = {
      ...values,
      date: values.date.toISOString().split("T")[0]
    };

    if (editingId) {
      updateTransaction.mutate({ id: editingId, data: payload }, {
        onSuccess: () => {
          invalidateTransactions();
          setEditingId(null);
          form.reset();
          toast({ title: isRtl ? "تم تحديث المعاملة" : "Transaction updated" });
        }
      });
    } else {
      createTransaction.mutate({ data: payload }, {
        onSuccess: () => {
          invalidateTransactions();
          setIsAddOpen(false);
          form.reset();
          toast({ title: isRtl ? "تمت إضافة المعاملة" : "Transaction added" });
        }
      });
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
      style: 'currency',
      currency: 'SAR',
    }).format(amount);
  };

  const transactionForm = (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{isRtl ? "النوع" : "Type"}</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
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

        <Button
          type="submit"
          className="w-full"
          disabled={createTransaction.isPending || updateTransaction.isPending}
        >
          {editingId
            ? (isRtl ? "تحديث" : "Update")
            : (isRtl ? "إضافة" : "Add")}
        </Button>
      </form>
    </Form>
  );

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-serif font-bold text-primary">{isRtl ? "المعاملات" : "Transactions"}</h1>
          <p className="text-muted-foreground">{isRtl ? "سجل معاملاتك المالية" : "Your financial transaction history"}</p>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); setPage(0); }}>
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

          {/* Hidden file input for CSV import */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleCsvImport(file);
            }}
          />

          {/* CSV Import Dialog */}
          <Dialog open={isCsvDialogOpen} onOpenChange={setIsCsvDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2" title={isRtl ? "استيراد CSV" : "Import CSV"}>
                <Upload className="w-4 h-4" />
                <span className="hidden sm:inline">{isRtl ? "استيراد" : "Import"}</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>{isRtl ? "استيراد كشف حساب CSV" : "Import Bank Statement (CSV)"}</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <Label>{isRtl ? "الحساب" : "Account"}</Label>
                  <Select value={csvAccountId} onValueChange={setCsvAccountId}>
                    <SelectTrigger>
                      <SelectValue placeholder={isRtl ? "اختر حساباً" : "Select account"} />
                    </SelectTrigger>
                    <SelectContent>
                      {(accounts ?? []).map(acc => (
                        <SelectItem key={acc.id} value={String(acc.id)}>
                          {isRtl ? acc.nameAr : acc.name} ({acc.currency})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="text-sm text-muted-foreground bg-muted rounded-lg p-3 space-y-1 font-mono">
                  <p className="font-semibold not-italic text-foreground mb-2">{isRtl ? "تنسيق الملف المطلوب:" : "Required CSV format:"}</p>
                  <p>date,description,amount,type,category</p>
                  <p>2024-01-15,Salary,5000,income,Employment</p>
                  <p>2024-01-16,Groceries,-200,expense,Food</p>
                </div>
                <p className="text-xs text-muted-foreground">
                  {isRtl
                    ? "الأعمدة المطلوبة: date و amount. النوع يُحدَّد من إشارة المبلغ (+ دخل، - مصروف) إذا لم يُحدَّد في عمود type."
                    : "Required columns: date, amount. Type is inferred from amount sign (+ income, - expense) if type column is absent."}
                </p>
                <Button
                  className="w-full gap-2"
                  disabled={!csvAccountId || isCsvImporting}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="w-4 h-4" />
                  {isCsvImporting
                    ? (isRtl ? "جاري الاستيراد..." : "Importing...")
                    : (isRtl ? "اختر ملف CSV" : "Choose CSV File")}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Dialog open={isAddOpen} onOpenChange={(open) => { setIsAddOpen(open); if (!open) form.reset(); }}>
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
              {transactionForm}
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editingId !== null} onOpenChange={(open) => { if (!open) { setEditingId(null); form.reset(); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{isRtl ? "تعديل المعاملة" : "Edit Transaction"}</DialogTitle>
          </DialogHeader>
          {transactionForm}
        </DialogContent>
      </Dialog>

      <Card className="border-border/50 shadow-sm overflow-hidden bg-card">
        {isLoading ? (
          <div className="p-8 space-y-4">
            {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        ) : items.length > 0 ? (
          <>
            <div className="divide-y divide-border/50">
              {items.map(tx => (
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
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "font-serif font-bold text-lg",
                      tx.type === "expense" ? "text-foreground" : "text-chart-3"
                    )}>
                      {tx.type === "expense" ? "-" : "+"}{formatCurrency(tx.amount)}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 hover:text-primary hover:bg-primary/10"
                      onClick={() => handleEdit(tx)}
                    >
                      <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="opacity-0 group-hover:opacity-100 hover:text-destructive hover:bg-destructive/10"
                      onClick={() => {
                        if (confirm(isRtl ? "هل أنت متأكد من الحذف؟" : "Are you sure you want to delete?")) {
                          deleteTransaction.mutate({ id: tx.id }, {
                            onSuccess: () => {
                              invalidateTransactions();
                              toast({ title: isRtl ? "تم الحذف" : "Deleted" });
                            }
                          });
                        }
                      }}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-border/50">
                <p className="text-sm text-muted-foreground">
                  {isRtl
                    ? `${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, total)} من ${total}`
                    : `${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, total)} of ${total}`}
                </p>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => p - 1)}
                    disabled={page === 0}
                    className="gap-1"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    {isRtl ? "السابق" : "Previous"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => p + 1)}
                    disabled={page >= totalPages - 1}
                    className="gap-1"
                  >
                    {isRtl ? "التالي" : "Next"}
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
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
