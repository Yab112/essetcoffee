"use client"
import Image from "next/image";
import { useLanguage } from "@/hooks/useLanguage";

export default function Component() {
  const { t } = useLanguage();
  
  return (
    <div className="container mx-auto px-6 py-20">
      {/* Header */}
      <div className="text-center max-w-4xl mx-auto mb-16">
        <h2 className="text-sm font-semibold text-green-600 tracking-widest uppercase mb-3">
          {t("ourPeople.subtitle")}
        </h2>
        <h3 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4">
          <span className="text-gray-900">{t("ourPeople.title1")}</span>{" "}
          <span className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
            {t("ourPeople.title2")}
          </span>
        </h3>
        <div className="h-1 w-24 bg-gradient-to-r from-green-500 to-emerald-500 mx-auto rounded-full mb-6"></div>
        <p className="text-lg text-gray-600 leading-relaxed">
          {t("ourPeople.description")}
        </p>
      </div>

  <div className="grid lg:grid-cols-2 gap-8 items-center">
    {/* Left Text Content */}
    <div className="space-y-6">
      <p className="text-lg text-gray-600 leading-relaxed">
        {t("ourPeople.text1")} <span className="font-semibold">{t("ourPeople.dedication")}</span> {t("ourPeople.and")} <span className="font-semibold">{t("ourPeople.craftsmanship")}</span>. 
        {t("ourPeople.text1Cont")}
      </p>
      <p className="text-lg text-gray-600 leading-relaxed">
        {t("ourPeople.text2")} <span className="font-semibold">{t("ourPeople.trust")}</span>, 
        {t("ourPeople.ensuring")} <span className="font-semibold">{t("ourPeople.quality")}</span>, {t("ourPeople.andSupporting")} <span className="font-semibold text-green-600">{t("ourPeople.sustainableFuture")}</span> {t("ourPeople.text2Cont")}
      </p>
    </div>

    {/* Right Image Grid */}
    <div className="grid grid-cols-12 gap-4">
      {/* Large Top Image */}
      <div className="col-span-12 lg:col-span-8 lg:col-start-5">
        <div className="relative aspect-[4/3] rounded-lg overflow-hidden shadow-lg">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365042/farm_7_vtat8p.jpg"
            alt="Coffee farmers working together"
            fill
            className="object-cover"
            loading="lazy"
          />
        </div>
      </div>

      {/* Small Left Image */}
      <div className="col-span-6 lg:col-span-4">
        <div className="relative aspect-square rounded-lg overflow-hidden shadow-md">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375935/on_farm_1_d8r2sp.webp"
            alt="Farmer harvesting coffee beans"
            fill
            className="object-cover"
            loading="lazy"
          />
        </div>
      </div>

      {/* Large Bottom Image */}
      <div className="col-span-12 lg:col-span-8">
        <div className="relative aspect-[16/9] rounded-lg overflow-hidden shadow-lg">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354082/sset_logo_with_cups_fqkzsq.jpg"
            alt="Quality control in coffee production"
            fill
            className="object-cover"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  </div>
</div>
  );
}
