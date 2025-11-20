import HeroSection from "@/components/HeroSection";
import CoreValues from "@/components/CoreValues";
import HappyClinet from "@/components/OurAwards";
import Partners from "@/components/CoffeeTypes";
import Ourfarms from "@/components/ourfarms";
import Quickintro from "@/components/quickintro";
import SustainabilitySection from "@/components/sustainability-section";
import SocialActivitySection from "@/components/social-activity-section";
export default function Home() {
  return (
    <div className="flex flex-col gap-8 sm:gap-6 w-full">
      <HeroSection />
      <Quickintro />
      <CoreValues />
      <HappyClinet />
      <Partners />
      <Ourfarms />
      <SustainabilitySection />
      <SocialActivitySection />
    </div>
  );
}
