"use client";
import React from "react";
import { Leaf, Users, Recycle, Coffee, Sun, Droplet, Award, TrendingUp, Heart } from "lucide-react";
import CountUp from "react-countup";
import { motion } from "framer-motion";

const stats = [
  {
    icon: Coffee,
    value: 5000,
    suffix: "+",
    label: "Farmers Supported",
    color: "bg-amber-600",
  },
  {
    icon: Leaf,
    value: 10000,
    suffix: "",
    label: "Acres of Sustainable Farming",
    color: "bg-green-600",
  },
  {
    icon: Droplet,
    value: 30,
    suffix: "%",
    label: "Reduction in Water Usage",
    color: "bg-blue-600",
  },
  {
    icon: Award,
    value: 15,
    suffix: "+",
    label: "International Certifications",
    color: "bg-purple-600",
  },
];

const practices = [
  {
    title: "Eco-Friendly Farming",
    icon: Leaf,
    color: "bg-green-600",
    items: [
      { icon: Sun, text: "100% solar-powered processing facilities", color: "text-yellow-600" },
      { icon: Droplet, text: "Advanced water-efficient irrigation systems", color: "text-blue-600" },
      { icon: Recycle, text: "Zero-waste composting and organic fertilizers", color: "text-green-600" },
    ],
  },
  {
    title: "Farmer Support",
    icon: Users,
    color: "bg-blue-600",
    items: [
      { icon: Coffee, text: "Fair trade partnerships with guaranteed living wages", color: "text-amber-600" },
      { icon: Heart, text: "Community development and healthcare programs", color: "text-red-600" },
      { icon: TrendingUp, text: "Training in modern sustainable farming techniques", color: "text-green-600" },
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
            Our Commitment
          </h2>
          <h3 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4">
            <span className="text-gray-900">Sustainability &</span>{" "}
            <span className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
              Ethical Practices
            </span>
          </h3>
          <div className="h-1 w-24 bg-gradient-to-r from-green-500 to-emerald-500 mx-auto rounded-full mb-6"></div>
          <p className="text-lg text-gray-600 leading-relaxed">
            Building a sustainable future through responsible farming, fair trade, and environmental stewardship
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
                    <practice.icon className="w-7 h-7 text-white" strokeWidth={2.5} />
                  </div>
                  <h4 className="text-2xl font-bold text-gray-900">
                    {practice.title}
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
                        <item.icon className={`w-5 h-5 ${item.color}`} strokeWidth={2} />
                      </div>
                      <p className="text-gray-700 leading-relaxed">
                        {item.text}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Bottom Accent */}
                <div className={`h-1 ${practice.color} mt-6 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left rounded-full`}></div>
              </div>
            </motion.div>
          ))}
        </motion.div>

        {/* Stats Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <h4 className="text-3xl font-bold text-center mb-10 text-gray-900">
            Our Impact in Numbers
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {stats.map((stat, index) => (
              <motion.div
                key={index}
                initial={{ scale: 0.9, opacity: 0 }}
                whileInView={{ scale: 1, opacity: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                whileHover={{ y: -8, scale: 1.05 }}
                className="bg-white rounded-2xl   hover:shadow-2xl transition-all duration-300 p-6 border border-gray-200 group"
              >
                {/* Icon */}
                <div className="flex justify-center mb-4">
                  <div className={`p-4 rounded-xl ${stat.color} bg-none  `}>
                    <stat.icon className="w-8 h-8 text-white" strokeWidth={2.5} />
                  </div>
                </div>

                {/* Counter */}
                <div className="text-center">
                  <div className="text-5xl font-bold text-gray-900 mb-2">
                    <CountUp
                      start={0}
                      end={stat.value}
                      duration={2.5}
                      separator=","
                      suffix={stat.suffix}
                      redraw={true}
                    >
                      {({ countUpRef, start }) => {
                        const ref = countUpRef as React.LegacyRef<HTMLSpanElement>;
                        if (typeof window !== 'undefined') {
                          start();
                        }
                        return <span ref={ref} />;
                      }}
                    </CountUp>
                  </div>
                  <p className="text-sm font-medium text-gray-600">
                    {stat.label}
                  </p>
                </div>

                {/* Bottom Accent */}
                <div className={`h-1 ${stat.color} mt-4 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-center rounded-full`}></div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Bottom CTA */}
        
      </div>
    </section>
  );
};

export default SustainabilitySection;
