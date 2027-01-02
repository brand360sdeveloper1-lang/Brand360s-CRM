export interface FulfillmentStage {
  name: string;
  status: "completed" | "current" | "upcoming";
}

export interface WorkflowTemplateItem {
  id: string;
  name: string;
  description?: string;
  stages: string[];
  is_active?: boolean;
}

/**
 * Standard fulfillment stage presets for common service types.
 * Initial templates matching the BRAND 360s CRM specification:
 * - Website Development (5 stages)
 * - Social Media Marketing (6 stages)
 * - Trademark Filing (6 stages)
 * - Company Registration (6 stages)
 * - GST Registration (5 stages)
 * - Annual Compliance (5 stages)
 * - General Service (5 stages)
 */
export const DEFAULT_SERVICE_STAGES: Record<string, string[]> = {
  website: ["Requirements", "UI/UX Design", "Development", "Client Review", "Deployment"],
  smm: ["Client Onboarding", "Strategy & Planning", "Content Creation", "Client Approval", "Publishing", "Performance Reporting"],
  general: ["Onboarding", "Doc Collection", "Preparation", "Filing", "Closure"],
  incorporation: [
    "Enquiry",
    "Consultation",
    "Quotation",
    "Payment completed",
    "Document collection",
    "DSC application",
    "DIN application",
    "Name approval",
    "Incorporation submitted",
    "Completed",
  ],
  gst: [
    "Enquiry",
    "Quotation",
    "Payment received",
    "Document collection",
    "Document verification",
    "GST application filing",
    "ARN generated",
    "Department-side processing",
    "GSTIN received",
    "Completed stage",
  ],
  msme: [
    "Enquiry",
    "Quotation",
    "Payment received",
    "Document collection",
    "Document Verification",
    "Application submitted",
    "Registration approval",
    "Completed",
  ],
  startup_india: [
    "Enquiry",
    "Quotation sent",
    "Payment received",
    "Document collection",
    "Document verification",
    "Application preparation",
    "DPIIT application submission",
    "Department review",
    "Approval",
    "Completed",
  ],
  fssai: [
    "Enquiry",
    "Quotation sent",
    "Payment collected",
    "Document collection",
    "Application preparation",
    "FSSAI filing",
    "Licence approved",
    "Completed",
  ],
  dsc: [
    "Enquiry",
    "Quotation",
    "Payment completed",
    "Document collection",
    "Video verification",
    "Application submitted",
    "Completed",
  ],
  din: [
    "Enquiry",
    "Quotation",
    "Payment completed",
    "Document collection",
    "KYC verification",
    "Application submitted",
    "Completed",
  ],
  business_registration: [
    "Enquiry",
    "Requirement analysis",
    "Quotation",
    "Payment completed",
    "Document collection",
    "Application preparation",
    "Application submitted",
    "Department-side processing",
    "Certificate approval",
    "Completed",
  ],
  iso: [
    "Enquiry",
    "Quotation sent",
    "Payment completed",
    "Document collection",
    "Documentation preparation",
    "Audit",
    "Certificate approval",
    "Completed",
  ],
  iec: [
    "Enquiry",
    "Quotation sent",
    "Payment collected",
    "Document collected",
    "Application processing",
    "IEC generation",
    "Certificate issued",
    "Completed",
  ],
  icegate: [
    "Enquiry",
    "Quotation sent",
    "Payment completed",
    "Documents collected",
    "Document verification",
    "Registration submitted",
    "Approved from the department",
    "Completed",
  ],
  company_closure: [
    "Enquiry",
    "Consultation provided",
    "Quotation sent",
    "Payment completed",
    "Documents collected",
    "Closure documentation preparation",
    "Department review",
    "Application submitted",
    "Waiting on Third Party",
    "Completed",
  ],
  compliance: [
    "Enquiry",
    "Quotation sent",
    "Payment completed",
    "Documents collected",
    "ADD1 completed",
    "COB completed",
    "Accounts finalization (Pvt Limited Company)",
    "ITR completed",
    "Board meetings completed",
    "KYC renewal completed",
    "AOC-4 completed",
    "MGT-7 completed",
    "Statutory audit completed",
  ],
  llp_compliance: [
    "Enquiry",
    "Quotation sent",
    "Payment completed",
    "Document collected",
    "Form 11 completed",
    "Accounts finalisation",
    "Income Tax completed",
    "KYC renewed",
    "Form 8 completed",
  ],
  gst_return: [
    "Enquiry",
    "Quotation sent",
    "Payment completed",
    "GST details collected",
    "Data verification",
    "Returns preparation",
    "GSTR-1 completed",
    "GSTR-3B completed",
  ],
  income_tax: [
    "Enquiry",
    "Quotation sent",
    "Payment completed",
    "Document collection",
    "26AS verification",
    "Tax computation",
    "Confirmation received from client side",
    "ITR filing",
    "Completed",
  ],
  tds_return: [
    "Enquiry",
    "Quotation sent",
    "Payment completed",
    "TAN details collection",
    "Deductee details collection",
    "Challan verification",
    "TDS reconciliation",
    "Return preparation",
    "Client approval",
    "TDS return filing",
    "Acknowledgement",
    "Completed",
  ],
  accounting: [
    "Enquiry",
    "Quotation sent",
    "Payment completed",
    "Data collection",
    "Ledger setup",
    "Transaction recording",
    "Bank reconciliation",
    "Ledger reconciliation",
    "Monthly financial reports",
    "Client review",
    "Completed",
  ],
  payroll: [
    "Enquiry",
    "Quotation sent",
    "Payment completed",
    "Employer data collection",
    "Salary structure setup",
    "Attendance verification",
    "Payroll calculation",
    "Payroll approval",
    "Salary processing",
    "Payslip generation",
    "Payroll reports",
    "Completed",
  ],
  pf_esi: [
    "Enquiry",
    "Quotation sent",
    "Payment completed",
    "Establishment details collection",
    "Employee details collection",
    "Registration verification",
    "Contribution calculation",
    "Client approval",
    "Return filing",
    "Challan generation",
    "Payment filing confirmation",
    "Completed",
  ],
  hr_compliance: [
    "Enquiry",
    "Requirement analysis",
    "Quotation sent",
    "Payment completed",
    "Company data collection",
    "Review",
    "Documentation preparation",
    "Policy preparation",
    "Confirmation from the client",
    "Compliance report delivered",
    "Completed",
  ],
  posh_training: [
    "Enquiry",
    "Requirement discussion",
    "Quotation sent",
    "Payment completed",
    "Training schedule confirmation",
    "Participant details collection",
    "Training material preparation",
    "Training delivered",
    "Attendance confirmation",
    "Feedback collection",
    "Completion report",
    "Completed",
  ],
  trademark: [
    "Enquiry",
    "Availability check",
    "Quotation sent",
    "Payment collected",
    "Brand detail collection",
    "Application preparation",
    "Application number",
    "Completed",
  ],
  copyright: [
    "Enquiry",
    "Requirement discussion",
    "Quotation sent",
    "Payment completed",
    "Document collection",
    "Content verification",
    "Copyright application preparation",
    "Confirmation from the client",
    "Application filing",
    "Registration approval",
    "Completed",
  ],
  patent: [
    "Enquiry",
    "Requirement discussion",
    "Quotation sent",
    "Payment completed",
    "Invention details collection",
    "Drafting",
    "Filing",
    "Completed",
  ],
  ip_protection: [
    "Enquiry",
    "Requirement discussion",
    "Quotation sent",
    "Document collection",
    "IP search & verification",
    "Protection strategy preparation",
    "Authority review",
    "Protection confirmation",
    "Documents delivered",
    "Completed",
  ],
  trademark_objection: [
    "Enquiry",
    "Trademark detail collection",
    "Quotation sent",
    "Payment completed",
    "Legal grounds preparation",
    "Reply drafting",
    "Client review & approval",
    "Replying to hearing notice",
    "Registry decision",
    "Status update to client",
    "Final report",
    "Completed",
  ],
  legal_support: [
    "Enquiry",
    "Legal requirement discussion",
    "Quotation sent",
    "Payment completed",
    "Legal review",
    "Legal drafting / advisory",
    "Client confirmation",
    "Final document preparation",
    "Client acknowledgement",
    "Completed",
  ],
  commercial_agreement: [
    "Enquiry",
    "Requirement discussion",
    "Quotation sent",
    "Payment completed",
    "Business details collection",
    "Terms & conditions collection",
    "Agreement Structure Preparation",
    "Internal Legal Review",
    "Draft shared with client",
    "Client Confirmation",
    "Final Draft Approval",
    "Agreement Finalization",
    "Document Delivered",
    "Completed",
  ],
  contract_review: [
    "Enquiry",
    "Contract Details Collection",
    "Quotation sent",
    "Payment completed",
    "Documents review",
    "Risk Identification",
    "Document Preparation",
    "Client Final Review",
    "Report Delivered",
    "Completed",
  ],
  corporate_documentation: [
    "Enquiry",
    "Requirement discussion",
    "Quotation sent",
    "Payment completed",
    "Company details collection",
    "Existing documents collection",
    "Document verification",
    "Preparation of documents",
    "Draft shared with client",
    "Approval from client",
    "Documents delivered",
    "Completed",
  ],
  mca_roc: [
    "Enquiry",
    "Quotation sent",
    "Payment completed",
    "Company details collection",
    "Financial statement collection",
    "Audit report collection",
    "Document verified",
    "Director approval",
    "ROC filing",
    "SRN generated",
    "Filing confirmation",
    "Completed",
  ],
};

