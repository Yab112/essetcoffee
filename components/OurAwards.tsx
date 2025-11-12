"use client";

import { motion } from "framer-motion";
import Image from "next/image";

interface AwardType {
  id: number;
  title: string;
  year: number;
  description: string;
  longDescription: string;
  image: string;
}

const awards: AwardType[] = [
  {
    id: 1,
    title: "London Coffee Exhibition",
    year: 2022,
    description:
      "Eset Coffee proudly participated in the first-ever Ethiopian coffee exhibition in London.",
    longDescription:
      "Eset Coffee was honored to be part of the first-ever Ethiopian Coffee Exhibition held on December 17, 2022, in London. This remarkable event was organized in partnership with the Ethiopian Embassy and Ethiocoffee. It showcased the rich heritage and exceptional quality of Ethiopian coffee, offering visitors a unique experience to explore its diverse flavor profiles.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734465182/e75fcf84-b79c-4d83-8d77-02d8e0bb2b15_2-2880w_r0kxib.jpg",
  },
  {
    id: 2,
    title: "Dubai Coffee Exhibition",
    year: 2023,
    description:
      "Eset Coffee delighted to participate in one of the most vibrant coffee exhibitions in the Middle East.",
    longDescription:
      "From January 11-13, 2023, Eset Coffee was delighted to showcase Ethiopian coffee at one of the Middle East's most vibrant coffee exhibitions in Dubai. This event brought together coffee enthusiasts, global buyers, and industry leaders. Eset Coffee proudly presented Ethiopia's finest coffee varieties, including Yirgacheffe, Sidamo, and Harrar.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734465819/IMG-20230111-WA0025-2880w_dd9spf.jpg",
  },
];

export default function Awards() {
  return (
    <section className="relative py-24 bg-green-50/30">
      {/* Background with overlay */}
      <div className="absolute inset-0 bg-[url('/coffee-texture.png')] bg-cover bg-center opacity-10"></div>

      <div className="container mx-auto px-6 lg:px-8 relative z-10">
        {/* Title */}
        <h2
          className="text-4xl sm:text-7xl font-bold text-center mb-12 p-3 rounded-md bg-gradient-to-r from-green-500 to-green-700 text-transparent bg-clip-text"
          style={{ WebkitTextStroke: "1px green" }}
        >
          Activities
        </h2>

        {/* Awards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
          {awards.map((award) => (
            <motion.div
              key={award.id}
              className="bg-white rounded-xl shadow-lg overflow-hidden transition-all duration-300 border border-green-300"
              initial={{ scale: 0.8, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.4 }}
              whileHover={{ scale: 1.02, rotate: 1 }}
            >
              {/* Image with Overlay */}
              <motion.div
                className="relative w-full h-96 overflow-hidden"
                whileHover={{
                  scale: 1.05,
                  transition: { duration: 0.3 },
                }}
              >
                <Image
                  src={award.image}
                  alt={award.title}
                  fill
                  className="object-cover brightness-90 hover:brightness-100 transition-all duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent"></div>
              </motion.div>

              {/* Content */}
              <div className="p-6">
                <h3 className="text-2xl font-semibold mb-2 text-green-500">
                  {award.title}
                </h3>
                <motion.p
                  className="text-gray-500 mb-2 italic"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  Year: {award.year}
                </motion.p>
                <motion.p
                  className="text-gray-700 mb-4"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.1 }}
                >
                  {award.description}
                </motion.p>
                <motion.p
                  className="text-gray-600 leading-relaxed"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.2 }}
                >
                  {award.longDescription}
                </motion.p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Decorative Curved Divider */}
      <div className="absolute bottom-0 left-0 w-full">
        <svg viewBox="0 0 1440 320" className="w-full text-green-200">
          <path
            fill="currentColor"
            fillOpacity="1"
            d="M0,160L48,154.7C96,149,192,139,288,154.7C384,171,480,213,576,202.7C672,192,768,128,864,133.3C960,139,1056,213,1152,224C1248,235,1344,181,1392,154.7L1440,128V320H0Z"
          ></path>
        </svg>
      </div>
    </section>
  );
}
