"use client";

import { LanguageProvider, useLanguageContext } from "@/contexts/LanguageContext";
import { useEffect } from "react";

function LanguageAttributes() {
  const { language, isRTL } = useLanguageContext();

  useEffect(() => {
    // Update html lang and dir attributes
    document.documentElement.lang = language;
    document.documentElement.dir = isRTL ? "rtl" : "ltr";
  }, [language, isRTL]);

  return null;
}

export default function LanguageProviderWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LanguageProvider>
      <LanguageAttributes />
      {children}
    </LanguageProvider>
  );
}

