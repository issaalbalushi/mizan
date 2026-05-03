import { useGetHalalProducts, getGetHalalProductsQueryKey } from "@workspace/api-client-react";
import { useLanguage } from "@/lib/i18n";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ExternalLink, CheckCircle } from "lucide-react";

export default function Products() {
  const { isRtl } = useLanguage();
  const { data: products, isLoading } = useGetHalalProducts(undefined, { query: { queryKey: getGetHalalProductsQueryKey() } });

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-serif font-bold text-primary">{isRtl ? "المنتجات الإسلامية" : "Halal Products"}</h1>
        <p className="text-muted-foreground">{isRtl ? "دليل المنتجات المالية المتوافقة مع الشريعة" : "Curated directory of Shariah-compliant financial products"}</p>
      </div>

      {isLoading ? (
        <div className="p-8 text-center">{isRtl ? "جاري التحميل..." : "Loading..."}</div>
      ) : products && products.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map(product => (
            <Card key={product.id} className="flex flex-col h-full">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <CardTitle className="text-xl">{isRtl ? product.nameAr : product.name}</CardTitle>
                  {product.shariahCertified && (
                    <div className="flex items-center text-chart-3 text-sm font-medium gap-1 bg-chart-3/10 px-2 py-1 rounded">
                      <CheckCircle className="w-3 h-3" />
                      <span>{isRtl ? "متوافق مع الشريعة" : "Halal"}</span>
                    </div>
                  )}
                </div>
                <p className="text-sm text-muted-foreground capitalize">{product.type.replace('_', ' ')} • {product.country}</p>
              </CardHeader>
              <CardContent className="flex-1">
                <p className="text-sm line-clamp-3">{isRtl ? product.descriptionAr : product.description}</p>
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
      ) : (
        <div className="text-center py-12 bg-card rounded-lg border">
          <p className="text-muted-foreground">{isRtl ? "لا توجد منتجات حالياً" : "No products available"}</p>
        </div>
      )}
    </div>
  );
}
