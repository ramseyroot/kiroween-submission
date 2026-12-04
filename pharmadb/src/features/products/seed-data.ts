// Test products and common-name aliases for the local profile and the tests. Never loaded by the deployed Worker.
// The product names, numbers and companies are made up. They are not real register entries.

import type { ProductInput } from "./domain.ts";

const NG_URL = "https://greenbook.nafdac.gov.ng/";
const GH_URL = "https://verifypermit.fdaghana.gov.gh/publicsearch";
const FETCHED = "2026-12-03T00:00:00.000Z";

type Row = [
  regNo: string,
  name: string,
  category: ProductInput["category"],
  synonym: string | null,
  ingredients: string | null,
  form: string | null,
  strength: string | null,
  applicant: string,
  expiresOn: string,
  status: ProductInput["status"],
];

const build = (country: "NG" | "GH", rows: Row[]): ProductInput[] =>
  rows.map(([regNo, name, category, synonym, ingredients, form, strength, applicant, expiresOn, status]) => ({
    country,
    regNo,
    name,
    category,
    synonym,
    categoryId: null,
    ingredients,
    form,
    strength,
    roa: form === "Tablet" || form === "Capsule" || form === "Syrup" ? "Oral" : null,
    applicant,
    approvedOn: "2023-01-15",
    expiresOn,
    status,
    source: country === "NG" ? "nafdac" : "ghana-fda",
    sourceUrl: country === "NG" ? NG_URL : GH_URL,
    fetchedAt: FETCHED,
    tlsVerified: country === "NG",
    raw: JSON.stringify({ demo: true, regNo, name }),
  }));

const NIGERIA: Row[] = [
  ["A4-1001", "Paracetamol Tablets 500mg", "drug", "Parastat", "Paracetamol", "Tablet", "500mg", "Demo Pharma Nigeria Ltd", "2028-01-14", "active"],
  ["A4-1002", "Amoxicillin Capsules 250mg", "drug", "Amoxil", "Amoxicillin", "Capsule", "250mg", "Lagos Demo Labs", "2027-06-30", "active"],
  ["A4-1003", "Artemether Lumefantrine Tablets", "drug", "Coartem", "Artemether, Lumefantrine", "Tablet", "20/120mg", "Abuja Demo Health", "2027-09-01", "active"],
  ["A4-1004", "Ibuprofen Tablets 400mg", "drug", "Brufen", "Ibuprofen", "Tablet", "400mg", "Kano Demo Pharma", "2025-03-01", "expired"],
  ["A4-1005", "Metronidazole Tablets 200mg", "drug", "Flagyl", "Metronidazole", "Tablet", "200mg", "Demo Pharma Nigeria Ltd", "2028-02-20", "active"],
  ["A4-1006", "Salbutamol Syrup", "drug", "Ventolin", "Salbutamol", "Syrup", "2mg/5ml", "Ibadan Demo Labs", "2027-11-11", "withdrawn"],
  ["A4-1007", "Ascorbic Acid Tablets 100mg", "drug", "Vitamin C", "Ascorbic acid", "Tablet", "100mg", "Lagos Demo Labs", "2028-05-05", "active"],
  ["01-2001", "Demo Instant Noodles Chicken", "food", null, null, null, null, "Sample Foods Nigeria Ltd", "2027-12-31", "active"],
  ["01-2002", "Demo Evaporated Milk", "food", null, null, null, null, "Sample Foods Nigeria Ltd", "2028-03-31", "active"],
  ["01-2003", "Demo Palm Oil 1L", "food", null, null, null, null, "Port Harcourt Demo Oils", "2027-08-15", "active"],
  ["01-2004", "Demo Bottled Water 75cl", "food", null, null, null, null, "Clearwater Demo Ltd", "2026-10-01", "expired"],
  ["03-3001", "Demo Antiseptic Liquid", "cosmetic", "Dettol", "Chloroxylenol", "Liquid", null, "Home Care Demo Ltd", "2027-07-07", "active"],
  ["03-3002", "Demo Beauty Soap", "cosmetic", null, null, "Bar", null, "Lagos Demo Cosmetics", "2028-04-04", "active"],
  ["03-3003", "Demo Shea Butter Cream", "cosmetic", null, "Shea butter", "Cream", null, "Kaduna Demo Naturals", "2027-02-02", "active"],
  ["06-4001", "Demo Digital Thermometer", "device", null, null, null, null, "Abuja Demo Health", "2028-09-09", "active"],
];

