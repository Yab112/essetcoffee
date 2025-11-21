"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import { Calendar, MapPin } from "lucide-react";
import { useLanguage } from "@/hooks/useLanguage";

interface AwardData {
  id: number;
  titleKey: string;
  yearKey: string;
  locationKey: string;
  descriptionKey: string;
  longDescriptionKey: string;
  image: string;
}

const awardsData: AwardData[] = [
  {
    id: 1,
    titleKey: "awards.londonExhibition",
    yearKey: "awards.londonYear",
    locationKey: "awards.londonLocation",
    descriptionKey: "awards.londonDesc",
    longDescriptionKey: "awards.londonLongDesc",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734465182/e75fcf84-b79c-4d83-8d77-02d8e0bb2b15_2-2880w_r0kxib.jpg",
  },
  {
    id: 2,
    titleKey: "awards.dubaiExhibition",
    yearKey: "awards.dubaiYear",
    locationKey: "awards.dubaiLocation",
    descriptionKey: "awards.dubaiDesc",
    longDescriptionKey: "awards.dubaiLongDesc",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734465819/IMG-20230111-WA0025-2880w_dd9spf.jpg",
  },
];

export default function Awards() {
  const { t } = useLanguage();
  return (
    <section className="bg-white py-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center max-w-4xl mx-auto mb-16"
        >
          <h2 className="text-sm font-semibold text-green-600 tracking-widest uppercase mb-3">
            {t("awards.subtitle")}
          </h2>
          <h3 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4">
            <span className="text-gray-900">{t("awards.title1")}</span>{" "}
            <span className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
              {t("awards.title2")}
            </span>
          </h3>
          <div className="h-1 w-24 bg-gradient-to-r from-green-500 to-emerald-500 mx-auto rounded-full mb-6"></div>
          <p className="text-lg text-gray-600 leading-relaxed">
            {t("awards.description")}
          </p>
        </motion.div>

        {/* Exhibitions - Alternating Layout */}
        <div className="max-w-6xl mx-auto space-y-20">
          {awardsData.map((award, index) => {
            const isEven = index % 2 === 0;

            return (
              <motion.div
                key={award.id}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.8 }}
                className={`grid lg:grid-cols-2 gap-8 lg:gap-12 items-center ${
                  isEven ? "" : "lg:grid-flow-dense"
                }`}
              >
                {/* Image */}
                <div className={`relative ${isEven ? "" : "lg:col-start-2"}`}>
                  <div className="relative aspect-[4/3] rounded-2xl overflow-hidden group">
                    <Image
                      src={award.image}
                      alt={t(award.titleKey)}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors duration-300" />
                  </div>
                </div>

                {/* Content */}
                <div className={isEven ? "" : "lg:col-start-1 lg:row-start-1"}>
                  <h3 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
                    {t(award.titleKey)}
                  </h3>

                  {/* Meta Info */}
                  <div className="flex flex-wrap gap-4 mb-6">
                    <div className="flex items-center gap-2 text-gray-600">
                      <Calendar className="w-5 h-5" />
                      <span className="text-sm font-medium">
                        {t(award.yearKey)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-gray-600">
                      <MapPin className="w-5 h-5" />
                      <span className="text-sm font-medium">
                        {t(award.locationKey)}
                      </span>
                    </div>
                  </div>

                  <p className="text-lg text-gray-600 leading-relaxed mb-6">
                    {t(award.longDescriptionKey)}
                  </p>

                  {/* Highlight Box */}
                  <div className="border-l-4 border-green-600 pl-6 py-2 bg-green-50 rounded-r-lg">
                    <p className="text-sm text-gray-700 italic">
                      &quot;{t(award.descriptionKey)}&quot;
                    </p>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
