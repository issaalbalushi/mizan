import { db, accountsTable, transactionsTable, investmentsTable, categoriesTable, halalProductsTable } from "@workspace/db";
import type { InsertHalalProduct } from "@workspace/db";
import { logger } from "../lib/logger";

const CATEGORIES = [
  { id: 1, name: "Necessities", nameAr: "الضروريات", color: "#4B7BEC", icon: "home" },
  { id: 2, name: "Food & Dining", nameAr: "الطعام والمطاعم", color: "#20BF6B", icon: "utensils" },
  { id: 3, name: "Education", nameAr: "التعليم", color: "#F7B731", icon: "book-open" },
  { id: 4, name: "Healthcare", nameAr: "الرعاية الصحية", color: "#FC5C65", icon: "heart-pulse" },
  { id: 5, name: "Transport", nameAr: "التنقل والمواصلات", color: "#45AAF2", icon: "car" },
  { id: 6, name: "Sadaqah", nameAr: "الصدقة", color: "#FFA502", icon: "hand-heart" },
  { id: 7, name: "Zakat", nameAr: "الزكاة", color: "#A29BFE", icon: "star-and-crescent" },
  { id: 8, name: "Family", nameAr: "الأسرة", color: "#FD9644", icon: "users" },
  { id: 9, name: "Personal Development", nameAr: "التطوير الشخصي", color: "#26DE81", icon: "trending-up" },
  { id: 10, name: "Entertainment (Halal)", nameAr: "الترفيه الحلال", color: "#2BCBBA", icon: "smile" },
  { id: 11, name: "Income", nameAr: "الدخل", color: "#1DD1A1", icon: "wallet" },
  { id: 12, name: "Business", nameAr: "الأعمال التجارية", color: "#EB3B5A", icon: "briefcase" },
  { id: 13, name: "Savings", nameAr: "المدخرات", color: "#8854D0", icon: "piggy-bank" },
  { id: 14, name: "Other", nameAr: "أخرى", color: "#A4B0BE", icon: "more-horizontal" },
];

