import { useState } from "react";
import { useLanguage } from "@/lib/i18n";
import { GCC_CURRENCIES } from "@/lib/currencies";
import { 
  useGetAccounts, 
  getGetAccountsQueryKey,
  useCreateAccount,
  useUpdateAccount,
  useDeleteAccount
} from "@workspace/api-client-react";
import type { Account } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Plus, Edit2, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

const accountSchema = z.object({
  name: z.string().min(1, "Name is required"),
  nameAr: z.string().min(1, "Arabic name is required"),
  type: z.enum(["cash", "savings", "current", "investment"]),
  balance: z.coerce.number(),
  currency: z.string().min(1).default("SAR"),
  institution: z.string().optional()
});

export default function Accounts() {
  const { isRtl } = useLanguage();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const { data: accounts, isLoading } = useGetAccounts({ query: { queryKey: getGetAccountsQueryKey() } });
  const createAccount = useCreateAccount();
  const updateAccount = useUpdateAccount();
  const deleteAccount = useDeleteAccount();

  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const form = useForm<z.infer<typeof accountSchema>>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: "",
      nameAr: "",
      type: "cash",
      balance: 0,
      currency: "SAR",
      institution: ""
    }
  });

  const onSubmit = (values: z.infer<typeof accountSchema>) => {
    if (editingId) {
      updateAccount.mutate({ id: editingId, data: values }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetAccountsQueryKey() });
          setEditingId(null);
          form.reset();
          toast({ title: isRtl ? "تم تحديث الحساب" : "Account updated" });
        }
      });
    } else {
      createAccount.mutate({ data: values }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetAccountsQueryKey() });
          setIsAddOpen(false);
          form.reset();
          toast({ title: isRtl ? "تم إنشاء الحساب" : "Account created" });
        }
      });
    }
  };

  const handleEdit = (account: Account) => {
    setEditingId(account.id);
    form.reset({
      name: account.name,
      nameAr: account.nameAr,
      type: account.type as "cash" | "savings" | "current" | "investment",
      balance: account.balance,
      currency: account.currency,
      institution: account.institution || ""
    });
  };

  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat(isRtl ? 'ar-SA' : 'en-US', {
      style: 'currency',
      currency: currency || 'SAR',
    }).format(amount);
  };

  const accountTypes = [
    { value: "cash", label: "Cash", labelAr: "نقد" },
    { value: "savings", label: "Savings", labelAr: "توفير" },
    { value: "current", label: "Current", labelAr: "جاري" },
    { value: "investment", label: "Investment", labelAr: "استثمار" },
  ];

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-serif font-bold text-primary">{isRtl ? "الحسابات" : "Accounts"}</h1>
          <p className="text-muted-foreground">{isRtl ? "إدارة حساباتك المالية" : "Manage your financial accounts"}</p>
        </div>
        <Dialog open={isAddOpen || editingId !== null} onOpenChange={(open) => {
          setIsAddOpen(open);
          if (!open) {
            setEditingId(null);
            form.reset();
          }
        }}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="w-4 h-4" />
              {isRtl ? "حساب جديد" : "New Account"}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? (isRtl ? "تعديل الحساب" : "Edit Account") : (isRtl ? "إضافة حساب" : "Add Account")}</DialogTitle>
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
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="type"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{isRtl ? "نوع الحساب" : "Account Type"}</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {accountTypes.map(t => (
                              <SelectItem key={t.value} value={t.value}>{isRtl ? t.labelAr : t.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="balance"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{isRtl ? "الرصيد" : "Balance"}</FormLabel>
                        <FormControl><Input type="number" step="0.01" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="currency"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{isRtl ? "العملة" : "Currency"}</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {GCC_CURRENCIES.map(c => (
                            <SelectItem key={c.code} value={c.code}>
                              {c.flag} {c.code} — {isRtl ? c.nameAr : c.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="institution"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>{isRtl ? "المؤسسة المالية (اختياري)" : "Institution (Optional)"}</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={createAccount.isPending || updateAccount.isPending}>
                  {isRtl ? "حفظ" : "Save"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardHeader><Skeleton className="h-6 w-1/2" /></CardHeader>
              <CardContent><Skeleton className="h-8 w-1/3" /></CardContent>
            </Card>
          ))}
        </div>
      ) : accounts && accounts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {accounts.map(account => (
            <Card key={account.id} className="group transition-all hover:shadow-md border-border/50 hover:border-primary/20">
              <CardHeader className="pb-2 flex flex-row items-start justify-between">
                <div>
                  <CardTitle className="text-xl">{isRtl ? account.nameAr : account.name}</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1 capitalize">
                    {isRtl ? accountTypes.find(t => t.value === account.type)?.labelAr : account.type}
                    {account.institution ? ` • ${account.institution}` : ''}
                  </p>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-serif font-bold text-foreground mt-2">{formatCurrency(account.balance, account.currency)}</div>
              </CardContent>
              <CardFooter className="pt-0 flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="ghost" size="icon" onClick={() => handleEdit(account)}>
                  <Edit2 className="w-4 h-4 text-muted-foreground" />
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="hover:text-destructive hover:bg-destructive/10">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>{isRtl ? "هل أنت متأكد؟" : "Are you sure?"}</AlertDialogTitle>
                      <AlertDialogDescription>
                        {isRtl ? "هذا الإجراء لا يمكن التراجع عنه. سيتم حذف الحساب وجميع المعاملات المرتبطة به." : "This action cannot be undone. It will permanently delete this account and all associated transactions."}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>{isRtl ? "إلغاء" : "Cancel"}</AlertDialogCancel>
                      <AlertDialogAction onClick={() => {
                        deleteAccount.mutate({ id: account.id }, {
                          onSuccess: () => {
                            queryClient.invalidateQueries({ queryKey: getGetAccountsQueryKey() });
                            toast({ title: isRtl ? "تم الحذف" : "Deleted" });
                          }
                        });
                      }} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                        {isRtl ? "حذف" : "Delete"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </CardFooter>
            </Card>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 bg-card rounded-lg border border-dashed flex flex-col items-center justify-center">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mb-4">
            <Plus className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-xl font-serif font-medium mb-2">{isRtl ? "لا توجد حسابات بعد" : "No accounts yet"}</h3>
          <p className="text-muted-foreground mb-6 max-w-sm">
            {isRtl 
              ? "أضف حسابك الأول لتبدأ في تتبع أموالك وفق الشريعة الإسلامية." 
              : "Add your first account to start tracking your finances in accordance with Islamic principles."}
          </p>
          <Button onClick={() => setIsAddOpen(true)}>{isRtl ? "إضافة حساب" : "Add Account"}</Button>
        </div>
      )}
    </div>
  );
}