export const WORKFLOW_OPTIONS: { id: string; label: string; stages: string[] }[] = [
  { id: "incorporation", label: "Company Incorporation (10 Stages)", stages: DEFAULT_SERVICE_STAGES.incorporation },
  { id: "gst", label: "GST Registration (10 Stages)", stages: DEFAULT_SERVICE_STAGES.gst },
  { id: "msme", label: "MSME / Udyam Registration (8 Stages)", stages: DEFAULT_SERVICE_STAGES.msme },
  { id: "startup_india", label: "Startup India (10 Stages)", stages: DEFAULT_SERVICE_STAGES.startup_india },
  { id: "fssai", label: "FSSAI (8 Stages)", stages: DEFAULT_SERVICE_STAGES.fssai },
  { id: "dsc", label: "DSC (7 Stages)", stages: DEFAULT_SERVICE_STAGES.dsc },
  { id: "din", label: "DIN (7 Stages)", stages: DEFAULT_SERVICE_STAGES.din },
  { id: "business_registration", label: "Business Registration & Certification in India (10 Stages)", stages: DEFAULT_SERVICE_STAGES.business_registration },
  { id: "iso", label: "ISO Certificate (8 Stages)", stages: DEFAULT_SERVICE_STAGES.iso },
  { id: "iec", label: "Import / Export (IEC Registration) (8 Stages)", stages: DEFAULT_SERVICE_STAGES.iec },
  { id: "icegate", label: "ICEGATE Registration (8 Stages)", stages: DEFAULT_SERVICE_STAGES.icegate },
  { id: "company_closure", label: "Company Closure (10 Stages)", stages: DEFAULT_SERVICE_STAGES.company_closure },
  { id: "compliance", label: "Annual Compliance (13 Stages)", stages: DEFAULT_SERVICE_STAGES.compliance },
  { id: "llp_compliance", label: "LLP Compliance (9 Stages)", stages: DEFAULT_SERVICE_STAGES.llp_compliance },
  { id: "gst_return", label: "GST Return Filing (8 Stages)", stages: DEFAULT_SERVICE_STAGES.gst_return },
  { id: "income_tax", label: "Income Tax Filing (9 Stages)", stages: DEFAULT_SERVICE_STAGES.income_tax },
  { id: "tds_return", label: "TDS Return Filing (12 Stages)", stages: DEFAULT_SERVICE_STAGES.tds_return },
  { id: "accounting", label: "Accounting & Bookkeeping (11 Stages)", stages: DEFAULT_SERVICE_STAGES.accounting },
  { id: "payroll", label: "Payroll Management (12 Stages)", stages: DEFAULT_SERVICE_STAGES.payroll },
  { id: "pf_esi", label: "PF / ESI Compliance (12 Stages)", stages: DEFAULT_SERVICE_STAGES.pf_esi },
  { id: "hr_compliance", label: "HR & Corporate Compliance (11 Stages)", stages: DEFAULT_SERVICE_STAGES.hr_compliance },
  { id: "posh_training", label: "POSH Training (12 Stages)", stages: DEFAULT_SERVICE_STAGES.posh_training },
  { id: "trademark", label: "Trademark (8 Stages)", stages: DEFAULT_SERVICE_STAGES.trademark },
  { id: "copyright", label: "Copyright Registration (11 Stages)", stages: DEFAULT_SERVICE_STAGES.copyright },
  { id: "patent", label: "Patent (8 Stages)", stages: DEFAULT_SERVICE_STAGES.patent },
  { id: "ip_protection", label: "IP Protection (10 Stages)", stages: DEFAULT_SERVICE_STAGES.ip_protection },
  { id: "trademark_objection", label: "Trademark Objection Reply & Hearing Support (12 Stages)", stages: DEFAULT_SERVICE_STAGES.trademark_objection },
  { id: "legal_support", label: "Legal Support (10 Stages)", stages: DEFAULT_SERVICE_STAGES.legal_support },
  { id: "commercial_agreement", label: "Commercial Agreement Drafting (14 Stages)", stages: DEFAULT_SERVICE_STAGES.commercial_agreement },
  { id: "contract_review", label: "Contract Review Service (10 Stages)", stages: DEFAULT_SERVICE_STAGES.contract_review },
  { id: "corporate_documentation", label: "Corporate Documentation Service (12 Stages)", stages: DEFAULT_SERVICE_STAGES.corporate_documentation },
  { id: "mca_roc", label: "MCA / ROC Compliance (12 Stages)", stages: DEFAULT_SERVICE_STAGES.mca_roc },
  {
    id: "website",
    label: "Website Development (5 Stages: Requirements → UI/UX Design → Development → Client Review → Deployment)",
    stages: DEFAULT_SERVICE_STAGES.website,
  },
  {
    id: "smm",
    label: "Social Media Marketing (6 Stages: Onboarding → Strategy → Content → Approval → Publishing → Reporting)",
    stages: DEFAULT_SERVICE_STAGES.smm,
  },
  {
    id: "general",
    label: "General Service (5 Stages: Onboarding → Doc Collection → Preparation → Filing → Closure)",
    stages: DEFAULT_SERVICE_STAGES.general,
  },
];

