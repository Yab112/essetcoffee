"use client";
import React from "react";
import {
  Leaf,
  Users,
  Recycle,
  Coffee,
  Sun,
  Droplet,
  TrendingUp,
  Heart,
} from "lucide-react";
import { motion } from "framer-motion";
import { useLanguage } from "@/hooks/useLanguage";

const practices = [
  {
    titleKey: "sustainability.ecoFriendlyFarming",
    icon: Leaf,
    color: "bg-green-600",
    items: [
      {
        icon: Sun,
        textKey: "sustainability.solarPowered",
        color: "text-yellow-600",
      },
      {
        icon: Droplet,
        textKey: "sustainability.waterEfficient",
        color: "text-blue-600",
      },
      {
        icon: Recycle,
        textKey: "sustainability.zeroWaste",
        color: "text-green-600",
      },
    ],
  },
  {
    titleKey: "sustainability.farmerSupport",
    icon: Users,
    color: "bg-blue-600",
    items: [
      {
        icon: Coffee,
        textKey: "sustainability.fairTrade",
        color: "text-amber-600",
      },
      {
        icon: Heart,
        textKey: "sustainability.communityDev",
        color: "text-red-600",
      },
      {
        icon: TrendingUp,
        textKey: "sustainability.training",
        color: "text-green-600",
      },
    ],
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 100,
    },
  },
};

const SustainabilitySection = () => {
  const { t } = useLanguage();
  return (
    <section className="py-20 bg-gradient-to-b from-white via-green-50/30 to-white">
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
            {t("sustainability.subtitle")}
          </h2>
          <h3 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4">
            <span className="text-gray-900">{t("sustainability.title1")}</span>{" "}
            <span className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
              {t("sustainability.title2")}
            </span>
          </h3>
          <div className="h-1 w-24 bg-gradient-to-r from-green-500 to-emerald-500 mx-auto rounded-full mb-6"></div>
          <p className="text-lg text-gray-600 leading-relaxed">
            {t("sustainability.description")}
          </p>
        </motion.div>

        {/* Practices Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          className="grid md:grid-cols-2 gap-6 mb-16"
        >
          {practices.map((practice, index) => (
            <motion.div
              key={index}
              variants={itemVariants}
              whileHover={{ y: -5 }}
              className="group"
            >
              <div className="h-full bg-white rounded-2xl   transition-all duration-300 p-8 border border-gray-200 overflow-hidden">
                {/* Header */}
                <div className="flex items-center gap-4 mb-6">
                  <div className={`p-4 rounded-xl ${practice.color} `}>
                    <practice.icon
                      className="w-7 h-7 text-white"
                      strokeWidth={2.5}
                    />
                  </div>
                  <h4 className="text-2xl font-bold text-gray-900">
                    {t(practice.titleKey)}
                  </h4>
                </div>

                {/* Items */}
                <div className="space-y-4">
                  {practice.items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-3 rounded-lg hover:bg-green-50 transition-colors"
                    >
                      <div className="flex-shrink-0 mt-0.5">
                        <item.icon
                          className={`w-5 h-5 ${item.color}`}
                          strokeWidth={2}
                        />
                      </div>
                      <p className="text-gray-700 leading-relaxed">
                        {t(item.textKey)}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Bottom Accent */}
                <div
                  className={`h-1 ${practice.color} mt-6 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left rounded-full`}
                ></div>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  );
};

export default SustainabilitySection;
