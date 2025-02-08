"use client";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import CoffeeCard from "@/components/CoffeeCard";
import { Coffee, Flower } from "lucide-react";

interface CoffeeProduct {
  id: number;
  name: string;
  roast: "roasted" | "unroasted";
  image: string;
  description: string;
}

const coffeeTypes = [
  {
    id: 1,
    name: "Yirgacheffe",
    description: "Delicate, floral, and tea-like with citrus notes.",
    image: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg?height=200&width=200",
    altitude: { min: 1500, max: 2200 },
    types: ["Arabica"],
    flavorProfiles: [
      { name: "floral", level: 3, icon: Flower },
      { name: "citrus", level: 2, icon: Coffee },
    ],
    details: [{ title: "Details", description: "Some details about the coffee" }],
  },
  {
    id: 2,
    name: "Sidamo",
    description: "Rich, full body with a complex sweet flavor.",
    image: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg?height=200&width=200",
    altitude: { min: 1500, max: 2220 },
    types: ["Arabica"],
    flavorProfiles: [
      { name: "floral", level: 4, icon: Flower },
      { name: "citrus", level: 3, icon: Coffee },
    ],
    details: [{ title: "Details", description: "Some details about the coffee" }],
  },
];

export default function Component() {
  return (
    <div className="w-full max-w-8xl mx-auto px-4 py-32">
      <section className="mb-12">
        <h2 className="text-2xl font-bold mb-6 text-center">Products We Export</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {coffeeTypes.map((coffee) => (
            <motion.div
              key={coffee.id}
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <CoffeeCard coffee={coffee} />
            </motion.div>
          ))}
        </div>
      </section>
    </div>
  );
}
