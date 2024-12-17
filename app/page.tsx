import HeroSection from "@/components/HeroSection";
import CoreValues from "@/components/CoreValues";
import HappyClinet from "@/components/OurAwards";
import Partners from "@/components/CoffeeTypes";
import Ourfarms from "@/components/ourfarms";
import Quickintro from "@/components/quickintro";
import SustainabilitySection from "@/components/sustainability-section";
import SocialActivitySection from "@/components/social-activity-section";
import { Toaster } from "react-hot-toast";
export default function Home() {
  return (
    <div className="w-full px-4 sm:px-6 lg:px-8">
  <div className="flex flex-col gap-4 sm:gap-6">
    <HeroSection />
    <Quickintro />
    <CoreValues />
    <HappyClinet />
    <Partners />
    <Ourfarms />
    <SustainabilitySection />
    <SocialActivitySection />
  </div>
</div>

  );
}
