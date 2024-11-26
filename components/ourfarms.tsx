'use client'

import { useState } from 'react'
import Image from 'next/image'
import { MapPin, Users, Coffee, TreeDeciduous, Ruler, Scale } from 'lucide-react'
import { FaTractor } from "react-icons/fa6";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"

interface FarmInfo {
  id: number
  name: string
  location: string
  employees: number
  coffeeTypes: string[]
  description: string
  mainImage: string
  thumbnails: string[]
  altitude: string
  area: string
  annualProduction: string
}

const farms: FarmInfo[] = [
  {
    id: 1,
    name: "Finca El Paraíso",
    location: "Antigua, Guatemala",
    employees: 120,
    coffeeTypes: ["Bourbon", "Caturra", "Catuai"],
    description: "Nestled in the volcanic regions of Antigua, Finca El Paraíso has been producing exceptional coffee for over a century. The farm's rich soil and ideal microclimate contribute to the unique flavor profile of its beans.",
    mainImage: "/farm_1.jpg?height=100&width=100",
    thumbnails: [
      "/farm_1.jpg?height=100&width=100",
      "/farm_2.jpg?height=100&width=100",
      "/farm_3.jpg?height=100&width=100",
      "/hand_with_row_coffee.jpg?height=100&width=100",
      "/hand_with_row_coffee.jpg?height=100&width=100",
      "/hand_with_row_coffee.jpg?height=100&width=100",
      "/hand_with_row_coffee.jpg?height=100&width=100",
      "/hand_with_row_coffee.jpg?height=100&width=100"
    ],
    altitude: "1,500 - 1,700 meters",
    area: "150 hectares",
    annualProduction: "80,000 kg"
  }
]

export default function CoffeeFarms() {
  const [selectedImage, setSelectedImage] = useState<string>(farms[0].mainImage)

  return (
    <section className="py-16 bg-stone-100">
      <div className="container mx-auto px-4">
      <div className="flex items-center justify-center space-x-6">
        <FaTractor className="text-9xl text-green-600 animate-bounce-truck transform hover:scale-110" />
        <h2 className="text-4xl font-bold  border-g-8 ">Our Coffee Farm</h2>
      </div>
        <div className="grid  gap-12">
          {farms.map((farm, index) => (
            <div key={farm.id} className={`flex flex-col lg:flex-row ${index % 2 === 0 ? "lg:flex-row-reverse" : "lg:flex-row"} items-center mb-12`}>
              {/* Large image on the left or right depending on the farm */}
              <div className="relative w-full lg:w-1/2 mb-6 lg:mb-0">
                <div className="relative aspect-[16/9] rounded-lg overflow-hidden shadow-lg mb-4">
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
                <div className="flex justify-center gap-4">
                  {farm.thumbnails.map((thumb, index) => (
                    <button
                      key={index}
                      onClick={() => setSelectedImage(thumb)}
                      className="relative w-20 h-20 rounded-md overflow-hidden focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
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
              
              {/* Farm Details on the other side */}
              <div className="lg:w-1/2 pl-4 pr-4">
                <h3 className="text-3xl font-semibold mb-4">{farm.name}</h3>
                <p className="text-gray-600 mb-6 border-l-4 border-green-500 p-2">{farm.description}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  
                    
                    
                    <Dialog>
                      <DialogTrigger>
                        <div className="bg-white rounded-lg p-4 shadow-md flex items-center">
                          <MapPin className="w-6 h-6 mr-3 text-green-600" />
                          <div>
                            <h4 className="font-semibold text-sm text-gray-500 cursor-pointer">Location</h4>
                            <p>{farm.location}</p>
                          </div>
                        </div>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Farm Location</DialogTitle>
                          <DialogDescription>
                            <p className="mb-4 text-gray-700 font-medium">{farm.location}</p>
                            <iframe
                              src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3941.2262831003777!2d38.72989407477963!3d8.951284991107004!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x164b81007397eae5%3A0xd73492a2541ce728!2zRXNldCBDb2ZmZWUgJiBSb2FzdGVyeSB8IOGKpeGItOGJtSDhiaHhipM!5e0!3m2!1sen!2set!4v1732538628135!5m2!1sen!2set"
                              width="100%"
                              height="300"
                              style={{ border: 0 }}
                              loading="lazy"
                              referrerPolicy="no-referrer-when-downgrade"
                            ></iframe>
                          </DialogDescription>
                        </DialogHeader>
                      </DialogContent>
                    </Dialog>
                  <div className="bg-white rounded-lg p-4 shadow-md flex items-center">
                    <Users className="w-6 h-6 mr-3 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-sm text-gray-500">Employees</h4>
                      <p>{farm.employees}</p>
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-md flex items-center">
                    <Coffee className="w-6 h-6 mr-3 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-sm text-gray-500">Coffee Types</h4>
                      <p>{farm.coffeeTypes.join(", ")}</p>
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-md flex items-center">
                    <TreeDeciduous className="w-6 h-6 mr-3 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-sm text-gray-500">Altitude</h4>
                      <p>{farm.altitude}</p>
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-md flex items-center">
                    <Ruler className="w-6 h-6 mr-3 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-sm text-gray-500">Area</h4>
                      <p>{farm.area}</p>
                    </div>
                  </div>
                  <div className="bg-white rounded-lg p-4 shadow-md flex items-center">
                    <Scale className="w-6 h-6 mr-3 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-sm text-gray-500">Annual Production</h4>
                      <p>{farm.annualProduction}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