/**
 * Match a service name or explicit preset key to the appropriate workflow stage template.
 */
export function getServiceFulfillmentPreset(
  serviceName: string,
  serviceCategory?: string,
  explicitPreset?: string | null
): string[] {
  if (explicitPreset && DEFAULT_SERVICE_STAGES[explicitPreset.toLowerCase()]) {
    return DEFAULT_SERVICE_STAGES[explicitPreset.toLowerCase()];
  }

  const norm = (serviceName + " " + (serviceCategory || "")).toLowerCase();

  // Specific service workflow matches (ordered from most specific to general)
  if (norm.includes("trademark objection") || norm.includes("hearing support")) {
    return DEFAULT_SERVICE_STAGES.trademark_objection;
  }
  if (norm.includes("trademark")) {
    return DEFAULT_SERVICE_STAGES.trademark;
  }
  if (norm.includes("copyright")) {
    return DEFAULT_SERVICE_STAGES.copyright;
  }
  if (norm.includes("patent")) {
    return DEFAULT_SERVICE_STAGES.patent;
  }
  if (norm.includes("ip protection") || /\bip\b/.test(norm)) {
    return DEFAULT_SERVICE_STAGES.ip_protection;
  }
  if (norm.includes("gst return") || norm.includes("gstr")) {
    return DEFAULT_SERVICE_STAGES.gst_return;
  }
  if (norm.includes("gst")) {
    return DEFAULT_SERVICE_STAGES.gst;
  }
  if (norm.includes("msme") || norm.includes("udyam")) {
    return DEFAULT_SERVICE_STAGES.msme;
  }
  if (norm.includes("startup india") || norm.includes("dpiit")) {
    return DEFAULT_SERVICE_STAGES.startup_india;
  }
  if (norm.includes("fssai")) {
    return DEFAULT_SERVICE_STAGES.fssai;
  }
  if (/\bdsc\b/.test(norm)) {
    return DEFAULT_SERVICE_STAGES.dsc;
  }
  if (/\bdin\b/.test(norm)) {
    return DEFAULT_SERVICE_STAGES.din;
  }
  if (norm.includes("iso")) {
    return DEFAULT_SERVICE_STAGES.iso;
  }
  if (norm.includes("icegate")) {
    return DEFAULT_SERVICE_STAGES.icegate;
  }
  if (norm.includes("iec") || norm.includes("import") || norm.includes("export")) {
    return DEFAULT_SERVICE_STAGES.iec;
  }
  if (norm.includes("company closure") || norm.includes("closure")) {
    return DEFAULT_SERVICE_STAGES.company_closure;
  }
  if (norm.includes("llp compliance") || (norm.includes("llp") && norm.includes("compliance"))) {
    return DEFAULT_SERVICE_STAGES.llp_compliance;
  }
  if (norm.includes("mca") || norm.includes("roc")) {
    return DEFAULT_SERVICE_STAGES.mca_roc;
  }
  if (norm.includes("annual compliance") || norm.includes("aoc-4") || norm.includes("mgt-7")) {
    return DEFAULT_SERVICE_STAGES.compliance;
  }
  if (norm.includes("income tax") || norm.includes("itr")) {
    return DEFAULT_SERVICE_STAGES.income_tax;
  }
  if (norm.includes("tds")) {
    return DEFAULT_SERVICE_STAGES.tds_return;
  }
  if (norm.includes("accounting") || norm.includes("bookkeeping")) {
    return DEFAULT_SERVICE_STAGES.accounting;
  }
  if (norm.includes("payroll")) {
    return DEFAULT_SERVICE_STAGES.payroll;
  }
  if (norm.includes("pf") || norm.includes("esi")) {
    return DEFAULT_SERVICE_STAGES.pf_esi;
  }
  if (norm.includes("posh")) {
    return DEFAULT_SERVICE_STAGES.posh_training;
  }
  if (norm.includes("hr") && norm.includes("compliance")) {
    return DEFAULT_SERVICE_STAGES.hr_compliance;
  }
  if (norm.includes("commercial agreement") || norm.includes("agreement drafting")) {
    return DEFAULT_SERVICE_STAGES.commercial_agreement;
  }
  if (norm.includes("contract review")) {
    return DEFAULT_SERVICE_STAGES.contract_review;
  }
  if (norm.includes("corporate documentation")) {
    return DEFAULT_SERVICE_STAGES.corporate_documentation;
  }
  if (norm.includes("legal support") || norm.includes("legal")) {
    return DEFAULT_SERVICE_STAGES.legal_support;
  }
  if (norm.includes("business registration") || norm.includes("certification in india")) {
    return DEFAULT_SERVICE_STAGES.business_registration;
  }
  if (
    norm.includes("incorporat") ||
    norm.includes("pvt ltd") ||
    norm.includes("llp") ||
    norm.includes("opc") ||
    norm.includes("company reg") ||
    norm.includes("registration")
  ) {
    return DEFAULT_SERVICE_STAGES.incorporation;
  }

  // Social Media Marketing
  if (
    norm.includes("social media") ||
    norm.includes("smm") ||
    norm.includes("marketing") ||
    norm.includes("campaign") ||
    norm.includes("content creation") ||
    norm.includes("publishing") ||
    norm.includes("growth & visibility")
  ) {
    return DEFAULT_SERVICE_STAGES.smm;
  }

  // Website & Software
  if (
    norm.includes("web") ||
    norm.includes("app") ||
    norm.includes("software") ||
    norm.includes("design") ||
    norm.includes("frontend") ||
    norm.includes("backend") ||
    norm.includes("ui/ux")
  ) {
    return DEFAULT_SERVICE_STAGES.website;
  }

  if (norm.includes("compliance") || norm.includes("audit")) {
    return DEFAULT_SERVICE_STAGES.compliance;
  }

  return DEFAULT_SERVICE_STAGES.general;
}

