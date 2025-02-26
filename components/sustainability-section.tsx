"use client";
import React from "react";
import { Leaf, Users, Recycle, Coffee, Sun, Droplet } from "lucide-react";
import CountUp from "react-countup";
import { motion } from "framer-motion";

const number = [
  {
    icon: <Coffee className="text-brown-500" />,
    value: 5000,
    suffix: "+",
    label: "Farmers Supported",
  },
  {
    icon: <Leaf className="text-green-500" />,
    value: 10000,
    suffix: "",
    label: "Acres of Sustainable Farming",
  },
  {
    icon: <Recycle className="text-blue-500" />,
    value: 30,
    suffix: "%",
    label: "Reduction in Water Usage",
  },
];

const SustainabilitySection = () => {
  return (
    <section className="py-4 sm:py-36 bg-green-10 h-auto lg:mb-0 mb-40 items-center">
      <div className="container mx-auto px-4">
        <motion.h2
          className="text-3xl sm:text-5xl md:text-6xl lg:text-6xl xl:text-6xl font-bold text-center mb-12"
          style={{
            color: "green", // Green text on small screens
          }}
          initial="hidden"
          animate="visible"
          whileHover={{ scale: 1.02 }}
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: {
                staggerChildren: 0.1,
                delayChildren: 0.1,
                staggerDirection: -1,
              },
            },
          }}
        >
          <span className="hidden sm:inline"
                style={{
                  WebkitTextStroke: "4px green",
                  WebkitBackgroundClip: "text",
                  backgroundColor: "white",
                  WebkitTextFillColor: "transparent",
                }}
              >
            {Array.from("Sustainability & Ethical Practices").map(
              (char, index) => (
                <motion.span
                  key={index}
                  variants={{
                    hidden: { opacity: 0, y: 50 },
                    visible: { opacity: 1, y: 0 },
                  }}
                >
                  {char}
                </motion.span>
              )
            )}
          </span>
          <span className="sm:hidden">
          {Array.from("Sustainability & Ethical Practices").map(
              (char, index) => (
                <motion.span
                  key={index}
                  variants={{
                    hidden: { opacity: 0, y: 50 },
                    visible: { opacity: 1, y: 0 },
                  }}
                >
                  {char}
                </motion.span>
              )
            )}
              </span>
        </motion.h2>

        <div className="grid md:grid-cols-2 gap-8 justify-center items-start">
          <motion.div
            className="bg-white rounded-lg p-6 border-r-4 border-green-900 flex flex-col items-end justify-end"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.6 }}
          >
            <h3 className="text-xl font-semibold mb-4 flex items-center text-green-700">
              <Leaf className="mr-2" />
              Eco-Friendly Farming Methods
            </h3>
            <ul className="space-y-4">
              <li className="flex items-start">
                <Sun className="mr-2 text-yellow-500 flex-shrink-0" />
                <span>Solar-powered processing facilities</span>
              </li>
              <li className="flex items-start">
                <Droplet className="mr-2 text-blue-500 flex-shrink-0" />
                <span>Water-efficient irrigation systems</span>
              </li>
              <li className="flex items-start">
                <Recycle className="mr-2 text-green-500 flex-shrink-0" />
                <span>Composting and organic fertilizer use</span>
              </li>
            </ul>
          </motion.div>

          <motion.div
            className="bg-white rounded-lg p-6 border-l-4 border-green-900 "
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: false, amount: 0.2 }}
            transition={{ duration: 0.6, delay: 0.2 }}
          >
            <h3 className="text-xl font-semibold mb-4 flex items-center text-green-700">
              <Users className="mr-2" />
              Support for Coffee Farmers
            </h3>
            <ul className="space-y-4">
              <li className="flex items-start">
                <Coffee className="mr-2 text-brown-500 flex-shrink-0" />
                <span>Fair trade partnerships ensuring living wages</span>
              </li>
              <li className="flex items-start">
                <Users className="mr-2 text-indigo-500 flex-shrink-0" />
                <span>Community development programs</span>
              </li>
              <li className="flex items-start">
                <Leaf className="mr-2 text-green-500 flex-shrink-0" />
                <span>Training in sustainable farming practices</span>
              </li>
            </ul>
          </motion.div>
        </div>

        <div className="mt-24">
          <motion.div
            className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-8 text-center"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: false, amount: 0.2 }}
            variants={{ visible: { transition: { staggerChildren: 0.3 } } }}
          >
            {number.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20, scale: 0.8 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.8 }}
                whileHover={{
                  scale: 1.05,
                  rotate: 0.5,
                  borderColor: "#000",
                  borderWidth: 2,
                }}
                className="bg-white p-6 rounded-lg shadow-lg flex flex-col items-center justify-center"
                style={{ borderColor: "#18cc48", borderWidth: 1 }}
              >
                <div className="mb-4">{stat.icon}</div>
                <div className="text-4xl sm:text-6xl font-bold">
                  <CountUp
                    start={0}
                    end={stat.value}
                    duration={2}
                    separator=","
                    suffix={stat.suffix}
                    redraw={true}
                  >
                    {({ countUpRef, start }) => (
                      <motion.div
                        ref={countUpRef as React.LegacyRef<HTMLDivElement>}
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        onViewportEnter={start}
                      />
                    )}
                  </CountUp>
                </div>
                <div className="text-lg sm:text-xl text-slate-900 mt-2">
                  {stat.label}
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default SustainabilitySection;
