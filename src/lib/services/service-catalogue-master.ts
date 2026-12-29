/**
 * BRAND 360s Official Services Master Catalogue & Auto-Category Detection
 * Reference: https://brand360s.co/
 */

export type ServicePricingType =
  | "fixed"
  | "starting_from"
  | "tiered"
  | "custom_quote";

export type ServiceBillingUnit =
  | "one_time"
  | "per_page"
  | "monthly"
  | "annual";

export interface ServiceVariant {
  id: string;
  name: string;
  description?: string;
  defaultServiceFee?: number;
  defaultGovtFee?: number;
  pricingType: ServicePricingType;
  billingUnit: ServiceBillingUnit;
  gstRate?: number;
  gstInclusive?: boolean;
  govtFeeFrequency?: "one_time" | "annual" | "none";
  govtFeeNote?: string;
  validity?: string;
  requiredDocuments?: string[];
  sourceUrl?: string;
  lastVerifiedDate?: string;
  isActive?: boolean;
}

export interface CatalogServiceItem {
  name: string;
  category: Brand360ServiceCategory;
  defaultServiceFee?: number;
  defaultGovtFee?: number;
  pricingType?: ServicePricingType;
  billingUnit?: ServiceBillingUnit;
  gstRate?: number;
  gstInclusive?: boolean;
  govtFeeNote?: string;
  sourceUrl?: string;
  lastVerifiedDate?: string;
  variants?: ServiceVariant[];
  workflowPreset?: string;
  description?: string;
}

export type Brand360ServiceCategory =
  | "Business Registration"
  | "Compliance & Tax"
  | "Intellectual Property & Legal"
  | "Branding & Web Development"
  | "Digital Growth & Visibility"
  | "General";

export const BRAND360_CATEGORIES: Brand360ServiceCategory[] = [
  "Business Registration",
  "Compliance & Tax",
  "Intellectual Property & Legal",
  "Branding & Web Development",
  "Digital Growth & Visibility",
  "General",
];