/**
 * Derives the active stages, current stage name/description, and progress %
 * from the service's current status and persistent stage configuration.
 *
 * Rules:
 * - Completed stages remain marked as "completed" (green checkmark).
 * - The first incomplete stage is automatically the active milestone ("current", blue).
 * - All subsequent stages are "upcoming" (neutral).
 * - Progress is calculated strictly as completed stages / total stages.
 * - When all stages are completed, progress is 100% and currentStageName is "Completed".
 */
export function computeServiceFulfillment(service: any): {
  stages: FulfillmentStage[];
  progressPercentage: number;
  currentStageName: string;
  currentStageDescription: string;
} {
  const status = (service.service_status || service.serviceStatus || "Pending").toLowerCase();
  const isServiceCompleted = status === "completed";

  // If persistent fulfillment_stages are stored in the database, use them
  if (Array.isArray(service.fulfillment_stages) && service.fulfillment_stages.length > 0) {
    const rawStages: FulfillmentStage[] = service.fulfillment_stages;
    const totalStages = rawStages.length;

    // Sequential stage progression repair & normalization:
    // Find the first stage that is not completed
    const firstIncompleteIdx = rawStages.findIndex((s) => s.status !== "completed");
    const completedCount = rawStages.filter((s) => s.status === "completed").length;

    const normalizedStages: FulfillmentStage[] = rawStages.map((stage, idx) => {
      if (isServiceCompleted || firstIncompleteIdx === -1) {
        return { name: stage.name, status: "completed" };
      }
      if (idx < firstIncompleteIdx) {
        return { name: stage.name, status: "completed" };
      }
      if (idx === firstIncompleteIdx) {
        return { name: stage.name, status: "current" };
      }
      return { name: stage.name, status: "upcoming" };
    });

    const isAllComplete = isServiceCompleted || completedCount === totalStages || firstIncompleteIdx === -1;
    const activeStage = isAllComplete
      ? null
      : normalizedStages.find((s) => s.status === "current");

    const progressPercentage = isAllComplete
      ? 100
      : totalStages > 0
      ? Math.round((completedCount / totalStages) * 100)
      : 0;

    const currentStageName = isAllComplete
      ? "Completed"
      : activeStage?.name || service.current_stage_name || normalizedStages[0]?.name || "In Progress";

    return {
      stages: normalizedStages,
      progressPercentage,
      currentStageName,
      currentStageDescription: service.current_stage_description || (isAllComplete ? "Deliverable completed & approved" : "Work in progress"),
    };
  }

  // Derive intelligently from explicit workflow preset or service name/category
  const preset = getServiceFulfillmentPreset(
    service.service_name || service.serviceName || "",
    service.service_category || service.serviceCategory || "",
    service.workflow_preset || service.workflowPreset
  );

  let completedUpTo = 0;
  let stageDescription = "Work in progress";

  if (isServiceCompleted) {
    completedUpTo = preset.length;
    stageDescription = "Deliverable completed & approved";
  } else if (status === "processing" || status === "in progress") {
    completedUpTo = Math.max(1, Math.floor(preset.length / 2));
    stageDescription = "Work in progress";
  } else if (status === "waiting for approval" || status === "documents pending") {
    completedUpTo = 1;
    stageDescription = "Documents under verification";
  } else if (status === "on hold") {
    completedUpTo = 1;
    stageDescription = "On hold by client";
  } else {
    // Pending / New
    completedUpTo = 0;
    stageDescription = "Awaiting kick-off";
  }

  const stages: FulfillmentStage[] = preset.map((name, idx) => {
    if (completedUpTo === preset.length) {
      return { name, status: "completed" };
    }
    if (idx < completedUpTo) {
      return { name, status: "completed" };
    }
    if (idx === completedUpTo) {
      return { name, status: "current" };
    }
    return { name, status: "upcoming" };
  });

  const progressPercentage =
    isServiceCompleted || completedUpTo === preset.length
      ? 100
      : Math.round((completedUpTo / preset.length) * 100);

  const currentStageName =
    isServiceCompleted || completedUpTo === preset.length
      ? "Completed"
      : stages.find((s) => s.status === "current")?.name || preset[0] || "Onboarding";

  return {
    stages,
    progressPercentage,
    currentStageName,
    currentStageDescription: stageDescription,
  };
}
