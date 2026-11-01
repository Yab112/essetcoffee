import {
  Amiri,
  IBM_Plex_Sans_Arabic,
  Instrument_Sans,
  Noto_Sans_Ethiopic,
  Noto_Serif_Ethiopic,
} from "next/font/google";
import localFont from "next/font/local";

// Latin fonts are preloaded on every page. Arabic and Ethiopic are declared
// without preload: their @font-face rules carry a unicode-range, so browsers
// fetch them only on pages that contain those scripts.

// Newsreader's display cut (optical size 72), self-hosted as two static files:
// roman 400 for headlines and a light 300 italic for emphasis. The variable
// font from Google is ~280 KB; these two are ~46 KB together. Latin subset (OFL).
const serif = localFont({
  src: [
    { path: "./fonts/newsreader-display-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/newsreader-display-300-italic.woff2", weight: "300", style: "italic" },
  ],
  variable: "--font-serif-display",
  display: "swap",
  fallback: ["Iowan Old Style", "Georgia", "serif"],
  adjustFontFallback: "Times New Roman",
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