export const BRAND360_SERVICES_MASTER: CatalogServiceItem[] = [
  // A. Business Registration (Start) — 12 Services (6 priced, 6 custom/manual)
  { name: "Company Incorporation", category: "Business Registration", defaultServiceFee: 2500, pricingType: "starting_from", billingUnit: "one_time", govtFeeNote: "Govt charges, stamp duty & DSC additional", sourceUrl: "https://brand360s.co/company-registration/", lastVerifiedDate: "2026-12-29", workflowPreset: "incorporation" },
  { name: "GST Registration", category: "Business Registration", defaultServiceFee: 1500, defaultGovtFee: 0, pricingType: "fixed", billingUnit: "one_time", gstRate: 18, gstInclusive: false, govtFeeNote: "Govt application fee ₹0", sourceUrl: "https://brand360s.co/company-registration/", lastVerifiedDate: "2026-12-29", workflowPreset: "gst" },
  { name: "MSME / Udyam Registration", category: "Business Registration", defaultServiceFee: 500, defaultGovtFee: 0, pricingType: "fixed", billingUnit: "one_time", govtFeeNote: "Govt portal registration is free", sourceUrl: "https://brand360s.co/company-registration/", lastVerifiedDate: "2026-12-29", workflowPreset: "general" },
  { name: "DPIIT Startup India Recognition", category: "Business Registration", defaultServiceFee: 3500, pricingType: "fixed", billingUnit: "one_time", sourceUrl: "https://brand360s.co/company-registration/", lastVerifiedDate: "2026-12-29", workflowPreset: "general" },
  {
    name: "FSSAI Registration & Licensing",
    category: "Business Registration",
    defaultServiceFee: 500,
    pricingType: "tiered",
    billingUnit: "one_time",
    govtFeeNote: "Final licence eligibility depends on the kind of food business as well as applicable turnover criteria.",
    sourceUrl: "https://brand360s.co/company-registration/",
    lastVerifiedDate: "2026-12-29",
    variants: [
      { id: "fssai-basic", name: "Basic Registration", description: "Petty food operators / turnover up to ₹1.5 Cr", defaultServiceFee: 500, defaultGovtFee: 100, pricingType: "fixed", billingUnit: "one_time", govtFeeFrequency: "annual", govtFeeNote: "₹100/year govt fee; eligibility depends on food business kind & turnover", isActive: true },
      { id: "fssai-state", name: "State Licence", description: "Medium food businesses / turnover > ₹1.5 Cr up to ₹50 Cr", defaultServiceFee: 3500, defaultGovtFee: 5000, pricingType: "fixed", billingUnit: "one_time", govtFeeFrequency: "annual", govtFeeNote: "₹5,000/year govt fee; eligibility depends on food business kind & turnover", isActive: true },
      { id: "fssai-central", name: "Central Licence", description: "Large-scale / importers-exporters / turnover > ₹50 Cr", defaultServiceFee: 3500, defaultGovtFee: 7500, pricingType: "starting_from", billingUnit: "one_time", govtFeeFrequency: "annual", govtFeeNote: "₹7,500/year govt fee (+18% GST on FoSCoS); eligibility depends on food business kind & turnover", isActive: true },
    ],
    workflowPreset: "general",
  },
  { name: "Director Identification Number (DIN)", category: "Business Registration", defaultServiceFee: 1500, pricingType: "starting_from", billingUnit: "one_time", sourceUrl: "https://brand360s.co/company-registration/", lastVerifiedDate: "2026-12-29", workflowPreset: "general" },
  { name: "Digital Signature Certificate (DSC)", category: "Business Registration", pricingType: "custom_quote", billingUnit: "one_time", govtFeeNote: "Requires manual configuration", sourceUrl: "https://brand360s.co/company-registration/", lastVerifiedDate: "2026-12-29", workflowPreset: "general" },
  { name: "Business Registration & Certification in India", category: "Business Registration", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "incorporation" },
  { name: "ISO Certification Assistance", category: "Business Registration", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "Import Export Code (IEC) Registration", category: "Business Registration", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "ICEGATE Registration Assistance", category: "Business Registration", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "Company Closure & Winding Up Assistance", category: "Business Registration", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },

  // B. Compliance & Tax (Comply) — 9 Services (7 priced, 2 custom)
  { name: "GST Return Filing & Annual Compliance", category: "Compliance & Tax", defaultServiceFee: 7500, pricingType: "starting_from", billingUnit: "annual", gstRate: 18, gstInclusive: false, sourceUrl: "https://brand360s.co/business-compliance/", lastVerifiedDate: "2026-12-29", workflowPreset: "compliance" },
  {
    name: "Income Tax Return (ITR) Filing",
    category: "Compliance & Tax",
    defaultServiceFee: 1500,
    pricingType: "tiered",
    billingUnit: "annual",
    sourceUrl: "https://brand360s.co/business-compliance/",
    lastVerifiedDate: "2026-12-29",
    variants: [
      { id: "itr-1", name: "ITR-1", description: "Salaried individuals and pensioners with simple income", defaultServiceFee: 1500, pricingType: "fixed", billingUnit: "annual", isActive: true },
      { id: "itr-2", name: "ITR-2", description: "Individuals and HUFs with capital gains, multiple properties or foreign income, but no business income", defaultServiceFee: 2500, pricingType: "fixed", billingUnit: "annual", isActive: true },
      { id: "itr-3", name: "ITR-3", description: "Individuals and HUFs with business or professional income", defaultServiceFee: 4500, pricingType: "fixed", billingUnit: "annual", isActive: true },
      { id: "itr-4", name: "ITR-4", description: "Small businesses, professionals and eligible firms under presumptive taxation", defaultServiceFee: 3500, pricingType: "fixed", billingUnit: "annual", isActive: true },
      { id: "itr-5", name: "ITR-5", description: "Partnership firms, LLPs, AOPs and BOIs", defaultServiceFee: 4500, pricingType: "fixed", billingUnit: "annual", isActive: true },
      { id: "itr-6", name: "ITR-6", description: "Companies", defaultServiceFee: 9500, pricingType: "fixed", billingUnit: "annual", isActive: true },
      { id: "itr-7", name: "ITR-7", description: "Trusts, charitable institutions, political parties and other specified entities", defaultServiceFee: 9500, pricingType: "fixed", billingUnit: "annual", isActive: true },
    ],
    workflowPreset: "compliance",
  },
  { name: "MCA / ROC Compliance (AOC-4, MGT-7)", category: "Compliance & Tax", defaultServiceFee: 19500, pricingType: "starting_from", billingUnit: "annual", sourceUrl: "https://brand360s.co/business-compliance/", lastVerifiedDate: "2026-12-29", workflowPreset: "compliance" },
  { name: "TDS Returns & Compliance", category: "Compliance & Tax", defaultServiceFee: 12899, pricingType: "starting_from", billingUnit: "annual", sourceUrl: "https://brand360s.co/business-compliance/", lastVerifiedDate: "2026-12-29", workflowPreset: "compliance" },
  { name: "Accounting & Bookkeeping", category: "Compliance & Tax", pricingType: "custom_quote", billingUnit: "monthly", workflowPreset: "compliance" },
  { name: "Payroll Management", category: "Compliance & Tax", defaultServiceFee: 8500, pricingType: "starting_from", billingUnit: "annual", sourceUrl: "https://brand360s.co/business-compliance/", lastVerifiedDate: "2026-12-29", workflowPreset: "compliance" },
  { name: "PF / ESI Compliance", category: "Compliance & Tax", defaultServiceFee: 7500, pricingType: "starting_from", billingUnit: "one_time", sourceUrl: "https://brand360s.co/business-compliance/", lastVerifiedDate: "2026-12-29", workflowPreset: "compliance" },
  { name: "HR & Corporate Compliance", category: "Compliance & Tax", defaultServiceFee: 52500, pricingType: "fixed", billingUnit: "annual", sourceUrl: "https://brand360s.co/business-compliance/", lastVerifiedDate: "2026-12-29", workflowPreset: "compliance" },
  { name: "POSH Training in Chennai & Across India", category: "Compliance & Tax", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "compliance" },

  // C. Intellectual Property & Legal (Protect) — 9 Services (3 priced, 6 custom)
  { name: "Trademark Search, Registration & Renewals", category: "Intellectual Property & Legal", defaultServiceFee: 2500, pricingType: "starting_from", billingUnit: "one_time", govtFeeNote: "Govt fee quoted separately by applicant category", sourceUrl: "https://brand360s.co/intellectual-property-services/", lastVerifiedDate: "2026-12-29", workflowPreset: "trademark" },
  { name: "Copyright Registration", category: "Intellectual Property & Legal", defaultServiceFee: 4500, pricingType: "starting_from", billingUnit: "one_time", sourceUrl: "https://brand360s.co/intellectual-property-services/", lastVerifiedDate: "2026-12-29", workflowPreset: "trademark" },
  { name: "Patent Support", category: "Intellectual Property & Legal", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "trademark" },
  { name: "IP Protection", category: "Intellectual Property & Legal", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "trademark" },
  {
    name: "Trademark Objection Reply & Hearing Support",
    category: "Intellectual Property & Legal",
    defaultServiceFee: 4500,
    pricingType: "tiered",
    billingUnit: "one_time",
    sourceUrl: "https://brand360s.co/intellectual-property-services/",
    lastVerifiedDate: "2026-12-29",
    variants: [
      { id: "tm-objection-reply", name: "Trademark Objection Reply", defaultServiceFee: 4500, pricingType: "fixed", billingUnit: "one_time", isActive: true },
      { id: "tm-hearing-support", name: "Trademark Hearing Support", defaultServiceFee: 7500, pricingType: "fixed", billingUnit: "one_time", isActive: true },
    ],
    workflowPreset: "trademark",
  },
  { name: "Legal Support Services", category: "Intellectual Property & Legal", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "Commercial Agreement Drafting", category: "Intellectual Property & Legal", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "Contract Review Services", category: "Intellectual Property & Legal", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "Corporate Documentation Services", category: "Intellectual Property & Legal", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },

  // D. Branding & Web Development (Build) — 7 Services (2 priced, 5 custom)
  { name: "Logo Design & Brand Identity", category: "Branding & Web Development", defaultServiceFee: 3500, pricingType: "starting_from", billingUnit: "one_time", sourceUrl: "https://brand360s.co/brand-build/", lastVerifiedDate: "2026-12-29", workflowPreset: "website" },
  { name: "Website Design & Development", category: "Branding & Web Development", defaultServiceFee: 4899, pricingType: "starting_from", billingUnit: "per_page", sourceUrl: "https://brand360s.co/brand-build/", lastVerifiedDate: "2026-12-29", workflowPreset: "website" },
  { name: "E-commerce Website Development", category: "Branding & Web Development", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "website" },
  { name: "Corporate Company Profiles", category: "Branding & Web Development", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "website" },
  { name: "Business Plans & Strategy", category: "Branding & Web Development", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "Investor Pitch Deck Design", category: "Branding & Web Development", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "website" },
  { name: "Social Media Creative Design", category: "Branding & Web Development", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "website" },

  // E. Digital Growth & Visibility (Grow) — 6 Services (1 priced, 5 custom)
  { name: "SEO and GEO Services", category: "Digital Growth & Visibility", defaultServiceFee: 15000, pricingType: "starting_from", billingUnit: "monthly", sourceUrl: "https://brand360s.co/business-growth/", lastVerifiedDate: "2026-12-29", workflowPreset: "general" },
  { name: "Local SEO Services", category: "Digital Growth & Visibility", pricingType: "custom_quote", billingUnit: "monthly", workflowPreset: "general" },
  { name: "Social Media Marketing", category: "Digital Growth & Visibility", pricingType: "custom_quote", billingUnit: "monthly", workflowPreset: "smm" },
  { name: "PR Services", category: "Digital Growth & Visibility", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "Brand and Founder Visibility Services", category: "Digital Growth & Visibility", pricingType: "custom_quote", billingUnit: "monthly", workflowPreset: "general" },
  { name: "Reputation & Corporate Positioning", category: "Digital Growth & Visibility", pricingType: "custom_quote", billingUnit: "monthly", workflowPreset: "general" },
];

