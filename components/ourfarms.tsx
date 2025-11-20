"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { MapPin, Users, Coffee } from "lucide-react";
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
        <div className="text-center max-w-4xl mx-auto mb-16">
          <h2 className="text-sm font-semibold text-green-600 tracking-widest uppercase mb-3">
            Where It All Begins
          </h2>
          <h3 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4">
            <span className="text-gray-900">Our Coffee</span>{" "}
            <span className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
              Farms
            </span>
          </h3>
          <div className="h-1 w-24 bg-gradient-to-r from-green-500 to-emerald-500 mx-auto rounded-full mb-6"></div>
          <p className="text-lg text-gray-600 leading-relaxed">
            Sustainable farming practices in Ethiopia&apos;s finest coffee-growing regions
          </p>
        </div>

        {/* Farms Grid */}
        <div className="grid gap-12 mt-8">
          {farms.map((farm, index) => (
            <div
              key={farm.id}
              className={`flex flex-col-reverse lg:flex-row ${
                index % 2 === 0 ? "lg:flex-row-reverse" : ""
              } items-center gap-8`}
            >
              {/* Image Section */}
              <div className="relative w-full lg:w-1/2">
                <div className="relative aspect-[16/9] rounded-lg overflow-hidden hover:scale-105 transition-transform">
                  <Image
                    src={selectedImage}
                    alt={`Main image of ${farm.name}`}
                    layout="responsive"
                    width={800}
                    height={600}
                    objectFit="cover"
                    className="transition-opacity duration-300"
                  />
                </div>
                <div className="flex justify-center flex-wrap gap-4 mt-4">
                  {farm.thumbnails.map((thumb, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImage(thumb)}
                      className="relative w-16 sm:w-20 h-16 sm:h-20 rounded-md overflow-hidden focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 hover:scale-110 transition-transform"
                    >
                      <Image
                        src={thumb}
                        alt={`Thumbnail ${index + 1} of ${farm.name}`}
                        layout="fill"
                        objectFit="cover"
                        className="transition-opacity duration-300"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Description Section */}
              <div className="w-full lg:w-1/2">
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
                      <div className="bg-white rounded-lg p-4 shadow-md flex items-center cursor-pointer hover:bg-gray-100 transition-colors duration-300 hover:text-green-400 hover:scale-105 transition-transform">
                        <MapPin className="w-6 h-6 mr-3 text-green-600" />
                        <div>
                          <h4 className="font-semibold text-sm text-gray-500 hover:font-italic hover:text-underline">
                            Location
                          </h4>
                          <p>{farm.location}</p>
                        </div>
                      </div>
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
                  <div className="bg-white rounded-lg p-4 shadow-md flex items-center hover:scale-105 transition-transform">
                    <Users className="w-6 h-6 mr-3 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-sm text-gray-500">
                        Employees
                      </h4>
                      <p>{farm.employees}</p>
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-md flex items-center hover:scale-105 transition-transform">
                    <Users className="w-6 h-6 mr-3 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-sm text-gray-500">
                        Altitude
                      </h4>
                      <p>{farm.altitude}</p>
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-md flex items-center hover:scale-105 transition-transform">
                    <Users className="w-6 h-6 mr-3 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-sm text-gray-500">
                        Farm Area
                      </h4>
                      <p>{farm.area}</p>
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-md flex items-center hover:scale-105 transition-transform">
                    <Coffee className="w-6 h-6 mr-3 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-sm text-gray-500">
                        Coffee Types
                      </h4>
                      <p>{farm.coffeeTypes.join(", ")}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
