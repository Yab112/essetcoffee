"use client";

import { motion } from "framer-motion";
import { Coffee, Eye, Leaf, Lightbulb } from "lucide-react";

const coreValues = [
  {
    icon: Coffee,
    title: "Quality",
    description:
      "Committed to sourcing premium coffee beans through eco-friendly and ethical practices",
  },
  {
    icon: Eye,
    title: "Transparency",
    description:
      "Ensuring clear communication and honesty in every step of our coffee journey",
  },
  {
    icon: Leaf,
    title: "Sustainability",
    description:
      "Dedicated to environmentally responsible coffee production and packaging",
  },
  {
    icon: Lightbulb,
    title: "Innovation",
    description:
      "Continuously exploring new methods to enhance our coffee experience",
  },
];

export default function Component() {
  return (
    <section className="bg-[#0e4919] py-24 px-4 sm:px-6 lg:px-8 min-h-[60%] my-4">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center mb-12"
        >
            <motion.h2
            className="text-3xl sm:text-7xl font-extrabold text-[#fff]"
            initial={{ opacity: 0, scale: 0.5 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            >
            Our Core Values
            </motion.h2>
        </motion.div>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {coreValues.map((value, index) => {
             // Determine if it's the left or right side card
            return (
              <motion.div
                key={value.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false }}
                transition={{ duration: 0.8, delay: index * 0.2 }}
                whileHover={{scale: 1.05}}
                className="bg-[#FFF8E7] rounded-lg shadow-xl p-6 text-center group hover:scale-110 hover:shadow-2xl transform transition-all duration-300"
              >
                <motion.div
                  whileHover={{
                    scale: 1.1,
                    transition: { duration: 0.1 },
                  }}
                  whileTap={{ scale: 0.9 }}
                  className="inline-block p-3 rounded-full bg-[#C8A27A] text-[#4A3728] mb-4 hover:text-white group-hover:bg-green-600"
                >
                  <value.icon size={24} />
                </motion.div>
                <h3 className="text-xl font-semibold text-[#4A3728] mb-2">
                  {value.title}
                </h3>
                <p className="text-[#6F5E53] text-sm">{value.description}</p>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
