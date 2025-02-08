"use client";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Coffee, Users, Leaf, DollarSign, BookOpen } from "lucide-react";
import { motion } from "framer-motion";

export default function CoreValues() {
  return (
    <Card className="w-full max-w-6xl mx-auto my-12 bg-slate-100/10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
      >
        <CardHeader>
          <motion.h3
            initial={{ opacity: 0, x: -50 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 1 }}
            className="text-3xl font-bold text-center text-primary"
          >
            Core Values
          </motion.h3>
        </CardHeader>

        <CardContent>
          <p className="text-center mb-6 text-lg text-muted-foreground">
            Eset coffee is dedicated to being the best supplier of quality
            Ethiopian coffee to the world sustainably and healthily.
          </p>

          <h2 className="text-xl font-semibold mb-4 text-center">
            We practice
          </h2>

          <motion.ul
            className="space-y-4"
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.5 }}
          >
            {[
              {
                icon: Users,
                text: "Reliable and meaningful relationship with buyers and farmers",
              },
              {
                icon: Coffee,
                text: "That there is a value for all types of coffee from speciality to commercial grade",
              },
              {
                icon: Leaf,
                text: "TRACEABILITY of our coffee is something we don't compromise",
              },
              {
                icon: DollarSign,
                text: "Fair price from farm to buyers and everybody in the middle",
              },
              {
                icon: BookOpen,
                text: "Commit and learn to best practices towards customers, innovations, community, environment and employees",
              },
            ].map((item, index) => (
              <motion.li
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: false }}
                transition={{ duration: 0.8, delay: index * 0.2 }}
                className="flex items-center space-x-3"
              >
                <item.icon size={24} className="text-green-600" />
                <span>{item.text}</span>
              </motion.li>
            ))}
          </motion.ul>
        </CardContent>
      </motion.div>
    </Card>
  );
}
