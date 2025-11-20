"use client";

import { usePathname } from "next/navigation";
import Header from "@/components/header";

export default function ConditionalHeader() {
  const pathname = usePathname();
  
  // Don't show header in layout if it's the home page (it's in HeroSection)
  if (pathname === "/") {
    return null;
  }
  
  return (
    <div className="relative">
      <Header />
    </div>
  );
}

