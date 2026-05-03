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
  {
    name: "Dubai Islamic Bank", nameAr: "بنك دبي الإسلامي", type: "bank",
    description: "The world's first fully Islamic bank, founded in 1975. DIB offers a comprehensive range of personal, business and corporate banking solutions compliant with Islamic law.",
    descriptionAr: "أول بنك إسلامي متكامل في العالم، تأسس عام 1975. يقدم بنك دبي الإسلامي مجموعة متكاملة من الحلول المصرفية للأفراد والشركات.",
    country: "UAE", currency: "AED", minimumInvestment: "0", expectedReturn: null,
    shariahCertified: true, certifyingBody: "DIB Shariah Supervisory Board",
    link: "https://www.dib.ae", isActive: true,
  },
  {
    name: "Qatar Islamic Bank", nameAr: "بنك قطر الإسلامي", type: "bank",
    description: "Qatar's largest Islamic bank by assets. QIB offers full retail, corporate, and investment banking under Shariah principles with operations across MENA.",
    descriptionAr: "أكبر بنك إسلامي في قطر من حيث الأصول. يقدم بنك قطر الإسلامي خدمات مصرفية متكاملة للأفراد والمؤسسات والشركات وفق أحكام الشريعة.",
    country: "Qatar", currency: "QAR", minimumInvestment: "0", expectedReturn: null,
    shariahCertified: true, certifyingBody: "QIB Shariah Supervisory Board",
    link: "https://www.qib.com.qa", isActive: true,
  },
  {
    name: "Masraf Al Rayan", nameAr: "مصرف الريان", type: "bank",
    description: "One of Qatar's top Islamic banks, offering retail, corporate and investment banking products based on murabaha, ijara and other Islamic contracts.",
    descriptionAr: "أحد أبرز البنوك الإسلامية في قطر، يقدم خدمات مصرفية للأفراد والشركات وفق عقود المرابحة والإجارة وغيرها.",
    country: "Qatar", currency: "QAR", minimumInvestment: "0", expectedReturn: null,
    shariahCertified: true, certifyingBody: "Masraf Al Rayan Shariah Board",
    link: "https://www.alrayan.com", isActive: true,
  },
  {
    name: "Boubyan Bank", nameAr: "بنك بوبيان", type: "bank",
    description: "Kuwait's first fully digital Islamic bank, offering innovative Shariah-compliant banking services including digital accounts, investments, and financing.",
    descriptionAr: "أول بنك إسلامي رقمي متكامل في الكويت، يقدم خدمات مصرفية إسلامية مبتكرة رقمياً.",
    country: "Kuwait", currency: "KWD", minimumInvestment: "0", expectedReturn: null,
    shariahCertified: true, certifyingBody: "Boubyan Shariah Supervisory Board",
    link: "https://www.boubyan.com", isActive: true,
  },
  {
    name: "Bank Al Jazira", nameAr: "بنك الجزيرة", type: "bank",
    description: "A Saudi Islamic bank offering a wide range of Shariah-compliant products including Tasaheel financing, Tayseer savings, and Al Jazira Capital investment services.",
    descriptionAr: "بنك إسلامي سعودي يقدم منتجات متنوعة متوافقة مع الشريعة، من بينها تمويل تسهيل وادخار تيسير وخدمات الجزيرة كابيتال للاستثمار.",
    country: "Saudi Arabia", currency: "SAR", minimumInvestment: "0", expectedReturn: null,
    shariahCertified: true, certifyingBody: "Bank Al Jazira Shariah Group",
    link: "https://www.baj.com.sa", isActive: true,
  },
  {
    name: "Bahrain Islamic Bank", nameAr: "بنك البحرين الإسلامي", type: "bank",
    description: "Bahrain's pioneering Islamic bank offering retail, corporate and SME banking products fully compliant with the Islamic Financial Services Act.",
    descriptionAr: "البنك الإسلامي الرائد في البحرين، يقدم خدمات مصرفية للأفراد والشركات ومتناهي الصغر بما يتوافق مع الشريعة الإسلامية.",
    country: "Bahrain", currency: "BHD", minimumInvestment: "0", expectedReturn: null,
    shariahCertified: true, certifyingBody: "BisB Shariah Supervisory Board",
    link: "https://www.bisb.com", isActive: true,
  },
  {
    name: "Al Baraka Banking Group", nameAr: "مجموعة البركة المصرفية", type: "bank",
    description: "Bahrain-based international Islamic banking group with presence in 17 countries. Offers corporate, retail and investment banking on Islamic principles.",
    descriptionAr: "مجموعة مصرفية إسلامية دولية مقرها البحرين، تعمل في 17 دولة وتقدم خدمات مصرفية شاملة متوافقة مع الشريعة.",
    country: "Bahrain", currency: "BHD", minimumInvestment: "0", expectedReturn: null,
    shariahCertified: true, certifyingBody: "Al Baraka Central Shariah Supervisory Board",
    link: "https://www.albaraka.com", isActive: true,
  },
  {
    name: "Meethaq Islamic Banking (Bank Muscat)", nameAr: "ميثاق للمصرفية الإسلامية", type: "bank",
    description: "Oman's leading Islamic banking window operated by Bank Muscat. Offers murabaha savings, ijara home finance, and takaful-linked investment products.",
    descriptionAr: "نافذة المصرفية الإسلامية الرائدة في عُمان، تعمل تحت مظلة بنك مسقط. تقدم منتجات الادخار بالمرابحة وتمويل المنازل بالإجارة.",
    country: "Oman", currency: "OMR", minimumInvestment: "0", expectedReturn: null,
    shariahCertified: true, certifyingBody: "Meethaq Shariah Supervisory Board",
    link: "https://www.meethaq.om", isActive: true,
  },
  {
    name: "Bank Nizwa", nameAr: "بنك نزوى", type: "bank",
    description: "Oman's first full-fledged Islamic bank, offering a complete suite of personal and corporate Shariah-compliant banking services including murabaha and musharakah products.",
    descriptionAr: "أول بنك إسلامي متكامل في سلطنة عُمان، يقدم خدمات مصرفية شاملة للأفراد والشركات متوافقة مع الشريعة الإسلامية.",
    country: "Oman", currency: "OMR", minimumInvestment: "0", expectedReturn: null,
    shariahCertified: true, certifyingBody: "Bank Nizwa Shariah Board",
    link: "https://www.banknizwa.om", isActive: true,
  },
  {
    name: "UAE Government Sukuk (ADCB)", nameAr: "صكوك حكومية إماراتية", type: "sukuk",
    description: "UAE sovereign and quasi-sovereign sukuk listed on the Abu Dhabi Securities Exchange. Backed by government assets with strong credit ratings.",
    descriptionAr: "صكوك سيادية وشبه سيادية إماراتية مدرجة في بورصة أبوظبي للأوراق المالية.",
    country: "UAE", currency: "AED", minimumInvestment: "25000", expectedReturn: "3.8% - 5.2% p.a.",
    shariahCertified: true, certifyingBody: "UAE Securities and Commodities Authority",
    link: "https://www.adx.ae", isActive: true,
  },
  {
    name: "Kuwait Government Sukuk (CBK)", nameAr: "صكوك حكومية كويتية", type: "sukuk",
    description: "Kuwaiti government sukuk backed by state assets. Issued periodically by the Central Bank of Kuwait with full capital protection.",
    descriptionAr: "صكوك حكومية كويتية مدعومة بأصول الدولة، تصدرها بنك الكويت المركزي مع ضمان رأس المال.",
    country: "Kuwait", currency: "KWD", minimumInvestment: "10000", expectedReturn: "3.0% - 4.5% p.a.",
    shariahCertified: true, certifyingBody: "Central Bank of Kuwait",
    link: "https://www.cbk.gov.kw", isActive: true,
  },
  {
    name: "Saturna Sustainable Sukuk Fund", nameAr: "صندوق الصكوك المستدامة ساترنا", type: "sukuk",
    description: "A global sukuk fund focusing on sustainable and ESG-screened Islamic bonds. Suitable for GCC investors seeking income and sustainability alignment.",
    descriptionAr: "صندوق صكوك عالمي يركز على الاستثمارات المستدامة والمعيار البيئي والاجتماعي والحوكمة.",
    country: "United States", currency: "USD", minimumInvestment: "1000", expectedReturn: "3.5% - 5.0% p.a.",
    shariahCertified: true, certifyingBody: "Saturna Capital Shariah Board",
    link: "https://www.saturna.com", isActive: true,
  },
  {
    name: "Franklin Templeton GCC Sukuk ETF", nameAr: "صندوق فرانكلين تمبلتون للصكوك الخليجية", type: "etf",
    description: "An ETF providing exposure to investment-grade sukuk issued by GCC sovereigns and corporates. Denominated in USD with quarterly distributions.",
    descriptionAr: "صندوق متداول يتيح التعرض للصكوك الخليجية ذات التصنيف الاستثماري الصادرة عن الحكومات والشركات الخليجية.",
    country: "Saudi Arabia", currency: "SAR", minimumInvestment: "500", expectedReturn: "3.5% - 5.0% p.a.",
    shariahCertified: true, certifyingBody: "Franklin Templeton Shariah Committee",
    link: "https://www.franklintempleton.com", isActive: true,
  },
  {
    name: "Muscat Gold (Physical Bullion, Oman)", nameAr: "ذهب مسقط - السبائك المادية", type: "gold",
    description: "Physical gold coins and bars available through licensed dealers in Oman. Halal spot purchase with certificate of ownership — no interest or leverage.",
    descriptionAr: "عملات ذهبية وسبائك مادية متاحة عبر التجار المرخصين في عُمان.",
    country: "Oman", currency: "OMR", minimumInvestment: "100", expectedReturn: "Gold price appreciation",
    shariahCertified: true, certifyingBody: "Oman Capital Market Authority",
    link: "https://www.cma.gov.om", isActive: true,
  },
  {
    name: "DFSA-Regulated Gold (Dubai)", nameAr: "ذهب دبي المُنظَّم من DFSA", type: "gold",
    description: "Physical gold investment through DFSA-regulated entities in DIFC. Allocated gold stored in Dubai with full Shariah compliance and no derivative exposure.",
    descriptionAr: "استثمار في الذهب المادي عبر الجهات المرخصة في مركز دبي المالي الدولي.",
    country: "UAE", currency: "AED", minimumInvestment: "5000", expectedReturn: "Gold price appreciation",
    shariahCertified: true, certifyingBody: "Dubai Financial Services Authority",
    link: "https://www.difc.ae", isActive: true,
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
