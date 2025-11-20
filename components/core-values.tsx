"use client";
import { Card, CardContent } from "@/components/ui/card";
import { Coffee, Users, Leaf, DollarSign, BookOpen, Target } from "lucide-react";
import { motion } from "framer-motion";

const practices = [
  {
    icon: Users,
    title: "Meaningful Partnerships",
    text: "Building reliable and meaningful relationships with buyers and farmers through trust, transparency, and mutual respect.",
    color: "bg-blue-600",
  },
  {
    icon: Coffee,
    title: "Value Every Grade",
    text: "Recognizing the inherent value in all coffee types, from specialty to commercial grade, ensuring fair market opportunities.",
    color: "bg-amber-600",
  },
  {
    icon: Leaf,
    title: "Uncompromised Traceability",
    text: "Complete transparency and traceability of our coffee from farm to cup - a cornerstone principle we never compromise on.",
    color: "bg-green-600",
  },
  {
    icon: DollarSign,
    title: "Fair Pricing",
    text: "Ensuring equitable pricing throughout the value chain - from farmers to buyers and everyone in between.",
    color: "bg-purple-600",
  },
  {
    icon: BookOpen,
    title: "Continuous Learning",
    text: "Committed to best practices and innovation in serving customers, supporting communities, protecting the environment, and empowering employees.",
    color: "bg-indigo-600",
  },
  {
    icon: Target,
    title: "Quality Excellence",
    text: "Maintaining the highest standards in sourcing, processing, and delivering premium Ethiopian coffee to global markets.",
    color: "bg-rose-600",
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
    },
  },
};

const itemVariants = {
  hidden: { x: -20, opacity: 0 },
  visible: {
    x: 0,
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 100,
    },
  },
};

export default function CoreValues() {
  return (
    <div className="w-full max-w-7xl mx-auto my-16 px-4">
      <Card className="bg-gradient-to-br from-white via-green-50/30 to-white border-green-100 shadow-xl overflow-hidden">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-green-600 to-emerald-600 px-8 py-12 text-white relative overflow-hidden">
          {/* Decorative Elements */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full blur-2xl"></div>

          <div className="relative">
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center"
            >
              <h2 className="text-sm font-semibold tracking-widest uppercase mb-3 text-green-100">
                Our Foundation
              </h2>
              <h3 className="text-4xl md:text-5xl font-bold mb-4">
                Core Values & Practices
              </h3>
              <div className="h-1 w-24 bg-white/50 mx-auto rounded-full mb-6"></div>
              <p className="text-lg md:text-xl text-green-50 max-w-3xl mx-auto leading-relaxed">
                EssetCoffee is dedicated to being the world&apos;s premier supplier of quality Ethiopian coffee,
                delivered sustainably and ethically.
              </p>
            </motion.div>
          </div>
        </div>

        <CardContent className="px-6 md:px-10 py-12">
          {/* Practices Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="mb-10"
          >
            <h4 className="text-2xl md:text-3xl font-bold text-center mb-8 text-gray-800">
              How We Practice Excellence
            </h4>
          </motion.div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: "-50px" }}
            className="grid grid-cols-1 md:grid-cols-2 gap-6"
          >
            {practices.map((item, index) => (
              <motion.div
                key={index}
                variants={itemVariants}
                whileHover={{ scale: 1.02 }}
                className="group"
              >
                <div className="relative h-full bg-white rounded-2xl border border-gray-200 p-6 shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden">
                  <div className="relative flex items-start gap-4">
                    {/* Icon */}
                    <div className={`flex-shrink-0 p-3 rounded-xl ${item.color} shadow-lg transform transition-transform duration-300 group-hover:scale-110`}>
                      <item.icon className="w-6 h-6 text-white" strokeWidth={2.5} />
                    </div>

                    {/* Content */}
                    <div className="flex-1">
                      <h5 className="text-lg font-bold text-gray-900 mb-2">
                        {item.title}
                      </h5>
                      <p className="text-sm text-gray-600 leading-relaxed">
                        {item.text}
                      </p>
                    </div>
                  </div>

                  {/* Bottom Accent Line */}
                  <div className={`absolute bottom-0 left-0 right-0 h-1 ${item.color} transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left`}></div>
                </div>
              </motion.div>
            ))}
          </motion.div>

          {/* Bottom Statement */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-12 text-center"
          >
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl p-8 border border-green-100">
              <p className="text-lg md:text-xl text-gray-700 leading-relaxed max-w-4xl mx-auto">
                <span className="font-bold text-green-700">Our commitment:</span> From the Ethiopian highlands
                to your cup, we ensure every bean tells a story of quality, sustainability, and social responsibility.
              </p>
            </div>
          </motion.div>
        </CardContent>
      </Card>
    </div>
  );
}
