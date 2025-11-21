"use client";

import { Globe } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";
import { Language } from "@/contexts/LanguageContext";

const languages: { code: Language; label: string; nativeLabel: string }[] = [
  { code: "en", label: "English", nativeLabel: "EN" },
  { code: "ar", label: "Arabic", nativeLabel: "العربية" },
  { code: "am", label: "Amharic", nativeLabel: "አማ" },
];

export default function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="relative group">
      <button
        onClick={() => {
          // Cycle through languages
          const currentIndex = languages.findIndex((l) => l.code === language);
          const nextIndex = (currentIndex + 1) % languages.length;
          setLanguage(languages[nextIndex].code);
        }}
        className="flex items-center gap-2 px-3 py-2 rounded-lg transition-all duration-300 bg-white/20 text-white hover:bg-white/30"
        title={`Switch language (Current: ${languages.find((l) => l.code === language)?.label})`}
      >
        <Globe className="w-5 h-5" />
        <span className="font-medium">
          {languages.find((l) => l.code === language)?.nativeLabel}
        </span>
      </button>

      {/* Dropdown Menu */}
      <div className="absolute top-full right-0 mt-2 w-40 bg-white rounded-lg shadow-lg border border-gray-200 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
        {languages.map((lang) => (
          <button
            key={lang.code}
            onClick={() => setLanguage(lang.code)}
            className={`w-full text-left px-4 py-2 text-sm hover:bg-gray-100 transition-colors first:rounded-t-lg last:rounded-b-lg ${
              language === lang.code ? "bg-green-50 text-green-700 font-semibold" : "text-gray-700"
            }`}
          >
            <div className="flex items-center justify-between">
              <span>{lang.label}</span>
              <span className="text-xs text-gray-500">{lang.nativeLabel}</span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

