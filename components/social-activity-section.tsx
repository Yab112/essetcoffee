"use client";

import * as React from "react";
import Image from "next/image";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { motion } from "framer-motion";
import { useLanguage } from "@/hooks/useLanguage";

interface ImageData {
  src: string;
  alt: string;
}

// interface SectionData {
//   number: string;
//   title: string;
//   description: string;
//   mainImage: ImageData;
//   stat: string;
//   statLabel: string;
// }

const sections = [
  {
    number: "01",
    titleKey: "socialImpact.womenEmpowerment",
    descKey: "socialImpact.womenDesc",
    mainImage: {
      src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363413/0B3A9806_zvxkgz.jpg",
      alt: "Woman coffee farmer",
    },
    stat: "2,500+",
    statLabelKey: "socialImpact.womenSupported",
  },
  {
    number: "02",
    titleKey: "socialImpact.culturalHeritage",
    descKey: "socialImpact.culturalDesc",
    mainImage: {
      src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363396/0B3A9964_qxvxx5.jpg",
      alt: "Cultural festival",
    },
    stat: "50+",
    statLabelKey: "socialImpact.communities",
  },
  {
    number: "03",
    titleKey: "socialImpact.healthWellness",
    descKey: "socialImpact.healthDesc",
    mainImage: {
      src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375987/community_3_r4cvm5.webp",
      alt: "Community health",
    },
    stat: "15+",
    statLabelKey: "socialImpact.healthPrograms",
  },
  {
    number: "04",
    titleKey: "socialImpact.environmental",
    descKey: "socialImpact.environmentalDesc",
    mainImage: {
      src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365041/farm_5_juyakn.jpg",
      alt: "Sustainable farming",
    },
    stat: "10,000",
    statLabelKey: "socialImpact.acresProtected",
  },
];

export default function SocialImpact() {
  const { t } = useLanguage();
  const [selectedImage, setSelectedImage] = React.useState<ImageData | null>(
    null
  );

  return (
    <div className="bg-white py-20">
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
            {t("socialImpact.subtitle")}
          </h2>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6">
            <span className="text-gray-900">{t("socialImpact.title1")}</span>{" "}
            <span className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
              {t("socialImpact.title2")}
            </span>
          </h1>
          <div className="h-1 w-24 bg-gradient-to-r from-green-500 to-emerald-500 mx-auto rounded-full mb-6"></div>
          <p className="text-lg text-gray-600 leading-relaxed">
            {t("socialImpact.description")}
          </p>
        </motion.div>

        {/* Impact Sections - Alternating Layout */}
        <div className="max-w-6xl mx-auto space-y-20">
          {sections.map((section, index) => {
            const isEven = index % 2 === 0;

            return (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.8 }}
                className={`grid lg:grid-cols-2 gap-8 lg:gap-12 items-center ${
                  isEven ? "" : "lg:grid-flow-dense"
                }`}
              >
                {/* Image */}
                <div
                  className={`relative ${isEven ? "" : "lg:col-start-2"}`}
                  onClick={() => setSelectedImage(section.mainImage)}
                >
                  <div className="relative aspect-[4/3] rounded-2xl overflow-hidden cursor-pointer group">
                    <Image
                      src={section.mainImage.src}
                      alt={section.mainImage.alt}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-black/10 group-hover:bg-black/0 transition-colors duration-300" />
                  </div>

                  {/* Floating number */}
                  <div className="absolute -top-4 -left-4">
                    <span className="text-6xl font-bold text-green-600/20">
                      {section.number}
                    </span>
                  </div>
                </div>

                {/* Content */}
                <div className={isEven ? "" : "lg:col-start-1 lg:row-start-1"}>
                  <h3 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
                    {t(section.titleKey)}
                  </h3>

                  <p className="text-lg text-gray-600 leading-relaxed mb-8">
                    {t(section.descKey)}
                  </p>

                  {/* Stat */}
                  <div className="inline-block">
                    <div className="border-l-4 border-green-600 pl-6">
                      <p className="text-5xl font-bold text-green-600 mb-1">
                        {section.stat}
                      </p>
                      <p className="text-sm text-gray-500 uppercase tracking-wider">
                        {t(section.statLabelKey)}
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl mx-auto text-center mt-24"
        >
          <h3 className="text-3xl lg:text-4xl font-bold text-gray-900 mb-4">
            {t("socialImpact.partnerWithUs")}
          </h3>
          <p className="text-lg text-gray-600 mb-8">
            {t("socialImpact.joinDesc")}
          </p>
          <a
            href="/contact"
            className="inline-block px-8 py-4 bg-green-600 text-white font-semibold rounded-lg hover:bg-green-700 transition-all"
          >
            {t("contact.getInTouch")}
          </a>
        </motion.div>
      </div>

      {/* Image Dialog */}
      <Dialog
        open={!!selectedImage}
        onOpenChange={() => setSelectedImage(null)}
      >
        <DialogContent className="max-w-4xl p-0 overflow-hidden">
          {selectedImage && (
            <div className="relative aspect-[4/3] w-full">
              <Image
                src={selectedImage.src}
                alt={selectedImage.alt}
                fill
                className="object-contain bg-gray-50"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
