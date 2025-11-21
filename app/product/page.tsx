"use client";
import { useState } from "react";
import CoffeeCard from "@/components/CoffeeCard";
import { motion } from "framer-motion";
import { useLanguage } from "@/hooks/useLanguage";
import {
  Coffee,
  Flower,
  BarChart,
  Wine,
  Apple,
  Gift,
  Trees,
  Zap,
  Award,
  Package,
  Globe,
  CheckCircle,
  TrendingUp,
  Leaf,
} from "lucide-react";
import { FaLemon } from "react-icons/fa";
import Image from "next/image";
import Script from "next/script";

const coffeeTypes = [
  {
    id: 1,
    name: "Yirgacheffe",
    description: "Delicate, floral, and tea-like with citrus notes.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg",
    altitude: { min: 1500, max: 2200 },
    types: ["Arabica"],
    grade: "Grade 1-2",
    processing: "Washed & Natural",
    flavorProfiles: [
      { name: "floral", level: 90, icon: Flower },
      { name: "citrus", level: 85, icon: Coffee },
    ],
    details: [
      {
        title: "Export Details",
        description:
          "Yirgacheffe coffee is known for its delicate and floral aroma, with notes that remind one of tea. It has a bright citrus acidity, making it a refreshing coffee choice. This coffee is usually grown at high altitudes, which contributes to its complex flavor profile. Yirgacheffe is best known for its light, nuanced flavors that highlight its Ethiopian origins. Available in specialty grade (Grade 1-2) with full traceability and international certifications.",
      },
    ],
  },
  {
    id: 2,
    name: "Sidamo",
    description: "Rich, full body with a complex sweet flavor.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg",
    altitude: { min: 1500, max: 2220 },
    types: ["Arabica"],
    grade: "Grade 1-3",
    processing: "Washed & Natural",
    flavorProfiles: [
      { name: "floral", level: 85, icon: Flower },
      { name: "citrus", level: 80, icon: Coffee },
    ],
    details: [
      {
        title: "Export Details",
        description:
          "Sidamo coffee is a full-bodied and flavorful coffee from Ethiopia, offering a complex sweetness with balanced acidity. Grown at higher altitudes, Sidamo beans tend to have fruity and floral notes, making it one of the more versatile and popular coffee varieties. It has a smooth mouthfeel and can be brewed into both light and darker roasts. Ideal for specialty and commercial markets worldwide.",
      },
    ],
  },
  {
    id: 3,
    name: "Harrar",
    description: "Bold, winey, and chocolatey with a strong aroma.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg",
    altitude: { min: 1400, max: 2100 },
    types: ["Arabica"],
    grade: "Grade 4-5",
    processing: "Natural (Dry)",
    flavorProfiles: [
      { name: "chocolate", level: 90, icon: BarChart },
      { name: "winey", level: 85, icon: Wine },
    ],
    details: [
      {
        title: "Export Details",
        description:
          "Harrar coffee is bold and robust, with an earthy, winey, and slightly chocolatey flavor profile. This coffee is typically grown in Ethiopia's highlands, where the unique terroir imparts rich, complex flavors. Harrar coffees often have a strong, exotic aroma and an aftertaste that lingers. Its full-bodied nature and distinctive notes make it a favorite for those who enjoy bold coffees. Perfect for espresso blends and dark roast lovers.",
      },
    ],
  },
  {
    id: 4,
    name: "Limu",
    description: "Fruity, floral, and balanced acidity.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg",
    altitude: { min: 1600, max: 1900 },
    types: ["Arabica"],
    grade: "Grade 2-3",
    processing: "Washed",
    flavorProfiles: [
      { name: "fruity", level: 85, icon: Apple },
      { name: "floral", level: 75, icon: Flower },
    ],
    details: [
      {
        title: "Export Details",
        description:
          "Limu coffee is known for its vibrant fruity flavor and balanced acidity, along with floral undertones. Grown at moderate altitudes in Ethiopia, it has a smooth and refreshing taste, often described as sweet and bright. Limu is ideal for those who enjoy coffee with a rich yet smooth texture, combining fruity sweetness and delicate floral notes. Excellent for filter coffee and light roasts.",
      },
    ],
  },
  {
    id: 5,
    name: "Guji",
    description: "Sweet, caramel-like, with floral and fruity notes.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg",
    altitude: { min: 1500, max: 2300 },
    types: ["Arabica"],
    grade: "Grade 1-2",
    processing: "Natural & Washed",
    flavorProfiles: [
      { name: "sweet", level: 90, icon: Coffee },
      { name: "caramel", level: 85, icon: Gift },
    ],
    details: [
      {
        title: "Export Details",
        description:
          "Guji coffee is famous for its sweet, caramel-like flavor with fruity and floral undertones. Grown in the southern region of Ethiopia, Guji beans have a smooth, full-bodied texture with vibrant acidity. It offers a unique flavor profile that combines the richness of caramel with the refreshing sweetness of fruit, making it an excellent choice for those who love complex, sweet coffees. Highly sought after in specialty coffee markets.",
      },
    ],
  },
  {
    id: 6,
    name: "Jimma",
    description: "Earthy, slightly bitter, and full-bodied.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg",
    altitude: { min: 1400, max: 2000 },
    types: ["Arabica"],
    grade: "Grade 4-5",
    processing: "Natural & Washed",
    flavorProfiles: [
      { name: "earthy", level: 80, icon: Trees },
      { name: "bold", level: 75, icon: Zap },
    ],
    details: [
      {
        title: "Export Details",
        description:
          "Jimma coffee is earthy, slightly bitter, and full-bodied, often with an intense aroma. It is typically grown at lower altitudes compared to other Ethiopian coffees, giving it a more grounded flavor. The bitterness balances the coffee's bold flavor, making it a great choice for people who enjoy a strong, full-bodied brew with earthy tones. Ideal for commercial blends and espresso.",
      },
    ],
  },
  {
    id: 7,
    name: "Bale Mountain",
    description: "Smooth, citrusy, and floral with bright acidity.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg",
    altitude: { min: 1700, max: 2400 },
    types: ["Arabica"],
    grade: "Grade 1-2",
    processing: "Washed",
    flavorProfiles: [
      { name: "citrus", level: 90, icon: FaLemon },
      { name: "floral", level: 85, icon: Flower },
    ],
    details: [
      {
        title: "Export Details",
        description:
          "Bale Mountain coffee is smooth, with bright citrusy acidity and floral notes. This coffee is grown in the Bale Mountains of Ethiopia, where the cool climate and high altitude contribute to its crisp and clean taste. Bale Mountain offers a refreshing and balanced cup that showcases the best of Ethiopian coffee with its unique citrus and floral flavors. Perfect for high-end specialty markets.",
      },
    ],
  },
];

