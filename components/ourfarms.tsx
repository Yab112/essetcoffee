"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { MapPin, Users, Coffee } from "lucide-react";
import { FaTractor } from "react-icons/fa6";
import { motion } from "framer-motion"; // Import motion from framer-motion
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface FarmInfo {
  id: number;
  name: string;
  location: string;
  employees: number;
  coffeeTypes: string[];
  description: string;
  mainImage: string;
  thumbnails: string[];
  altitude: string;
  area: string;
  annualProduction: string;
}

const farms: FarmInfo[] = [
  {
    id: 1,
    name: "sidamo bensa",
    location: "sidamo bensa, Ethiopia",
    employees: 120,
    coffeeTypes: ["sidamo"],
    description:
      "Nestled in the volcanic regions of Antigua, Finca El Paraíso has been producing exceptional coffee for over a century. The farm's rich soil and ideal microclimate contribute to the unique flavor profile of its beans.",
    mainImage:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365042/farm_8_ewws6f.jpg?height=100&width=100",
    thumbnails: [
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365042/farm_8_ewws6f.jpg?height=100&width=100",
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365042/farm_7_vtat8p.jpg?height=100&width=100",
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375935/on_farm_1_d8r2sp.webp?height=100&width=100",
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365041/farm_4_me4m90.jpg?height=100&width=100",
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365041/farm_5_juyakn.jpg?height=100&width=100",
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363429/DJI_0657_vbl1rd.jpg?height=100&width=100",
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365041/farm_4_me4m90.jpg?height=100&width=100",
    ],
    altitude: "1,500 - 1,700 meters",
    area: "150 hectares",
    annualProduction: "80,000 kg",
  },
];

