"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronDown } from "lucide-react";
import { motion } from "framer-motion";
import { useLanguage } from "@/hooks/useLanguage";

export interface CoffeeVariety {
  id: number;
  name: string;
  image: string;
  description: string;
  altitude: { min: number; max: number };
  types: string[];
  grade?: string;
  processing?: string;
  flavorProfiles: { name: string; level: number; icon: React.ElementType }[];
  details: { title: string; description: string }[];
}

interface CoffeeCardProps {
  coffee: CoffeeVariety;
  className?: string;
}

export default function CoffeeCard({ coffee, className }: CoffeeCardProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const { t } = useLanguage();

  return (
    <motion.div
      whileHover={{ y: -5 }}
      className={`bg-white rounded-lg border border-gray-200 hover:border-gray-300 transition-all overflow-hidden ${className}`}
    >
      {/* Image */}
      <div className="relative h-64 overflow-hidden">
        <Image
          src={coffee.image || "/placeholder.svg"}
          alt={`${coffee.name} coffee`}
          fill
          className="object-cover"
        />
      </div>

      {/* Content */}
      <div className="p-6">
        {/* Header */}
        <div className="mb-4 pb-4 border-b border-gray-100">
          <h3 className="text-2xl font-bold text-gray-900 mb-2">{coffee.name}</h3>
          <p className="text-gray-600 text-sm">{coffee.description}</p>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
          <div>
            <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">{t("coffeeCard.type")}</p>
            <p className="font-medium text-gray-900">{coffee.types.join(", ")}</p>
          </div>
          {coffee.grade && (
            <div>
              <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">{t("coffeeCard.grade")}</p>
              <p className="font-medium text-gray-900">{coffee.grade}</p>
            </div>
          )}
          <div>
            <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">{t("coffeeCard.altitude")}</p>
            <p className="font-medium text-gray-900">{coffee.altitude.min}-{coffee.altitude.max}m</p>
          </div>
          {coffee.processing && (
            <div>
              <p className="text-gray-500 text-xs uppercase tracking-wide mb-1">{t("coffeeCard.processing")}</p>
              <p className="font-medium text-gray-900">{coffee.processing}</p>
            </div>
          )}
        </div>

        {/* Flavor Profile Graph */}
        <div className="mb-6">
          <p className="text-xs uppercase tracking-wide text-gray-500 mb-4">{t("coffeeCard.flavorProfile")}</p>
          <div className="flex items-end justify-between gap-2 h-32 border-b border-l border-gray-200 pl-2 pb-2">
            {coffee.flavorProfiles.map((profile, index) => (
              <div key={profile.name} className="flex-1 flex flex-col items-center justify-end gap-2">
                <motion.div
                  initial={{ height: 0 }}
                  whileInView={{ height: `${profile.level}%` }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.8, delay: index * 0.1 }}
                  className="w-full bg-gray-900 relative group"
                  style={{ minHeight: '8px' }}
                >
                  {/* Tooltip on hover */}
                  <div className="absolute -top-8 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap">
                    {profile.level}%
                  </div>
                </motion.div>
                <p className="text-xs text-gray-600 capitalize text-center">{profile.name}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Expandable Details */}
        <div>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="w-full flex items-center justify-between text-sm py-2 text-gray-900 hover:text-gray-600 transition-colors"
          >
            <span className="font-medium">{t("coffeeCard.exportDetails")}</span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-300 ${isOpen ? "rotate-180" : ""}`}
            />
          </button>

          <motion.div
            initial={false}
            animate={{ height: isOpen ? "auto" : 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="pt-3 pb-2 text-sm text-gray-600 leading-relaxed">
              {coffee.details.map((detail, index) => (
                <p key={index}>{detail.description}</p>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