/**
 * Automatically detects the appropriate BRAND 360s category for any service name.
 * Uses exact match first, then keyword-based heuristics.
 */
export function detectServiceCategory(serviceName: string): Brand360ServiceCategory {
  if (!serviceName) return "General";
  const trimmed = serviceName.trim();
  const lower = trimmed.toLowerCase();

  // 1. Exact catalog match
  const exact = BRAND360_SERVICES_MASTER.find(
    (s) => s.name.toLowerCase() === lower
  );
  if (exact) return exact.category;

  // 2. Specific keyword heuristics (order of precedence matters)
  // Tax & Filing checks (before general registration)
  if (
    lower.includes("return") ||
    lower.includes("filing") && !lower.includes("trademark") && !lower.includes("patent") ||
    lower.includes("itr") ||
    lower.includes("aoc-4") ||
    lower.includes("mgt-7") ||
    lower.includes("tds") ||
    lower.includes("reconciliation") ||
    lower.includes("audit") ||
    lower.includes("bookkeeping") ||
    lower.includes("accounting") ||
    lower.includes("payroll") ||
    lower.includes("kyc") ||
    lower.includes("compliance")
  ) {
    return "Compliance & Tax";
  }

  // IP & Legal checks
  if (
    lower.includes("trademark") ||
    lower.includes("copyright") ||
    lower.includes("patent") ||
    lower.includes("ip protection") ||
    lower.includes("contract") ||
    lower.includes("agreement") ||
    lower.includes("nda") ||
    lower.includes("legal")
  ) {
    return "Intellectual Property & Legal";
  }

  // Branding & Web Development checks
  if (
    lower.includes("website") ||
    lower.includes("web") ||
    lower.includes("ui/ux") ||
    lower.includes("logo") ||
    lower.includes("pitch deck") ||
    lower.includes("presentation") ||
    lower.includes("branding") ||
    lower.includes("identity") ||
    lower.includes("profile design")
  ) {
    return "Branding & Web Development";
  }

  // Digital Growth & Visibility
  if (
    lower.includes("seo") ||
    lower.includes("visibility") ||
    lower.includes("social media") ||
    lower.includes("marketing") ||
    lower.includes("pr ") ||
    lower.includes("reputation") ||
    lower.includes("google business") ||
    lower.includes("geo / ai")
  ) {
    return "Digital Growth & Visibility";
  }

  // Business Registration checks
  if (
    lower.includes("registration") ||
    lower.includes("incorporat") ||
    lower.includes("pvt ltd") ||
    lower.includes("llp") ||
    lower.includes("opc") ||
    lower.includes("proprietorship") ||
    lower.includes("partnership") ||
    lower.includes("startup india") ||
    lower.includes("msme") ||
    lower.includes("udyam") ||
    lower.includes("fssai") ||
    lower.includes("dsc") ||
    lower.includes("din") ||
    lower.includes("icegate") ||
    lower.includes("iec") ||
    lower.includes("license")
  ) {
    return "Business Registration";
  }

  return "General";
}

