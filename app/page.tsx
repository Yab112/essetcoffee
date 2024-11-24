import Image from "next/image";
import History from "../components/History";
import HeroSection from "@/components/HeroSection";
import CoreValues from "@/components/CoreValues";
import MeetTeam from "@/components/MeetTeam";
import HappyClinet from "@/components/OurAwards";
import Blog from "@/components/blog";
import Partners from "@/components/CoffeeTypes";
import Ourfarms from "@/components/ourfarms";
import Quickintro from "@/components/quickintro";
export default function Home() {
  return (
    <div className="flex flex-col gap-2">
      <HeroSection/>
      <Quickintro/>
      <CoreValues/>
      <HappyClinet/>
      <Partners/>
      <Ourfarms/>
    </div>
  );
}
