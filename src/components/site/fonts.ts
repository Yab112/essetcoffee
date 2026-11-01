import {
  Amiri,
  IBM_Plex_Sans_Arabic,
  Instrument_Sans,
  Instrument_Serif,
  Noto_Sans_Ethiopic,
  Noto_Serif_Ethiopic,
} from "next/font/google";

// Latin fonts are preloaded on every page. Arabic and Ethiopic are declared
// without preload: their @font-face rules carry a unicode-range, so browsers
// fetch them only on pages that contain those scripts.
const serif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-serif-display",
  display: "swap",
});
const sans = Instrument_Sans({ subsets: ["latin"], variable: "--font-sans-body", display: "swap" });
const arDisplay = Amiri({ weight: ["400", "700"], subsets: ["arabic"], variable: "--font-ar-display", preload: false });
const arBody = IBM_Plex_Sans_Arabic({
  weight: ["400", "500", "600"],
  subsets: ["arabic"],
  variable: "--font-ar-body",
  preload: false,
});
const etDisplay = Noto_Serif_Ethiopic({ subsets: ["ethiopic"], variable: "--font-et-display", preload: false });
const etBody = Noto_Sans_Ethiopic({ subsets: ["ethiopic"], variable: "--font-et-body", preload: false });

export const fontVariables = [serif, sans, arDisplay, arBody, etDisplay, etBody].map((f) => f.variable).join(" ");
