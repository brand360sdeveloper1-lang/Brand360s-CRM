# BRAND 360s CRM — Revised Service Catalogue Audit & Cleanup Plan

> **Status:** Audit & Planning Only (No application code, Supabase records, or schemas modified)  
> **Branch:** `dev-umesh`  
> **Date:** 2026-12-29

---

## 1. Classification Definitions

- **KEEP:** Unique, valid service that should remain independently selectable.
- **EXACT DUPLICATE:** Same service under another name (safe to map to one canonical entry).
- **PARENT WITH VARIANTS:** Common parent service with distinct selectable child options.
- **SEPARATE:** Related service with a genuinely different deliverable (must **not** be merged).
- **LEGACY / MANUAL REVIEW:** Not currently verified against `brand360s.co`; keep existing records/IDs untouched and flag for manual review.
- **CUSTOM QUOTE:** Valid service without a published fixed price on `brand360s.co`.

---

## 2. Detailed Service-by-Service Audit & Pricing Conflict Report

### A. Business Registration (Start)
| Service Name (Current) | Current Cat. | Supabase / Old Fee | Website / Master Fee | Classification | Notes / Conflict |
| --- | --- | ---: | ---: | --- | --- |
| `Company Incorporation` | Business Registration | ₹2,500 | ₹2,500 (`starting_from`) | **PARENT WITH VARIANTS** | Entity-type variants: Pvt Ltd, LLP, OPC, Partnership, Proprietorship, Section 8 |
| `Company Registration`, `Private Limited Company Registration`, `Pvt Ltd Registration`, `LLP Registration`, `OPC Registration`, `Partnership Firm Registration`, `Proprietorship Registration`, `Section 8 Company Registration` | Business Reg / Company Reg | ₹3,500–₹18,000 | — | **EXACT DUPLICATE / PARENT WITH VARIANTS** | Map to `Company Incorporation` entity variants; **Conflict:** old fees (₹3,500–₹18,000) vs ₹2,500 starting |
| `GST Registration` | Business Registration | ₹4,000 | ₹1,500 + 18% GST (`fixed`) | **KEEP** | **Conflict:** Supabase ₹4,000 vs Website ₹1,500 |
| `MSME / Udyam Registration` / `Udyam / MSME Registration` | Business Registration | ₹2,000 | ₹500 (`fixed`) | **EXACT DUPLICATE** | Canonical: `MSME / Udyam Registration`; **Conflict:** ₹2,000 vs ₹500 |
| `DPIIT Startup India Recognition` / `Startup India Registration` | Business Registration | ₹5,000 | ₹3,500 (`fixed`) | **EXACT DUPLICATE** | Canonical: `DPIIT Startup India Recognition`; **Conflict:** ₹5,000 vs ₹3,500 |
| `FSSAI Registration & Licensing` / `FSSAI Registration` | Business Registration | ₹4,500 | ₹500 / ₹3,500 (`tiered`) | **PARENT WITH VARIANTS** | Variants: Basic (₹500 + ₹100/yr govt), State (₹3,500 + ₹5,000/yr govt), Central (₹3,500+ + ₹7,500/yr govt) |
| `Director Identification Number (DIN)` / `DIN Registration` | Business Registration | ₹2,500 | ₹1,500 (`starting_from`) | **EXACT DUPLICATE** | Canonical: `Director Identification Number (DIN)`; **Conflict:** ₹2,500 vs ₹1,500 |
| `Digital Signature Certificate (DSC)` | Business Registration | ₹1,500 | *Not published* | **CUSTOM QUOTE** | Requires manual configuration |
| `Import Export Code (IEC) Registration` / `Import Export Code (IEC)` | Business Registration | ₹3,500 | *Not published* | **EXACT DUPLICATE** | Canonical: `Import Export Code (IEC) Registration` (`CUSTOM QUOTE`) |
| `ICEGATE Registration Assistance` / `ICEGATE Registration` | Business Registration | ₹5,000 | *Not published* | **EXACT DUPLICATE** | Canonical: `ICEGATE Registration Assistance` (`CUSTOM QUOTE`) |
| `Business Registration & Certification in India` | Business Registration | — | *Not published* | **CUSTOM QUOTE** | |
| `ISO Certification Assistance` | Business Registration | — | *Not published* | **CUSTOM QUOTE** | |
| `Company Closure & Winding Up Assistance` | Business Registration | — | *Not published* | **CUSTOM QUOTE** | |
| `Professional Tax Registration` | Business Registration | ₹3,500 | *Not on website* | **LEGACY / MANUAL REVIEW** | Keep untouched; do not auto-hide |
| `Shop & Establishment License` | Business Registration | ₹4,000 | *Not on website* | **LEGACY / MANUAL REVIEW** | Keep untouched; do not auto-hide |