interface ExportFeature {
  icon: React.ElementType;
  titleKey: string;
  descriptionKey: string;
}

const exportFeaturesData: ExportFeature[] = [
  {
    icon: Award,
    titleKey: "product.directSourcing",
    descriptionKey: "product.directSourcingDesc",
  },
  {
    icon: Package,
    titleKey: "product.qualityAssurance",
    descriptionKey: "product.qualityAssuranceDesc",
  },
  {
    icon: Globe,
    titleKey: "product.sustainablePractices",
    descriptionKey: "product.sustainablePracticesDesc",
  },
  {
    icon: CheckCircle,
    titleKey: "product.fullTraceability",
    descriptionKey: "product.fullTraceabilityDesc",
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
  },
};

export default function ProductsPage() {
  const [filter, setFilter] = useState("all");
  const { t } = useLanguage();

  // Structured data for products
  const productsJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "EssetCoffee Products",
    description:
      "Premium Ethiopian coffee varieties including Yirgacheffe, Sidamo, Harrar, Limu, Guji, Jimma, and Bale Mountain",
    url: "https://www.esetcoffee.com/product",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: coffeeTypes.map((coffee, index) => ({
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Product",
          name: coffee.name,
          description: coffee.description,
          category: "Coffee",
          brand: {
            "@type": "Brand",
            name: "EssetCoffee",
          },
          offers: {
            "@type": "Offer",
            availability: "https://schema.org/InStock",
            priceCurrency: "USD",
          },
        },
      })),
    },
  };

  const filteredCoffees =
    filter === "all"
      ? coffeeTypes
      : coffeeTypes.filter((coffee) =>
          filter === "specialty"
            ? coffee.grade.includes("1") || coffee.grade.includes("2")
            : coffee.grade.includes("4") || coffee.grade.includes("5")
        );

  return (
    <>
      <Script
        id="products-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productsJsonLd) }}
      />
      <div className="w-full">
        {/* Hero Section */}
        <section className="relative h-[60vh] flex items-center justify-center overflow-hidden">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354081/coffee_h24lye.jpg"
            alt="Ethiopian coffee"
            fill
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/60 to-black/40" />

          <div className="relative z-10 container mx-auto px-4 text-center text-white">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
            >
              <div className="inline-flex items-center gap-2 bg-green-600/20 backdrop-blur-md border border-green-500/30 rounded-full px-4 py-2 mb-6">
                <TrendingUp className="w-4 h-4 text-green-400" />
                <span className="text-sm font-medium text-green-100">
                  {t("product.badge")}
                </span>
              </div>

              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold mb-6">
                <span className="text-white">{t("product.title1")}</span>
                <br />
                <span className="bg-gradient-to-r from-green-400 to-emerald-400 bg-clip-text text-transparent">
                  {t("product.title2")}
                </span>
              </h1>

              <p className="text-xl text-gray-200 max-w-3xl mx-auto mb-8">
                {t("product.description")}
              </p>

              <div className="flex flex-wrap gap-4 justify-center">
                <button className="px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white font-semibold rounded-full shadow-lg hover:shadow-xl transform hover:scale-105 transition-all">
                  {t("product.requestQuote")}
                </button>
                <button className="px-8 py-3 bg-white/10 backdrop-blur-md border-2 border-white/30 text-white font-semibold rounded-full hover:bg-white/20 transition-all">
                  {t("product.downloadCatalog")}
                </button>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Introduction Section */}
        <section className="py-20 bg-white">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-4xl mx-auto text-center mb-16">
              <h2 className="text-sm font-semibold text-green-600 tracking-widest uppercase mb-3">
                {t("product.exportExcellence")}
              </h2>
              <h3 className="text-4xl font-bold mb-6 text-gray-900">
                {t("product.ethiopiasFinest")}
              </h3>
              <div className="h-1 w-24 bg-gradient-to-r from-green-500 to-emerald-500 mx-auto rounded-full mb-6"></div>
              <p className="text-lg text-gray-600 leading-relaxed mb-6">
                {t("product.introText")}{" "}
                <span className="font-semibold text-green-700">
                  {t("product.premiumExporter")}
                </span>
                {t("product.introTextCont")}
              </p>
            </div>

            {/* Export Features */}
            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16"
            >
              {exportFeaturesData.map((feature, index) => (
                <motion.div
                  key={index}
                  variants={itemVariants}
                  className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-2xl p-6 border border-green-200 hover:shadow-lg transition-all"
                >
                  <div className="bg-green-600 w-12 h-12 rounded-xl flex items-center justify-center mb-4">
                    <feature.icon className="w-6 h-6 text-white" />
                  </div>
                  <h4 className="text-lg font-bold text-gray-900 mb-2">
                    {t(feature.titleKey)}
                  </h4>
                  <p className="text-sm text-gray-600">
                    {t(feature.descriptionKey)}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Filter Section */}
        <section className="py-8 bg-gray-50 border-y border-gray-200">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap gap-4 justify-center items-center">
              <span className="text-gray-700 font-medium">
                {t("product.filterByGrade")}:
              </span>
              <button
                onClick={() => setFilter("all")}
                className={`px-6 py-2 rounded-full font-medium transition-all ${
                  filter === "all"
                    ? "bg-green-600 text-white shadow-md"
                    : "bg-white text-gray-700 hover:bg-gray-100"
                }`}
              >
                {t("product.filterAll")}
              </button>
              <button
                onClick={() => setFilter("specialty")}
                className={`px-6 py-2 rounded-full font-medium transition-all ${
                  filter === "specialty"
                    ? "bg-green-600 text-white shadow-md"
                    : "bg-white text-gray-700 hover:bg-gray-100"
                }`}
              >
                {t("product.filterSpecialty")}
              </button>
              <button
                onClick={() => setFilter("commercial")}
                className={`px-6 py-2 rounded-full font-medium transition-all ${
                  filter === "commercial"
                    ? "bg-green-600 text-white shadow-md"
                    : "bg-white text-gray-700 hover:bg-gray-100"
                }`}
              >
                {t("product.filterCommercial")}
              </button>
            </div>
          </div>
        </section>

        {/* Products Grid */}
        <section className="py-20 bg-gradient-to-b from-white to-gray-50">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
            >
              {filteredCoffees.map((coffee) => (
                <motion.div key={coffee.id} variants={itemVariants}>
                  <CoffeeCard coffee={coffee} />
                </motion.div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-gradient-to-br from-green-600 to-emerald-700 text-white">
          <div className="container mx-auto px-4 text-center">
            <Leaf className="w-16 h-16 mx-auto mb-6 text-green-200" />
            <h2 className="text-4xl font-bold mb-6">
              {t("product.readyToOrder")}
            </h2>
            <p className="text-xl text-green-100 max-w-2xl mx-auto mb-8">
              {t("product.readyToOrderDesc")}
            </p>
            <div className="flex flex-wrap gap-4 justify-center">
              <a
                href="/contact"
                className="px-8 py-4 bg-white text-green-700 font-semibold rounded-full shadow-lg hover:shadow-xl transform hover:scale-105 transition-all"
              >
                {t("product.requestQuote")}
              </a>
              <a
                href="/contact"
                className="px-8 py-4 bg-white/10 backdrop-blur-md border-2 border-white/30 text-white font-semibold rounded-full hover:bg-white/20 transition-all"
              >
                {t("header.scheduleMeeting")}
              </a>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
