// Fixed choices on the request forms. Shared by the form (client), the
// server action, the confirmation email and the admin. Labels live in the
// dictionaries (contact.opt.*) so they are translated and editable.

export const BUYER_ROLES = ["roaster", "importer", "trader", "cafe_chain", "other"] as const;
export const SAMPLE_SIZES = ["100", "200", "300"] as const;
export const QTY_UNITS = ["bags", "container", "kg"] as const;
export const INCOTERMS = ["FOB", "CIF", "CFR", "FCA"] as const;
export const PACKAGING = ["jute_grainpro", "vacuum", "any"] as const;
export const CERTIFICATIONS = ["organic", "fairtrade", "rainforest", "eudr"] as const;
export const PAYMENT_TERMS = ["cad", "lc", "advance", "any"] as const;
export const CALL_TOPICS = ["samples", "prices", "partnership", "visit", "other"] as const;
export const CALL_METHODS = ["meet", "zoom", "whatsapp", "phone"] as const;
export const GRADES = ["G1", "G2", "G3", "G4", "G5"] as const;

export type BuyerRole = (typeof BUYER_ROLES)[number];
export type QtyUnit = (typeof QTY_UNITS)[number];
export type Incoterm = (typeof INCOTERMS)[number];
export type CallMethod = (typeof CALL_METHODS)[number];

/** Incoterms that need a destination port. FOB is always Djibouti, FCA always Addis Ababa. */
export const NEEDS_PORT: readonly Incoterm[] = ["CIF", "CFR"];
/** Methods we call the buyer on, so we need their number. */
export const NEEDS_PHONE: readonly CallMethod[] = ["whatsapp", "phone"];

/** Our time zone (no daylight saving: always UTC+3). */
export const ADDIS_TZ = "Africa/Addis_Ababa";

/** "FOB Djibouti", "CIF Hamburg", "FCA Addis Ababa". */
export function incotermPlace(term: string | null | undefined, port: string | null | undefined) {
  if (!term) return "";
  if (term === "FOB") return "FOB Djibouti";
  if (term === "FCA") return "FCA Addis Ababa";
  return port ? `${term} ${port}` : term;
}

// ISO 3166-1 alpha-2 codes. Names come from Intl.DisplayNames in the page's language.
export const COUNTRY_CODES = (
  "AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ " +
  "DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HK HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KR KW KG " +
  "LA LV LB LS LR LY LI LT LU MO MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PS PA PG PY PE PH PL PT " +
  "PR QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TW TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU " +
  "VA VE VN YE ZM ZW"
).split(" ");

/** Countries without postcodes, where couriers accept the address without one. */
export const NO_POSTCODE = new Set(
  "AE AG AO BS BZ BJ BW BF BI CM CF KM CG CD CI DJ DM GQ ER FJ GM GH GD GN GY HK KI KP MO MW ML MR NR QA RW KN LC ST SC SL SB SO SR SY TL TG TO TV UG VU YE ZW".split(" "),
);

/** Country name for a code, in a language ("DE" → "Germany" / "ألمانيا"). */
export function countryName(code: string, locale = "en") {
  try {
    return new Intl.DisplayNames([locale === "zh" ? "zh-Hans" : locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

/** All countries as {code, name}, sorted by name in that language. */
export function countryOptions(locale: string) {
  const coll = new Intl.Collator(locale === "zh" ? "zh-Hans" : locale);
  return COUNTRY_CODES.map((code) => ({ code, name: countryName(code, locale) })).sort((a, b) => coll.compare(a.name, b.name));
}

/** "20 bags of 60 kg", from the dictionary's contact.qty forms. */
export function formatQuantity(amount: number, unit: string, qty: Record<string, { one: string; other: string }>) {
  const forms = qty[unit];
  const n = new Intl.NumberFormat("en").format(amount);
  if (!forms) return `${n} ${unit}`;
  return (amount === 1 ? forms.one : forms.other).replaceAll("{n}", n);
}

/** Language tag for Intl in a site locale (Chinese is shown in Simplified script). */
export const intlLocale = (locale: string) => (locale === "zh" ? "zh-Hans" : locale);
