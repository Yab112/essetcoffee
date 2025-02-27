"use client";

import { motion } from "framer-motion";
import { Coffee, Eye, Leaf, Lightbulb } from "lucide-react";

const coreValues = [
  {
    icon: Coffee,
    title: "Quality",
    description:
      "Committed to sourcing premium coffee beans through eco-friendly and ethical practices.",
  },
  {
    icon: Eye,
    title: "Transparency",
    description:
      "Ensuring clear communication and honesty in every step of our coffee journey.",
  },
  {
    icon: Leaf,
    title: "Sustainability",
    description:
      "Dedicated to environmentally responsible coffee production and packaging.",
  },
  {
    icon: Lightbulb,
    title: "Innovation",
    description:
      "Continuously exploring new methods to enhance our coffee experience.",
  },
];

export default function Component() {
  return (
    <section className="relative bg-gradient-to-br from-green-900 to-green-700 py-24 px-4 sm:px-6 lg:px-8 min-h-[60%] my-4 overflow-hidden">
      {/* Decorative Blurred Glow */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-[800px] h-[800px] bg-green-500 opacity-20 blur-3xl rounded-full"></div>
      </div>

      <div className="relative max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <motion.h2
            className="text-4xl sm:text-6xl font-extrabold text-white tracking-wide"
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
          >
            Our Core Values
          </motion.h2>
        </motion.div>

        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {coreValues.map((value, index) => (
            <motion.div
              key={value.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: false }}
              transition={{ duration: 0.8, delay: index * 0.2 }}
              whileHover={{ scale: 1.05 }}
              className="relative bg-white/90 backdrop-blur-md rounded-xl shadow-lg p-6 text-center group hover:scale-105 transform transition-all duration-300"
            >
              <motion.div
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className="inline-block p-4 rounded-full bg-green-600 text-white mb-4 shadow-lg transition-all duration-300 group-hover:bg-green-700"
              >
                <value.icon size={30} />
              </motion.div>
              <h3 className="text-2xl font-semibold text-gray-800 mb-3">
                {value.title}
              </h3>
              <p className="text-gray-600 text-sm">{value.description}</p>
              {/* Fancy Glow Effect */}
              <div className="absolute inset-0 rounded-xl bg-green-400 opacity-10 blur-3xl transition-all duration-500 group-hover:opacity-30"></div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
