import React from "react";
import { Link, useLocation } from "wouter";
import { 
  LayoutDashboard, 
  Wallet, 
  ArrowRightLeft, 
  LineChart, 
  Calculator, 
  Store,
  Menu,
  Moon,
  Sun,
  Globe
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useLanguage } from "@/lib/i18n";
import { useTheme } from "next-themes";

const routes = [
  { href: "/", label: "Dashboard", labelAr: "لوحة القيادة", icon: LayoutDashboard },
  { href: "/accounts", label: "Accounts", labelAr: "الحسابات", icon: Wallet },
  { href: "/transactions", label: "Transactions", labelAr: "المعاملات", icon: ArrowRightLeft },
  { href: "/investments", label: "Investments", labelAr: "الاستثمارات", icon: LineChart },
  { href: "/zakat", label: "Zakat", labelAr: "الزكاة", icon: Calculator },
  { href: "/products", label: "Products", labelAr: "المنتجات", icon: Store },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { language, setLanguage, isRtl } = useLanguage();
  const { theme, setTheme } = useTheme();

  const toggleLanguage = () => {
    setLanguage(language === "en" ? "ar" : "en");
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  const NavLinks = () => (
    <>
      {routes.map((route) => {
        const isActive = location === route.href;
        const Icon = route.icon;
        return (
          <Link key={route.href} href={route.href} className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${isActive ? 'bg-primary text-primary-foreground font-medium' : 'text-foreground/70 hover:bg-muted hover:text-foreground'}`}>
            <Icon className="h-5 w-5" />
            <span>{isRtl ? route.labelAr : route.label}</span>
          </Link>
        );
      })}
    </>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row" dir={isRtl ? "rtl" : "ltr"}>
      {/* Mobile Header */}
      <header className="md:hidden flex items-center justify-between p-4 border-b bg-card">
        <div className="flex items-center gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side={isRtl ? "right" : "left"} className="w-64">
              <div className="flex items-center gap-2 mb-8 mt-4">
                <div className="w-8 h-8 rounded bg-primary flex items-center justify-center">
                  <span className="text-primary-foreground font-serif font-bold text-lg">M</span>
                </div>
                <span className="font-serif text-xl font-bold text-primary">Mizan</span>
              </div>
              <nav className="flex flex-col gap-1">
                <NavLinks />
              </nav>
            </SheetContent>
          </Sheet>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-serif font-bold text-sm">M</span>
            </div>
            <span className="font-serif text-lg font-bold text-primary">Mizan</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" onClick={toggleLanguage}>
            <Globe className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={toggleTheme}>
            <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          </Button>
        </div>
      </header>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 border-r border-border bg-card">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-serif font-bold text-xl">M</span>
          </div>
          <span className="font-serif text-2xl font-bold text-primary tracking-wide">Mizan</span>
        </div>
        
        <nav className="flex-1 px-4 py-2 flex flex-col gap-1">
          <NavLinks />
        </nav>
        
        <div className="p-4 border-t border-border flex items-center justify-between">
          <Button variant="ghost" size="icon" onClick={toggleLanguage} title={isRtl ? "Switch to English" : "التبديل للعربية"}>
            <Globe className="h-5 w-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={toggleTheme}>
            <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          <div className="max-w-6xl mx-auto w-full">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
