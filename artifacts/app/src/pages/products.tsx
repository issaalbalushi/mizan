import { useState } from "react";
import { useGetHalalProducts, getGetHalalProductsQueryKey } from "@workspace/api-client-react";
import { useLanguage } from "@/lib/i18n";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ExternalLink, CheckCircle, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { GCC_CURRENCIES } from "@/lib/currencies";

const PRODUCT_TYPES = [
  { value: "all", label: "All Types", labelAr: "جميع الأنواع" },
  { value: "bank", label: "Banks", labelAr: "البنوك" },
  { value: "sukuk", label: "Sukuk", labelAr: "الصكوك" },
  { value: "etf", label: "ETFs & Funds", labelAr: "الصناديق والمؤشرات" },
  { value: "gold", label: "Gold", labelAr: "الذهب" },
];

const GCC_COUNTRIES = [
  { value: "all", label: "All Countries", labelAr: "جميع الدول" },
  ...GCC_CURRENCIES.map(c => ({ value: c.country, label: `${c.flag} ${c.country}`, labelAr: `${c.flag} ${c.countryAr}` })),
  { value: "International", label: "🌍 International", labelAr: "🌍 دولي" },
];

export default function Products() {
  const { isRtl } = useLanguage();
  const { data: products, isLoading } = useGetHalalProducts(undefined, { query: { queryKey: getGetHalalProductsQueryKey() } });

  const [typeFilter, setTypeFilter] = useState("all");
  const [countryFilter, setCountryFilter] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = (products ?? []).filter(p => {
    if (typeFilter !== "all" && p.type !== typeFilter) return false;
    if (countryFilter !== "all" && p.country !== countryFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      const name = (isRtl ? p.nameAr : p.name).toLowerCase();
      const desc = (isRtl ? p.descriptionAr : p.description).toLowerCase();
      if (!name.includes(q) && !desc.includes(q)) return false;
    }
    return true;
  });

  const typeLabel = (type: string) => {
    const labels: Record<string, { en: string; ar: string }> = {
      bank: { en: "Bank", ar: "بنك" },
      sukuk: { en: "Sukuk", ar: "صكوك" },
      etf: { en: "ETF / Fund", ar: "صندوق / مؤشر" },
      gold: { en: "Gold", ar: "ذهب" },
    };
    return isRtl ? (labels[type]?.ar ?? type) : (labels[type]?.en ?? type);
  };

  const badgeVariantByType: Record<string, "default" | "secondary" | "outline"> = {
    bank: "default",
    sukuk: "secondary",
    etf: "outline",
    gold: "outline",
  };

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-serif font-bold text-primary">{isRtl ? "المنتجات الإسلامية" : "Halal Products"}</h1>
        <p className="text-muted-foreground">{isRtl ? "دليل المنتجات المالية المتوافقة مع الشريعة لدول مجلس التعاون الخليجي" : "Curated directory of Shariah-compliant financial products across the GCC"}</p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder={isRtl ? "ابحث عن منتج..." : "Search products..."}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          {PRODUCT_TYPES.map(t => (
            <Button
              key={t.value}
              variant={typeFilter === t.value ? "default" : "outline"}
              size="sm"
              onClick={() => setTypeFilter(t.value)}
            >
              {isRtl ? t.labelAr : t.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Country filter */}
      <div className="flex gap-2 flex-wrap">
        {GCC_COUNTRIES.map(c => (
          <Button
            key={c.value}
            variant={countryFilter === c.value ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setCountryFilter(c.value)}
            className="text-sm"
          >
            {isRtl ? c.labelAr : c.label}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <div className="p-8 text-center">{isRtl ? "جاري التحميل..." : "Loading..."}</div>
      ) : filtered.length > 0 ? (
        <>
          <p className="text-sm text-muted-foreground">
            {isRtl ? `${filtered.length} منتج` : `${filtered.length} product${filtered.length !== 1 ? "s" : ""}`}
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map(product => (
              <Card key={product.id} className="flex flex-col h-full hover:shadow-md transition-shadow border-border/50">
                <CardHeader>
                  <div className="flex justify-between items-start gap-2">
                    <CardTitle className="text-lg leading-tight">{isRtl ? product.nameAr : product.name}</CardTitle>
                    {product.shariahCertified && (
                      <div className="flex items-center text-chart-3 text-xs font-medium gap-1 bg-chart-3/10 px-2 py-1 rounded shrink-0">
                        <CheckCircle className="w-3 h-3" />
                        <span>{isRtl ? "حلال" : "Halal"}</span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-wrap mt-1">
                    <Badge variant={badgeVariantByType[product.type] ?? "outline"} className="text-xs">
                      {typeLabel(product.type)}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {GCC_CURRENCIES.find(c => c.country === product.country)?.flag ?? "🌍"} {product.country}
                    </span>
                    {product.currency && (
                      <span className="text-xs text-muted-foreground">{product.currency}</span>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="flex-1 space-y-3">
                  <p className="text-sm line-clamp-3 text-foreground/80">{isRtl ? product.descriptionAr : product.description}</p>
                  {(product.minimumInvestment !== null && product.minimumInvestment !== undefined && product.minimumInvestment > 0) && (
                    <div className="text-xs text-muted-foreground">
                      <span className="font-medium">{isRtl ? "الحد الأدنى: " : "Min: "}</span>
                      {new Intl.NumberFormat(isRtl ? "ar-SA" : "en-US", {
                        style: "currency",
                        currency: product.currency ?? "SAR",
                        maximumFractionDigits: 0,
                      }).format(product.minimumInvestment)}
                    </div>
                  )}
                  {product.expectedReturn && (
                    <div className="text-xs text-chart-3 font-medium">
                      {isRtl ? "العائد المتوقع: " : "Expected return: "}{product.expectedReturn}
                    </div>
                  )}
                  {product.certifyingBody && (
                    <div className="text-xs text-muted-foreground">
                      {isRtl ? "جهة الاعتماد: " : "Certified by: "}{product.certifyingBody}
                    </div>
                  )}
                </CardContent>
                <CardFooter className="pt-4 border-t">
                  {product.link ? (
                    <Button variant="outline" className="w-full gap-2" asChild>
                      <a href={product.link} target="_blank" rel="noopener noreferrer">
                        {isRtl ? "زيارة الموقع" : "Visit Website"}
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    </Button>
                  ) : (
                    <Button variant="outline" className="w-full" disabled>
                      {isRtl ? "الرابط غير متوفر" : "Link Unavailable"}
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-12 bg-card rounded-lg border">
          <p className="text-muted-foreground">
            {isRtl ? "لا توجد منتجات تطابق الفلتر المحدد" : "No products match your filters"}
          </p>
          <Button variant="ghost" className="mt-4" onClick={() => { setTypeFilter("all"); setCountryFilter("all"); setSearch(""); }}>
            {isRtl ? "إعادة تعيين الفلاتر" : "Reset filters"}
          </Button>
        </div>
      )}
    </div>
  );
}