export default function CoffeeFarms() {
  const [selectedImage, setSelectedImage] = useState<string>(
    farms[0].mainImage
  );
  const thumbnails = farms[0].thumbnails;

  useEffect(() => {
    const interval = setInterval(() => {
      const randomIndex = Math.floor(Math.random() * thumbnails.length);
      setSelectedImage(thumbnails[randomIndex]);
    }, 3000);

    return () => clearInterval(interval);
  }, [thumbnails]);

  return (
    <section className="py-16 bg-stone-100">
      <div className="container mx-auto px-4">
        {/* Header */}
        <motion.div
          className="flex flex-col md:flex-row items-center justify-center md:space-x-6 text-center"
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <FaTractor className="text-5xl md:text-9xl text-green-600 animate-bounce transform hover:scale-110 mb-4 md:mb-0" />
          <h2 className="text-4xl md:text-4xl font-bold border-b-4 border-green-600 text-green-500">
            Our Coffee Farm
          </h2>
        </motion.div>

        {/* Farms Grid */}
        <div className="grid gap-12 mt-8">
          {farms.map((farm, index) => (
            <motion.div
              key={farm.id}
              className={`flex flex-col-reverse lg:flex-row ${
                index % 2 === 0 ? "lg:flex-row-reverse" : ""
              } items-center gap-8`}
              initial={{ opacity: 0, x: -2 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: false }}
              transition={{ duration: 0.6 }}
            >
              {/* Image Section */}
              <div className="relative w-full lg:w-1/2">
                <motion.div
                  className="relative aspect-[16/9] rounded-lg overflow-hidden "
                  initial={{ opacity: 0, y: 50 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  whileHover={{ scale: 1.05 }}
                  transition={{ duration: 0.8 }}
                >
                  <Image
                    src={selectedImage}
                    alt={`Main image of ${farm.name}`}
                    layout="responsive"
                    width={800}
                    height={600}
                    objectFit="cover"
                    className="transition-opacity duration-300"
                  />
                </motion.div>
                <motion.div
                  className="flex justify-center flex-wrap gap-4 mt-4"
                  initial="hidden"
                  animate="visible"
                  variants={{
                    visible: { transition: { staggerChildren: 0.2 } }, // Delay each item by 0.2s
                    hidden: {},
                  }}
                >
                  {farm.thumbnails.map((thumb, index) => (
                    <motion.button
                      key={index}
                      onClick={() => setSelectedImage(thumb)}
                      className="relative w-16 sm:w-20 h-16 sm:h-20 rounded-md overflow-hidden focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      whileHover={{ scale: 3,zIndex: 10, rotate: 360, borderRadius: "50%", boxShadow: "0 0 0 4px rgba(0, 255, 0, 0.7)" }}
                      viewport={{ once: false }}
                      transition={{ duration: 0.8, delay: index * 0.2 }} 
                      
                    >
                      <Image
                        src={thumb}
                        alt={`Thumbnail ${index + 1} of ${farm.name}`}
                        layout="fill"
                        objectFit="cover"
                        className="transition-opacity duration-300"
                      />
                    </motion.button>
                  ))}
                </motion.div>
              </div>

              {/* Description Section */}
              <motion.div
                className="w-full lg:w-1/2"
                initial={{ opacity: 0, y: -50 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
              >
                <h3 className="text-xl md:text-3xl font-semibold mb-4">
                  {farm.name}
                </h3>
                <p className="text-gray-600 mb-6 border-l-4 border-green-500 pl-4">
                  {farm.description}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {/* Location */}
                  <Dialog>
                    <DialogTrigger>
                      <motion.div
                        className="bg-white rounded-lg p-4 shadow-md flex items-center cursor-pointer hover:bg-gray-100 transition-colors duration-300 hover:text-green-400"
                        whileHover={{ scale: 1.01,transformBox: "fill-box", transformOrigin: "center", rotate: [0, 0, -5, 0] }}
                      >
                        <MapPin className="w-6 h-6 mr-3 text-green-600" />
                        <div>
                          <h4 className="font-semibold text-sm text-gray-500 hover:font-italic hover:text-underline">
                            Location
                          </h4>
                          <p>{farm.location}</p>
                        </div>
                      </motion.div>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Farm Location</DialogTitle>
                        <DialogDescription>
                          <p className="mb-4 text-gray-700 font-medium">
                            {farm.location}
                          </p>
                          <iframe
                            src="https://www.google.com/maps/embed?pb=!1m17!1m12!1m3!1d4843.493159291527!2d38.835081700002725!3d6.5157678052575765!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m2!1m1!2zNsKwMzAnNTYuOCJOIDM4wrA1MCcwNi4zIkU!5e1!3m2!1sen!2set!4v1738580467511!5m2!1sen!2set"
                            width="400"
                            height="450"
                            style={{ border: 0 }}
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                          ></iframe>
                        </DialogDescription>
                      </DialogHeader>
                    </DialogContent>
                  </Dialog>

                  {/* Other Details */}
                  <motion.div
                    className="bg-white rounded-lg p-4 shadow-md flex items-center"
                    whileInView={{ opacity: 1 }}
                     whileHover={{ scale: 1.01,transformBox: "fill-box", transformOrigin: "center", boxShadow: "0 0 0 4px rgba(0, 255, 0, 0.7)" }}
                    transition={{ duration: 0.8 }}
                  >
                    <Users className="w-6 h-6 mr-3 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-sm text-gray-500">
                        Employees
                      </h4>
                      <p>{farm.employees}</p>
                    </div>
                  </motion.div>
                  <motion.div
                    className="bg-white rounded-lg p-4 shadow-md flex items-center"
                    whileInView={{ opacity: 1 }}
                     whileHover={{ scale: 1.01,transformBox: "fill-box", transformOrigin: "center", rotate: [0, 0, -5, 0] }}
                    transition={{ duration: 0.8 }}
                  >
                    <Users className="w-6 h-6 mr-3 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-sm text-gray-500">
                        Altitude
                      </h4>
                      <p>{farm.altitude}</p>
                    </div>
                  </motion.div>
                  <motion.div
                    className="bg-white rounded-lg p-4 shadow-md flex items-center"
                    whileInView={{ opacity: 1 }}
                     whileHover={{ scale: 1.01,transformBox: "fill-box", transformOrigin: "center", rotate: [0, 0, -5, 0] }}
                    transition={{ duration: 0.8 }}
                  >
                    <Users className="w-6 h-6 mr-3 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-sm text-gray-500">
                        Farm Area
                      </h4>
                      <p>{farm.area}</p>
                    </div>
                  </motion.div>
                  <motion.div
                    className="bg-white rounded-lg p-4 shadow-md flex items-center"
                    whileInView={{ opacity: 1 }}
                    whileHover={{ scale: 1.01,transformBox: "fill-box", transformOrigin: "center", rotate: [0, 0, -5, 0] }} 
                    transition={{ duration: 0.8,delay: 0.4 }}
                  >
                    <Coffee className="w-6 h-6 mr-3 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-sm text-gray-500">
                        Coffee Types
                      </h4>
                      <p>{farm.coffeeTypes.join(", ")}</p>
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
