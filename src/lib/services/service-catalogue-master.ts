/**
 * BRAND 360s Official Services Master Catalogue & Auto-Category Detection
 * Reference: https://brand360s.co/
 */

export type ServicePricingType =
  | "fixed"
  | "starting_from"
  | "tiered"
  | "per_page"
  | "monthly"
  | "annual"
  | "custom_quote";

export interface CatalogServiceItem {
  name: string;
  category: Brand360ServiceCategory;
  defaultServiceFee?: number;
  defaultGovtFee?: number;
  pricingType?: ServicePricingType;
  billingUnit?: "one_time" | "per_page" | "monthly" | "annual";
  gstRate?: number;
  govtFeeNote?: string;
  tiers?: { label: string; fee: number }[];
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
  // A. Business Registration (Start)
  { name: "Company Incorporation", category: "Business Registration", defaultServiceFee: 2500, pricingType: "starting_from", billingUnit: "one_time", govtFeeNote: "Govt charges, stamp duty & DSC additional", workflowPreset: "incorporation" },
  { name: "GST Registration", category: "Business Registration", defaultServiceFee: 1500, defaultGovtFee: 0, pricingType: "fixed", billingUnit: "one_time", gstRate: 18, govtFeeNote: "Govt application fee ₹0", workflowPreset: "gst" },
  { name: "MSME / Udyam Registration", category: "Business Registration", defaultServiceFee: 500, defaultGovtFee: 0, pricingType: "fixed", billingUnit: "one_time", govtFeeNote: "Govt portal registration is free", workflowPreset: "general" },
  { name: "DPIIT Startup India Recognition", category: "Business Registration", defaultServiceFee: 3500, pricingType: "fixed", billingUnit: "one_time", workflowPreset: "general" },
  { name: "FSSAI Registration & Licensing", category: "Business Registration", defaultServiceFee: 500, pricingType: "tiered", billingUnit: "one_time", govtFeeNote: "Applicable govt charges additional", tiers: [{ label: "Basic Registration", fee: 500 }, { label: "State / Central Licence", fee: 3500 }], workflowPreset: "general" },
  { name: "DSC, DIN & Director Services", category: "Business Registration", defaultServiceFee: 1500, pricingType: "tiered", billingUnit: "one_time", tiers: [{ label: "DIN", fee: 1500 }, { label: "DSC", fee: 2000 }], workflowPreset: "general" },
  { name: "Business Registration & Certification in India", category: "Business Registration", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "incorporation" },
  { name: "ISO Certification Assistance", category: "Business Registration", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "Import Export Code (IEC) Registration", category: "Business Registration", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "ICEGATE Registration Assistance", category: "Business Registration", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "Company Closure & Winding Up Assistance", category: "Business Registration", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },

  // B. Compliance & Tax (Comply)
  { name: "GST Return Filing & Annual Compliance", category: "Compliance & Tax", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "compliance" },
  { name: "Income Tax Return (ITR) Filing", category: "Compliance & Tax", defaultServiceFee: 1500, pricingType: "starting_from", billingUnit: "one_time", workflowPreset: "compliance" },
  { name: "MCA / ROC Compliance (AOC-4, MGT-7)", category: "Compliance & Tax", defaultServiceFee: 19500, pricingType: "annual", billingUnit: "annual", workflowPreset: "compliance" },
  { name: "TDS Returns & Compliance", category: "Compliance & Tax", defaultServiceFee: 12899, pricingType: "annual", billingUnit: "annual", workflowPreset: "compliance" },
  { name: "Accounting & Bookkeeping", category: "Compliance & Tax", pricingType: "custom_quote", billingUnit: "monthly", workflowPreset: "compliance" },
  { name: "Payroll Management", category: "Compliance & Tax", defaultServiceFee: 8500, pricingType: "annual", billingUnit: "annual", workflowPreset: "compliance" },
  { name: "PF / ESI Compliance", category: "Compliance & Tax", defaultServiceFee: 7500, pricingType: "starting_from", billingUnit: "one_time", workflowPreset: "compliance" },
  { name: "HR & Corporate Compliance", category: "Compliance & Tax", defaultServiceFee: 52500, pricingType: "annual", billingUnit: "annual", workflowPreset: "compliance" },
  { name: "POSH Training in Chennai & Across India", category: "Compliance & Tax", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "compliance" },

  // C. Intellectual Property & Legal (Protect)
  { name: "Trademark Search, Registration & Renewals", category: "Intellectual Property & Legal", defaultServiceFee: 2500, pricingType: "starting_from", billingUnit: "one_time", govtFeeNote: "Govt fee quoted separately by applicant category", workflowPreset: "trademark" },
  { name: "Copyright Registration", category: "Intellectual Property & Legal", defaultServiceFee: 4500, pricingType: "starting_from", billingUnit: "one_time", workflowPreset: "trademark" },
  { name: "Patent Support", category: "Intellectual Property & Legal", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "trademark" },
  { name: "IP Protection", category: "Intellectual Property & Legal", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "trademark" },
  { name: "Trademark Objection Reply & Hearing Support", category: "Intellectual Property & Legal", defaultServiceFee: 4500, pricingType: "tiered", billingUnit: "one_time", tiers: [{ label: "Objection Reply", fee: 4500 }, { label: "Hearing Support", fee: 7500 }], workflowPreset: "trademark" },
  { name: "Legal Support Services", category: "Intellectual Property & Legal", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "Commercial Agreement Drafting", category: "Intellectual Property & Legal", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "Contract Review Services", category: "Intellectual Property & Legal", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "Corporate Documentation Services", category: "Intellectual Property & Legal", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },

  // D. Branding & Web Development (Build)
  { name: "Logo Design & Brand Identity", category: "Branding & Web Development", defaultServiceFee: 3500, pricingType: "starting_from", billingUnit: "one_time", workflowPreset: "website" },
  { name: "Website Design & Development", category: "Branding & Web Development", defaultServiceFee: 4899, pricingType: "per_page", billingUnit: "per_page", workflowPreset: "website" },
  { name: "E-commerce Website Development", category: "Branding & Web Development", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "website" },
  { name: "Corporate Company Profiles", category: "Branding & Web Development", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "website" },
  { name: "Business Plans & Strategy", category: "Branding & Web Development", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "general" },
  { name: "Investor Pitch Deck Design", category: "Branding & Web Development", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "website" },
  { name: "Social Media Creative Design", category: "Branding & Web Development", pricingType: "custom_quote", billingUnit: "one_time", workflowPreset: "website" },

  // E. Digital Growth & Visibility (Grow)
  { name: "SEO and GEO Services", category: "Digital Growth & Visibility", defaultServiceFee: 15000, pricingType: "monthly", billingUnit: "monthly", workflowPreset: "general" },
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