### B. Compliance & Tax (Comply)
| Service Name (Current) | Current Cat. | Supabase / Old Fee | Website / Master Fee | Classification | Notes / Conflict |
| --- | --- | ---: | ---: | --- | --- |
| `GST Return Filing & Annual Compliance` | Compliance & Tax | — | ₹7,500/yr + 18% GST | **KEEP** | Annual package |
| `GST Return Filing` | Compliance & Tax | ₹3,000 | — | **SEPARATE** | Distinct deliverable (monthly/quarterly filing); **Manual review** |
| `GST Annual Return Filing` | Compliance & Tax | ₹8,000 | — | **SEPARATE** | Distinct deliverable (GSTR-9 annual); **Manual review** |
| `GST Reconciliation` | Compliance & Tax | ₹5,000 | — | **SEPARATE** | Distinct deliverable (ITC/2B reconciliation); **Manual review** |
| `Income Tax Return (ITR) Filing` | Compliance & Tax | ₹4,000 | ₹1,500–₹9,500/yr | **PARENT WITH VARIANTS** | 7 variants: `ITR-1` to `ITR-7` |
| `MCA / ROC Compliance (AOC-4, MGT-7)` / `MCA / ROC Compliance` | Compliance & Tax | ₹12,000 | ₹19,500/yr (`starting_from`) | **EXACT DUPLICATE** | **Conflict:** ₹12,000 vs ₹19,500/yr |
| `AOC-4 Filing` | Compliance & Tax | ₹5,000 | — | **SEPARATE** | Separate ROC filing deliverable |
| `MGT-7 Filing` | Compliance & Tax | ₹5,000 | — | **SEPARATE** | Separate ROC filing deliverable |
| `TDS Returns & Compliance` | Compliance & Tax | ₹4,500 | ₹12,899/yr (`starting_from`) | **KEEP** | **Conflict:** ₹4,500 vs ₹12,899/yr |
| `Accounting & Bookkeeping` | Compliance & Tax | ₹15,000 | *Not published* | **CUSTOM QUOTE** | |
| `Payroll Management` | Compliance & Tax | ₹10,000 | ₹8,500/yr (`starting_from`) | **KEEP** | **Conflict:** ₹10,000 vs ₹8,500/yr |
| `PF / ESI Compliance` | Compliance & Tax | ₹4,000 | ₹7,500 (`starting_from`) | **PARENT WITH VARIANTS** | Variants: `PF Compliance`, `ESI Compliance` |
| `PF Compliance` / `ESI Compliance` | Compliance & Tax | ₹4,000 | — | **SEPARATE** | Distinct statutory deliverables under PF/ESI |
| `HR & Corporate Compliance` / `HR Compliance` | Compliance & Tax | ₹7,500 | ₹52,500/yr (`fixed`) | **EXACT DUPLICATE** | **Conflict:** ₹7,500 vs ₹52,500/yr |
| `HR & Payroll` | Business Operations | ₹20,000 | — | **LEGACY / MANUAL REVIEW** | Legacy category (`Business Operations`) |
| `POSH Training in Chennai & Across India` | Compliance & Tax | — | *Not published* | **CUSTOM QUOTE** | |
| `Annual Compliance`, `Corporate Compliance`, `Director KYC`, `Statutory Audit Support` | Compliance & Tax | ₹1,500–₹18,000 | *Not on website* | **LEGACY / MANUAL REVIEW** | Keep untouched; do not auto-hide |

### C. Intellectual Property & Legal (Protect)
| Service Name (Current) | Current Cat. | Supabase / Old Fee | Website / Master Fee | Classification | Notes / Conflict |
| --- | --- | ---: | ---: | --- | --- |
| `Trademark Search, Registration & Renewals` | IP & Legal | — | ₹2,500 (`starting_from`) | **KEEP** | |
| `Trademark Search` | IP & Legal | ₹1,500 | — | **SEPARATE** | Distinct pre-filing deliverable |
| `Trademark Registration` / `Trademark Filing` | IP & Legal | ₹7,500 | — | **SEPARATE** | Distinct filing deliverable |
| `Trademark Renewal` | IP & Legal | ₹8,000 | — | **SEPARATE** | Distinct renewal deliverable |
| `Trademark Objection Reply & Hearing Support` | IP & Legal | — | ₹4,500 / ₹7,500 | **PARENT WITH VARIANTS** | Variants: `Trademark Objection Reply` (₹4,500), `Trademark Hearing Support` (₹7,500) |
| `Trademark Objection Reply` / `Trademark Hearing Support` | IP & Legal | ₹6,000 / ₹10,000 | ₹4,500 / ₹7,500 | **PARENT WITH VARIANTS** | **Conflict:** ₹6,000/₹10,000 vs ₹4,500/₹7,500 |
| `Copyright Registration` | IP & Legal | ₹9,000 | ₹4,500 (`starting_from`) | **KEEP** | **Conflict:** ₹9,000 vs ₹4,500 |
| `Patent Support` / `Patent Filing Support` | IP & Legal | ₹25,000 | *Not published* | **EXACT DUPLICATE** | Canonical: `Patent Support` (`CUSTOM QUOTE`) |
| `IP Protection` | IP & Legal | ₹12,000 | *Not published* | **CUSTOM QUOTE** | |
| `Legal Support Services` | IP & Legal | ₹10,000 | *Not published* | **CUSTOM QUOTE** | |
| `Commercial Agreement Drafting` | IP & Legal | ₹7,500 | *Not published* | **CUSTOM QUOTE** | |
| `Contract Review Services` / `Contract Review` | IP & Legal | ₹5,000 | *Not published* | **EXACT DUPLICATE** | Canonical: `Contract Review Services` (`CUSTOM QUOTE`) |
| `Corporate Documentation Services` / `Corporate Documentation` | IP & Legal | ₹6,500 | *Not published* | **EXACT DUPLICATE** | Canonical: `Corporate Documentation Services` (`CUSTOM QUOTE`) |
| `Non-Disclosure Agreement (NDA)` | IP & Legal | ₹3,000 | *Not on website* | **LEGACY / MANUAL REVIEW** | Keep untouched |