const HALAL_PRODUCTS: InsertHalalProduct[] = [
  {
    name: "Al Rajhi Bank", nameAr: "مصرف الراجحي", type: "bank",
    description: "One of the world's largest Islamic banks offering Shariah-compliant savings, current accounts, and financing products.",
    descriptionAr: "أحد أكبر البنوك الإسلامية في العالم، يقدم منتجات ادخار وتمويل متوافقة مع أحكام الشريعة الإسلامية.",
    country: "Saudi Arabia", currency: "SAR", minimumInvestment: "0", expectedReturn: null,
    shariahCertified: true, certifyingBody: "Al Rajhi Shariah Board",
    link: "https://www.alrajhibank.com.sa", isActive: true,
  },
  {
    name: "Abu Dhabi Islamic Bank", nameAr: "مصرف أبوظبي الإسلامي", type: "bank",
    description: "ADIB is a leading Islamic bank in the UAE offering a full suite of Shariah-compliant personal and business banking services.",
    descriptionAr: "مصرف أبوظبي الإسلامي من أبرز المصارف الإسلامية في الإمارات، يقدم خدمات مصرفية متكاملة للأفراد والشركات.",
    country: "UAE", currency: "AED", minimumInvestment: "0", expectedReturn: null,
    shariahCertified: true, certifyingBody: "ADIB Fatwa & Shariah Supervisory Board",
    link: "https://www.adib.ae", isActive: true,
  },
  {
    name: "Kuwait Finance House", nameAr: "بيت التمويل الكويتي", type: "bank",
    description: "KFH is a pioneer in Islamic banking, offering murabaha, ijara, and wakalah-based products to retail and corporate clients.",
    descriptionAr: "بيت التمويل الكويتي رائد في الصيرفة الإسلامية، يقدم منتجات المرابحة والإجارة والوكالة للأفراد والشركات.",
    country: "Kuwait", currency: "KWD", minimumInvestment: "0", expectedReturn: null,
    shariahCertified: true, certifyingBody: "KFH Shariah Supervisory Board",
    link: "https://www.kfh.com", isActive: true,
  },
  {
    name: "Saudi Government Sukuk", nameAr: "الصكوك الحكومية السعودية", type: "sukuk",
    description: "Sovereign sukuk issued by the Saudi Ministry of Finance, backed by government assets. Considered the safest halal fixed-income instrument in the GCC.",
    descriptionAr: "صكوك سيادية تصدرها وزارة المالية السعودية، مضمونة بأصول حكومية، وتعد من أأمن أدوات الدخل الثابت الحلال في منطقة الخليج.",
    country: "Saudi Arabia", currency: "SAR", minimumInvestment: "10000", expectedReturn: "3.5% - 5.0% p.a.",
    shariahCertified: true, certifyingBody: "Saudi Capital Market Authority",
    link: "https://cma.org.sa", isActive: true,
  },
  {
    name: "iShares MSCI World Islamic ETF", nameAr: "صندوق iShares للأسهم العالمية الإسلامية", type: "etf",
    description: "A Shariah-screened global equity ETF tracking the MSCI World Islamic Index. Excludes alcohol, tobacco, weapons, financials, and entertainment.",
    descriptionAr: "صندوق أسهم عالمي متوافق مع الشريعة الإسلامية يتتبع مؤشر MSCI العالمي الإسلامي.",
    country: "Ireland", currency: "USD", minimumInvestment: "1000", expectedReturn: "Market-linked",
    shariahCertified: true, certifyingBody: "Ratings Intelligence Partners",
    link: "https://www.ishares.com", isActive: true,
  },
  {
    name: "SP Funds S&P 500 Shariah ETF", nameAr: "صندوق SP Funds للأسهم الأمريكية الإسلامية", type: "etf",
    description: "A Shariah-compliant ETF tracking the S&P 500 Shariah Index. All holdings are screened for halal compliance by a dedicated Shariah board.",
    descriptionAr: "صندوق متداول متوافق مع الشريعة الإسلامية يتتبع مؤشر S&P 500 الإسلامي.",
    country: "United States", currency: "USD", minimumInvestment: "500", expectedReturn: "Market-linked",
    shariahCertified: true, certifyingBody: "Shariyah Review Bureau",
    link: "https://spfunds.com", isActive: true,
  },
  {
    name: "Physical Gold (SABB)", nameAr: "الذهب المادي - البنك السعودي البريطاني", type: "gold",
    description: "Invest in physical gold allocated and stored in SABB vaults. Shariah-compliant spot gold ownership — no leverage, no derivatives.",
    descriptionAr: "استثمر في الذهب المادي المخصص والمحفوظ في خزائن البنك السعودي البريطاني.",
    country: "Saudi Arabia", currency: "SAR", minimumInvestment: "5000", expectedReturn: "Gold price appreciation",
    shariahCertified: true, certifyingBody: "SABB Shariah Committee",
    link: "https://www.sabb.com", isActive: true,
  },
  {
    name: "Emaar Sukuk", nameAr: "صكوك إعمار العقارية", type: "sukuk",
    description: "Real-estate backed sukuk issued by Emaar Properties. Backed by rental income from Emaar's diversified portfolio of properties across the UAE.",
    descriptionAr: "صكوك مدعومة بأصول عقارية تصدرها شركة إعمار للعقارات.",
    country: "UAE", currency: "USD", minimumInvestment: "50000", expectedReturn: "4.0% - 5.5% p.a.",
    shariahCertified: true, certifyingBody: "Dubai Islamic Economy Development Centre",
    link: "https://www.emaar.com", isActive: true,
  },
  {
    name: "Wahed Invest", nameAr: "واحد للاستثمار", type: "etf",
    description: "A Shariah-compliant robo-advisor offering diversified halal portfolios including sukuk, Islamic equities, and gold. Available across GCC.",
    descriptionAr: "مستشار استثماري رقمي متوافق مع الشريعة الإسلامية، يقدم محافظ حلال متنوعة.",
    country: "UAE", currency: "USD", minimumInvestment: "100", expectedReturn: "4% - 10% estimated",
    shariahCertified: true, certifyingBody: "Amanie Advisors",
    link: "https://wahedinvest.com", isActive: true,
  },
  {
    name: "Alinma Bank", nameAr: "مصرف الإنماء", type: "bank",
    description: "A fully Shariah-compliant Saudi bank offering savings accounts via murabaha, home financing via diminishing musharakah, and investment products.",
    descriptionAr: "مصرف سعودي متوافق بالكامل مع أحكام الشريعة الإسلامية.",
    country: "Saudi Arabia", currency: "SAR", minimumInvestment: "0", expectedReturn: null,
    shariahCertified: true, certifyingBody: "Alinma Shariah Board",
    link: "https://www.alinma.com", isActive: true,
  },
];