const GHANA: Row[] = [
  ["FDA/DR 23-0101", "Paracetamol Tablets 500mg", "drug", "Panadol", "Paracetamol", "Tablet", "500mg", "Accra Demo Pharma Ltd", "2028-01-31", "active"],
  ["FDA/DR 23-0102", "Amoxicillin Capsules 500mg", "drug", "Amoxil", "Amoxicillin", "Capsule", "500mg", "Kumasi Demo Labs", "2027-10-10", "active"],
  ["FDA/DR 23-0103", "Artesunate Amodiaquine Tablets", "drug", "Camosunate", "Artesunate, Amodiaquine", "Tablet", "100/270mg", "Accra Demo Pharma Ltd", "2027-05-20", "active"],
  ["FDA/DR 23-0104", "Aspirin Tablets 75mg", "drug", "Cardiprin", "Acetylsalicylic acid", "Tablet", "75mg", "Tema Demo Health", "2025-08-08", "expired"],
  ["FDA/DR 23-0105", "Albuterol Inhaler", "drug", "Ventolin", "Albuterol", "Inhaler", "100mcg", "Takoradi Demo Labs", "2028-06-06", "active"],
  ["FDA/DR 23-0106", "Metronidazole Syrup", "drug", "Flagyl", "Metronidazole", "Syrup", "200mg/5ml", "Kumasi Demo Labs", "2027-03-03", "withdrawn"],
  ["FDA/DR 23-0107", "Oral Rehydration Salts", "drug", "ORS", "Sodium chloride, Glucose", "Powder", null, "Tema Demo Health", "2028-08-08", "active"],
  ["FDA/FD 23-0201", "Demo Tomato Paste 400g", "food", null, null, null, null, "Sample Foods Ghana Ltd", "2027-12-01", "active"],
  ["FDA/FD 23-0202", "Demo Cocoa Beverage Powder", "food", null, null, null, null, "Accra Demo Foods", "2028-01-01", "active"],
  ["FDA/FD 23-0203", "Demo Fruit Juice 1L", "food", null, null, null, null, "Kumasi Demo Foods", "2026-09-09", "expired"],
  ["FDA/FD 23-0204", "Demo Shito Pepper Sauce", "food", null, null, null, null, "Accra Demo Foods", "2027-04-04", "active"],
  ["FDA/CP 23-0301", "Demo Body Lotion", "cosmetic", null, null, "Lotion", null, "Accra Demo Cosmetics", "2027-09-19", "active"],
  ["FDA/CP 23-0302", "Demo Black Soap", "cosmetic", null, "Plantain ash, Shea butter", "Bar", null, "Tamale Demo Naturals", "2028-02-28", "active"],
  ["FDA/CP 23-0303", "Demo Hair Oil", "cosmetic", null, null, "Oil", null, "Tema Demo Health", "2027-06-16", "active"],
  ["FDA/MD 23-0401", "Demo Blood Pressure Monitor", "device", null, null, null, null, "Accra Demo Pharma Ltd", "2028-10-10", "active"],
];

/** 30 demo products: 15 for Nigeria and 15 for Ghana. */
export const SEED_PRODUCTS: readonly ProductInput[] = [...build("NG", NIGERIA), ...build("GH", GHANA)];

/** Words that mean the same thing, both ways. `term` is a single clean word. */
export const SEED_ALIASES: readonly { term: string; sameAs: string }[] = [
  { term: "acetaminophen", sameAs: "paracetamol" },
  { term: "paracetamol", sameAs: "acetaminophen" },
  { term: "amoxycillin", sameAs: "amoxicillin" },
  { term: "amoxicillin", sameAs: "amoxycillin" },
  { term: "albuterol", sameAs: "salbutamol" },
  { term: "salbutamol", sameAs: "albuterol" },
  { term: "aspirin", sameAs: "acetylsalicylic" },
  { term: "acetylsalicylic", sameAs: "aspirin" },
  { term: "tylenol", sameAs: "paracetamol" },
  { term: "advil", sameAs: "ibuprofen" },
  { term: "ibuprofen", sameAs: "brufen" },
  { term: "brufen", sameAs: "ibuprofen" },
];