### D. Branding & Web Development (Build)
| Service Name (Current) | Current Cat. | Supabase / Old Fee | Website / Master Fee | Classification | Notes / Conflict |
| --- | --- | ---: | ---: | --- | --- |
| `Logo Design & Brand Identity` / `Logo Design` / `Brand Identity Design` | Branding & Web | ₹8,000–₹18,000 | ₹3,500 (`starting_from`) | **EXACT DUPLICATE** | **Conflict:** ₹8,000–₹18,000 vs ₹3,500 |
| `Website Design & Development` | Branding & Web | — | ₹4,899/page (`starting_from`) | **KEEP** | |
| `Business Website Design`, `Website Development`, `Website UI/UX Design`, `Mobile-Friendly Website Development` | Branding & Web | ₹25,000–₹45,000 | — | **SEPARATE** | Distinct scope/deliverables; **Manual review** |
| `Website Maintenance` | Branding & Web | ₹10,000 | *Not on website* | **LEGACY / MANUAL REVIEW** | Distinct ongoing deliverable; keep untouched |
| `E-commerce Website Development` | Branding & Web | ₹65,000 | *Not published* | **CUSTOM QUOTE** | |
| `Corporate Company Profiles` / `Company Profile Design` | Branding & Web | ₹12,000 | *Not published* | **EXACT DUPLICATE** | Canonical: `Corporate Company Profiles` (`CUSTOM QUOTE`) |
| `Business Plans & Strategy` | Branding & Web | — | *Not published* | **CUSTOM QUOTE** | |
| `Investor Pitch Deck Design` / `Pitch Deck Design` | Branding & Web | ₹15,000 | *Not published* | **EXACT DUPLICATE** | Canonical: `Investor Pitch Deck Design` (`CUSTOM QUOTE`) |
| `Social Media Creative Design` | Branding & Web | — | *Not published* | **CUSTOM QUOTE** | |
| `Business Branding`, `Personal Branding`, `Corporate Presentation Design` | Branding & Web | ₹12,000–₹25,000 | *Not on website* | **LEGACY / MANUAL REVIEW** | Keep untouched |

### E. Digital Growth & Visibility (Grow)
| Service Name (Current) | Current Cat. | Supabase / Old Fee | Website / Master Fee | Classification | Notes / Conflict |
| --- | --- | ---: | ---: | --- | --- |
| `SEO and GEO Services` / `SEO Services` / `SEO Retainer` / `GEO / AI Search Visibility` | Digital Growth / Digital & Tech | ₹20,000–₹25,000 | ₹15,000/month (`starting_from`) | **EXACT DUPLICATE** | **Conflict:** ₹20,000–₹25,000 vs ₹15,000/month |
| `Local SEO Services` / `Local SEO` | Digital Growth | ₹15,000 | *Not published* | **EXACT DUPLICATE** | Canonical: `Local SEO Services` (`CUSTOM QUOTE`) |
| `Social Media Marketing` | Digital Growth | ₹22,000 | *Not published* | **CUSTOM QUOTE** | |
| `PR Services` | Digital Growth | ₹30,000 | *Not published* | **CUSTOM QUOTE** | |
| `Brand and Founder Visibility Services` / `Brand Visibility` / `Founder Visibility` | Digital Growth | ₹25,000 | *Not published* | **EXACT DUPLICATE** | Canonical: `Brand and Founder Visibility Services` (`CUSTOM QUOTE`) |
| `Reputation & Corporate Positioning` / `Reputation Management` / `Corporate Positioning` | Digital Growth | ₹30,000–₹35,000 | *Not published* | **EXACT DUPLICATE** | Canonical: `Reputation & Corporate Positioning` (`CUSTOM QUOTE`) |
| `Google Business Profile Optimisation` | Digital Growth | ₹8,000 | *Not on website* | **LEGACY / MANUAL REVIEW** | Keep untouched |

---

## 3. Database Safety & Next Steps

1. **No deletions or ID changes:** All existing `services_catalog` rows, IDs, and historical `client_services`, `invoices`, `payments`, and `renewals` remain untouched.
2. **Controlled Admin Sync (upon approval):** Only `EXACT DUPLICATE` rows should be mapped/deactivated (`is_active = false`), while `SEPARATE` and `LEGACY / MANUAL REVIEW` services remain available until business/management confirms their final status.
