// Questionnaire content, taken from Guest_Satisfaction_Questionnaire_Cafe_Restaurant.docx.
// Shared by the guest form (client) and the admin dashboard (server).

export type Locale = "am" | "en";

export const RATING_QUESTIONS = [
  { key: "ratingQuality", am: "የምግብና መጠጥ ጥራት", en: "Food & drink quality", short: "Quality" },
  { key: "ratingTaste", am: "የምግብና መጠጥ ጣዕም", en: "Food & drink taste", short: "Taste" },
  { key: "ratingSpeed", am: "የአገልግሎት ፍጥነት", en: "Speed of service", short: "Speed" },
  { key: "ratingStaff", am: "የሰራተኞች አቀባበልና ባህሪ", en: "Staff welcome & behaviour", short: "Staff" },
  { key: "ratingCleanliness", am: "የሬስቶራንቱ/ካፌው ንጽህና", en: "Cleanliness of the venue", short: "Cleanliness" },
  { key: "ratingValue", am: "የምግብና መጠጥ ዋጋ ከጥራቱ ጋር ሲነጻጸር", en: "Price compared to quality", short: "Value" },
  { key: "ratingMenu", am: "የሜኑ ምርጫና ልዩነት", en: "Menu choice & variety", short: "Menu" },
  { key: "ratingAccuracy", am: "የትዕዛዝ ትክክለኛነት", en: "Order accuracy", short: "Accuracy" },
  { key: "ratingComfort", am: "የመቀመጫ ቦታና አጠቃላይ ምቾት", en: "Seating & overall comfort", short: "Comfort" },
  { key: "ratingOverall", am: "አጠቃላይ የእርካታ ደረጃ", en: "Overall satisfaction", short: "Overall" },
] as const;

export type RatingKey = (typeof RATING_QUESTIONS)[number]["key"];
export const RATING_KEYS = RATING_QUESTIONS.map((q) => q.key) as RatingKey[];

export const SCALE = [
  { value: 5, am: "በጣም እርካታ አለኝ", en: "Very satisfied" },
  { value: 4, am: "እርካታ አለኝ", en: "Satisfied" },
  { value: 3, am: "መካከለኛ", en: "Neutral" },
  { value: 2, am: "እርካታ የለኝም", en: "Dissatisfied" },
  { value: 1, am: "በጣም እርካታ የለኝም", en: "Very dissatisfied" },
] as const;

export const RETURN_OPTIONS = [
  { value: "yes", am: "አዎ", en: "Yes" },
  { value: "undecided", am: "አልወሰንኩም", en: "Undecided" },
  { value: "no", am: "አይደለም", en: "No" },
] as const;

export const RECOMMEND_OPTIONS = [
  { value: "yes", am: "አዎ", en: "Yes" },
  { value: "maybe", am: "ምናልባት", en: "Maybe" },
  { value: "no", am: "አይደለም", en: "No" },
] as const;

export const VISIT_OPTIONS = [
  { value: "dine_in", am: "እዚሁ ተመግቤ", en: "Dine-in" },
  { value: "takeaway", am: "ይዤ ሄጃለሁ", en: "Takeaway" },
  { value: "delivery", am: "ዴሊቨሪ", en: "Delivery" },
  { value: "event", am: "ዝግጅት", en: "Event" },
] as const;

export type VisitType = (typeof VISIT_OPTIONS)[number]["value"];
export const VISIT_TYPES = VISIT_OPTIONS.map((o) => o.value) as [VisitType, ...VisitType[]];

export type WouldReturn = (typeof RETURN_OPTIONS)[number]["value"];
export type WouldRecommend = (typeof RECOMMEND_OPTIONS)[number]["value"];

export const COPY = {
  am: {
    title: "የእንግዶች እርካታ መጠይቅ",
    intro:
      "ውድ እንግዳችን፣ ስለ አገልግሎታችን ያለዎትን እርካታ ለመለካትና የምናቀርበውን አገልግሎት ለማሻሻል ይህን አጭር መጠይቅ እንዲሞሉልን እንጠይቃለን። የሚሰጡን አስተያየቶች ለእኛ በጣም ጠቃሚ ናቸው።",
    visitHeading: "ጉብኝትዎ",
    visitType: "እንዴት ተስተናገዱ?",
    atTable: "ቦታ",
    ratingsHeading: "የእርካታ መለኪያ",
    ratingsHint: "5 = በጣም እርካታ አለኝ · 1 = በጣም እርካታ የለኝም",
    moreHeading: "ተጨማሪ ጥያቄዎች",
    wouldReturn: "ወደ እኛ ዳግም ለመመለስ ፈቃደኛ ነዎት?",
    wouldRecommend: "አገልግሎታችንን ለጓደኛዎች/ለሌሎች ሰዎች ይመክራሉ?",
    improvements: "በአገልግሎታችን ላይ ማሻሻል ያለበት ነገር ካለ እባክዎ ይግለጹ",
    liked: "በእኛ አገልግሎት በጣም የወደዱት ነገር",
    visitDate: "የጎበኙበት ቀን",
    name: "ስም (አማራጭ)",
    contact: "ስልክ ወይም ኢሜይል (አማራጭ)",
    optional: "አማራጭ",
    submit: "ላክ",
    submitting: "በመላክ ላይ…",
    answered: "ተመልሷል",
    missing: "እባክዎ ሁሉንም ደረጃዎች እና ጥያቄዎች ይሙሉ",
    thanks: "አስተያየትዎን ስለሰጡን እናመሰግናለን!",
    thanksBody: "አስተያየትዎ ደርሶናል። አገልግሎታችንን ለማሻሻል እንጠቀምበታለን።",
    again: "ሌላ አስተያየት ይስጡ",
    error: "ችግር ተፈጥሯል። እባክዎ እንደገና ይሞክሩ።",
  },
  en: {
    title: "Guest Satisfaction Survey",
    intro:
      "Dear guest, please take a moment to fill in this short questionnaire so we can measure your satisfaction and improve our service. Your feedback means a lot to us.",
    visitHeading: "Your visit",
    visitType: "How did you visit us?",
    atTable: "Place",
    ratingsHeading: "Rate your experience",
    ratingsHint: "5 = Very satisfied · 1 = Very dissatisfied",
    moreHeading: "A few more questions",
    wouldReturn: "Would you come back to us again?",
    wouldRecommend: "Would you recommend us to friends or others?",
    improvements: "Is there anything we should improve? Please tell us",
    liked: "What did you like most about our service?",
    visitDate: "Date of visit",
    name: "Name (optional)",
    contact: "Phone or email (optional)",
    optional: "optional",
    submit: "Send feedback",
    submitting: "Sending…",
    answered: "answered",
    missing: "Please answer all ratings and questions",
    thanks: "Thank you for your feedback!",
    thanksBody: "We've received your response and will use it to make our service better.",
    again: "Leave another response",
    error: "Something went wrong. Please try again.",
  },
} satisfies Record<Locale, Record<string, string>>;

export function labelFor<T extends { value: string | number; am: string; en: string }>(
  options: readonly T[],
  value: T["value"] | null | undefined,
  locale: Locale = "en",
) {
  return options.find((o) => o.value === value)?.[locale] ?? "—";
}
