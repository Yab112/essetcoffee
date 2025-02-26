"use client";
import { motion } from "framer-motion";
import CoffeeCard from "@/components/CoffeeCard";
import {
  Coffee,
  Flower,
  BarChart,
  Wine,
  Apple,
  Gift,
  Trees,
  Zap,
} from "lucide-react";
import { FaLemon } from "react-icons/fa";

const coffeeTypes = [
  {
    id: 1,
    name: "Yirgacheffe",
    description: "Delicate, floral, and tea-like with citrus notes.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg?height=200&width=200",
    altitude: { min: 1500, max: 2200 },
    types: ["Arabica"],
    flavorProfiles: [
      { name: "floral", level: 3, icon: Flower },
      { name: "citrus", level: 2, icon: Coffee },
    ],
    details: [
      {
        title: "Details",
        description:
          "Yirgacheffe coffee is known for its delicate and floral aroma, with notes that remind one of tea. It has a bright citrus acidity, making it a refreshing coffee choice. This coffee is usually grown at high altitudes, which contributes to its complex flavor profile. Yirgacheffe is best known for its light, nuanced flavors that highlight its Ethiopian origins.",
      },
    ],
  },
  {
    id: 2,
    name: "Sidamo",
    description: "Rich, full body with a complex sweet flavor.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg?height=200&width=200",
    altitude: { min: 1500, max: 2220 },
    types: ["Arabica"],
    flavorProfiles: [
      { name: "floral", level: 4, icon: Flower },
      { name: "citrus", level: 3, icon: Coffee },
    ],
    details: [
      {
        title: "Details",
        description:
          "Sidamo coffee is a full-bodied and flavorful coffee from Ethiopia, offering a complex sweetness with balanced acidity. Grown at higher altitudes, Sidamo beans tend to have fruity and floral notes, making it one of the more versatile and popular coffee varieties. It has a smooth mouthfeel and can be brewed into both light and darker roasts.",
      },
    ],
  },
  {
    id: 3,
    name: "Harrar",
    description: "Bold, winey, and chocolatey with a strong aroma.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg?height=200&width=200",
    altitude: { min: 1400, max: 2100 },
    types: ["Arabica"],
    flavorProfiles: [
      { name: "chocolate", level: 4, icon: BarChart },
      { name: "winey", level: 3, icon: Wine },
    ],
    details: [
      {
        title: "Details",
        description:
          "Harrar coffee is bold and robust, with an earthy, winey, and slightly chocolatey flavor profile. This coffee is typically grown in Ethiopia's highlands, where the unique terroir imparts rich, complex flavors. Harrar coffees often have a strong, exotic aroma and an aftertaste that lingers. Its full-bodied nature and distinctive notes make it a favorite for those who enjoy bold coffees.",
      },
    ],
  },
  {
    id: 4,
    name: "Limu",
    description: "Fruity, floral, and balanced acidity.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg?height=200&width=200",
    altitude: { min: 1600, max: 1900 },
    types: ["Arabica"],
    flavorProfiles: [
      { name: "fruity", level: 3, icon: Apple },
      { name: "floral", level: 2, icon: Flower },
    ],
    details: [
      {
        title: "Details",
        description:
          "Limu coffee is known for its vibrant fruity flavor and balanced acidity, along with floral undertones. Grown at moderate altitudes in Ethiopia, it has a smooth and refreshing taste, often described as sweet and bright. Limu is ideal for those who enjoy coffee with a rich yet smooth texture, combining fruity sweetness and delicate floral notes.",
      },
    ],
  },
  {
    id: 5,
    name: "Guji",
    description: "Sweet, caramel-like, with floral and fruity notes.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg?height=200&width=200",
    altitude: { min: 1500, max: 2300 },
    types: ["Arabica"],
    flavorProfiles: [
      { name: "sweet", level: 4, icon: Coffee },
      { name: "caramel", level: 3, icon: Gift },
    ],
    details: [
      {
        title: "Details",
        description:
          "Guji coffee is famous for its sweet, caramel-like flavor with fruity and floral undertones. Grown in the southern region of Ethiopia, Guji beans have a smooth, full-bodied texture with vibrant acidity. It offers a unique flavor profile that combines the richness of caramel with the refreshing sweetness of fruit, making it an excellent choice for those who love complex, sweet coffees",
      },
    ],
  },
  {
    id: 6,
    name: "Jimma (Djimmah)",
    description: "Earthy, slightly bitter, and full-bodied.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg?height=200&width=200",
    altitude: { min: 1400, max: 2000 },
    types: ["Arabica"],
    flavorProfiles: [
      { name: "earthy", level: 3, icon: Trees },
      { name: "bold", level: 2, icon: Zap },
    ],
    details: [
      {
        title: "Details",
        description:
          "Jimma coffee is earthy, slightly bitter, and full-bodied, often with an intense aroma. It is typically grown at lower altitudes compared to other Ethiopian coffees, giving it a more grounded flavor. The bitterness balances the coffee’s bold flavor, making it a great choice for people who enjoy a strong, full-bodied brew with earthy tones.e",
      },
    ],
  },
  {
    id: 7,
    name: "Bale Mountain",
    description: "Smooth, citrusy, and floral with bright acidity.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg?height=200&width=200",
    altitude: { min: 1700, max: 2400 },
    types: ["Arabica"],
    flavorProfiles: [
      { name: "citrus", level: 4, icon: FaLemon },
      { name: "floral", level: 3, icon: Flower },
    ],
    details: [
      {
        title: "Details",
        description:
          "Bale Mountain coffee is smooth, with bright citrusy acidity and floral notes. This coffee is grown in the Bale Mountains of Ethiopia, where the cool climate and high altitude contribute to its crisp and clean taste. Bale Mountain offers a refreshing and balanced cup that showcases the best of Ethiopian coffee with its unique citrus and floral flavors.",
      },
    ],
  },
];

export default function Component() {
  return (
    <div className="w-auto mx-auto  py-32">
      <section className="mb-12">
        <h2
          className="border border-green-400 text-3xl hidden sm:block  sm:text-8xl lg:text-8xl xl:text:9xl mb-6 text-center bg-green-500 p-12 font-bold text-white"
          style={{
            backgroundImage:
              "url('https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354081/coffee_h24lye.jpg?height=1080&width=1920')",
            WebkitTextStroke: "4px green",
            backgroundColor: "white",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
          }}
        >
          Products We Export
        </h2>
        <h2
          className="border border-green-400 text-3xl sm:hidden   sm:text-8xl lg:text-8xl xl:text:9xl mb-6 text-center bg-green-500 p-12 font-bold text-white"
        >
          Products We Export
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-3 gap-2 px-12 lg:px-24">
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