export async function seedReferenceData() {
  try {
    const existingCats = await db.select().from(categoriesTable).limit(1);
    if (existingCats.length === 0) {
      await db.insert(categoriesTable).values(CATEGORIES);
      logger.info("Categories seeded");
    }

    const existingProducts = await db.select().from(halalProductsTable).limit(1);
    if (existingProducts.length === 0) {
      await db.insert(halalProductsTable).values(HALAL_PRODUCTS);
      logger.info("Halal products seeded");
    }
  } catch (err) {
    logger.error({ err }, "Failed to seed reference data");
  }
}

export async function seedSampleData() {
  try {
    const existing = await db.select().from(accountsTable).limit(1);
    if (existing.length > 0) {
      logger.info("Sample data already seeded, skipping");
      return;
    }

    const today = new Date().toISOString().split("T")[0];
    const lastMonth = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

    const [mainAccount] = await db.insert(accountsTable).values({
      name: "Main Current Account",
      nameAr: "الحساب الجاري الرئيسي",
      type: "current",
      currency: "SAR",
      balance: "42500.00",
      institution: "Al Rajhi Bank",
    }).returning();

    const [savingsAccount] = await db.insert(accountsTable).values({
      name: "Savings Account",
      nameAr: "حساب التوفير",
      type: "savings",
      currency: "SAR",
      balance: "85000.00",
      institution: "Alinma Bank",
    }).returning();

    // Ensure we have the income category ID (11) — use the first available category if not
    const allCats = await db.select().from(categoriesTable);
    const incomeCat = allCats.find(c => c.name === "Income") ?? allCats[allCats.length - 1];
    const necessitiesCat = allCats.find(c => c.name === "Necessities") ?? allCats[0];
    const foodCat = allCats.find(c => c.name === "Food & Dining") ?? allCats[1];
    const sadaqahCat = allCats.find(c => c.name === "Sadaqah") ?? allCats[2];
    const educationCat = allCats.find(c => c.name === "Education") ?? allCats[3];

    await db.insert(transactionsTable).values([
      {
        accountId: mainAccount.id,
        categoryId: incomeCat.id,
        type: "income",
        amount: "18000.00",
        description: "Monthly Salary",
        descriptionAr: "الراتب الشهري",
        date: lastMonth,
      },
      {
        accountId: mainAccount.id,
        categoryId: necessitiesCat.id,
        type: "expense",
        amount: "2200.00",
        description: "Apartment Rent",
        descriptionAr: "إيجار الشقة",
        date: lastMonth,
      },
      {
        accountId: mainAccount.id,
        categoryId: foodCat.id,
        type: "expense",
        amount: "650.00",
        description: "Groceries & Dining",
        descriptionAr: "مشتريات ومطاعم",
        date: today,
      },
      {
        accountId: mainAccount.id,
        categoryId: sadaqahCat.id,
        type: "expense",
        amount: "500.00",
        description: "Monthly Charity",
        descriptionAr: "الصدقة الشهرية",
        date: today,
      },
      {
        accountId: mainAccount.id,
        categoryId: educationCat.id,
        type: "expense",
        amount: "1200.00",
        description: "Online Courses",
        descriptionAr: "دورات تعليمية",
        date: today,
      },
    ]);

    // suppress unused variable warning
    void savingsAccount;

    await db.insert(investmentsTable).values([
      {
        name: "Saudi Government Sukuk",
        nameAr: "الصكوك الحكومية السعودية",
        type: "sukuk",
        quantity: "5",
        purchasePrice: "10000.00",
        currentPrice: "10350.00",
        currency: "SAR",
        institution: "Saudi Capital Market Authority",
      },
      {
        name: "Physical Gold",
        nameAr: "الذهب المادي",
        type: "gold",
        quantity: "50",
        purchasePrice: "280.00",
        currentPrice: "305.00",
        currency: "SAR",
        institution: "SABB",
        notes: "50 grams allocated gold",
      },
    ]);

    logger.info("Sample data seeded successfully");
  } catch (err) {
    logger.error({ err }, "Failed to seed sample data");
  }
}
