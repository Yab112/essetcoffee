"use client";
import Link from "next/link";
import { Coffee, ArrowRight, Leaf, Award, Globe } from "lucide-react";
import { motion } from "framer-motion";
import { useLanguage } from "@/hooks/useLanguage";

export default function CoffeeTypes() {
  const { t } = useLanguage();
  return (
    <section className="w-full py-20 bg-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Bento Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 max-w-7xl mx-auto">
          {/* Main Card - Left */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-2 relative overflow-hidden rounded-3xl bg-gray-900 p-8 lg:p-12 flex flex-col justify-between min-h-[500px]"
          >
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-5">
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
                }}
              />
            </div>

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm border border-white/20 rounded-full px-4 py-2 mb-6">
                <Coffee className="w-4 h-4 text-white" />
                <span className="text-sm text-white font-medium">
                  Premium Collection
                </span>
              </div>

              <h2 className="text-4xl lg:text-5xl font-bold text-white mb-4 leading-tight">
                {t("coffeeTypes.exploreVarieties")}
              </h2>

              <p className="text-lg text-gray-300 mb-8 max-w-xl">
                {t("coffeeTypes.exploreDesc")}
              </p>

              <Link href="/product">
                <button className="inline-flex items-center gap-2 px-6 py-3 bg-white text-gray-900 font-semibold rounded-full hover:bg-gray-100 transition-all">
                  {t("coffeeTypes.viewAllProducts")}
                  <ArrowRight className="w-5 h-5" />
                </button>
              </Link>
            </div>

            {/* Bottom Stats */}
            <div className="relative z-10 grid grid-cols-3 gap-6 pt-8 border-t border-white/10">
              <div>
                <p className="text-3xl font-bold text-white">7+</p>
                <p className="text-sm text-gray-400">Varieties</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-white">Grade 1-5</p>
                <p className="text-sm text-gray-400">Quality Range</p>
              </div>
              <div>
                <p className="text-3xl font-bold text-white">100%</p>
                <p className="text-sm text-gray-400">Arabica</p>
              </div>
            </div>
          </motion.div>

          {/* Right Side - Stacked Cards */}
          <div className="flex flex-col gap-4">
            {/* Card 1 */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-green-50 to-emerald-50 p-6 border border-green-100 flex-1"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-none rounded-2xl">
                  <Award className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">
                    {t("coffeeTypesCard.specialtyGrade")}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {t("coffeeTypesCard.specialtyGradeDesc")}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Card 2 */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-50 to-sky-50 p-6 border border-blue-100 flex-1"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-none rounded-2xl">
                  <Globe className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">
                    {t("coffeeTypesCard.globalExport")}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {t("coffeeTypesCard.globalExportDesc")}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Card 3 */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-50 to-orange-50 p-6 border border-amber-100 flex-1"
            >
              <div className="flex items-start gap-4">
                <div className="p-3 bg-none rounded-2xl">
                  <Leaf className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">
                    {t("coffeeTypesCard.sustainable")}
                  </h3>
                  <p className="text-sm text-gray-600">
                    {t("coffeeTypesCard.sustainableDesc")}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
