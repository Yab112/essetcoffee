'use client'

import { useState } from 'react'
import Image from 'next/image'
import { MapPin, Users, Coffee, TreeDeciduous, Ruler, Scale } from 'lucide-react'
import { FaTractor } from "react-icons/fa6";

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
    mainImage: "/coffee.jpg?height=600&width=800",
    thumbnails: [
      "/coffee.jpg?height=100&width=100",
      "/coffee.jpg?height=100&width=100",
      "/coffee.jpg?height=100&width=100",
      "/coffee.jpg?height=100&width=100"
    ],
    altitude: "1,500 - 1,700 meters",
    area: "150 hectares",
    annualProduction: "80,000 kg"
  },
  {
    id: 2,
    name: "Hacienda La Esmeralda",
    location: "Boquete, Panama",
    employees: 95,
    coffeeTypes: ["Geisha", "Catuai", "Caturra"],
    description: "Home to the world-renowned Panamanian Geisha coffee, Hacienda La Esmeralda is known for producing some of the most expensive and sought-after coffee beans in the world.",
    mainImage: "/coffee.jpg?height=600&width=800",
    thumbnails: [
      "/coffee.jpg?height=100&width=100",
      "/coffee.jpg?height=100&width=100",
      "/coffee.jpg?height=100&width=100",
      "/coffee.jpg?height=100&width=100"
    ],
    altitude: "1,450 - 1,700 meters",
    area: "200 hectares",
    annualProduction: "60,000 kg"
  },
  {
    id: 3,
    name: "Fazenda Santa Inês",
    location: "Minas Gerais, Brazil",
    employees: 200,
    coffeeTypes: ["Yellow Bourbon", "Red Catuai", "Mundo Novo"],
    description: "One of Brazil's most prestigious coffee farms, Fazenda Santa Inês is known for its innovative processing methods and commitment to sustainability. The farm's unique microclimate produces exceptional Brazilian coffees.",
    mainImage: "/coffee.jpg?height=600&width=800",
    thumbnails: [
      "/coffee.jpg?height=100&width=100",
      "/coffee.jpg?height=100&width=100",
      "/coffee.jpg?height=100&width=100",
      "/coffee.jpg?height=100&width=100"
    ],
    altitude: "900 - 1,100 meters",
    area: "500 hectares",
    annualProduction: "300,000 kg"
  },
  {
    id: 4,
    name: "Kieni Estate",
    location: "Nyeri, Kenya",
    employees: 150,
    coffeeTypes: ["SL28", "SL34", "Ruiru 11"],
    description: "Situated in the heart of Kenya's coffee-growing region, Kieni Estate produces some of the most prized Kenyan coffees. The farm is known for its meticulous processing and commitment to quality.",
    mainImage: "/coffee.jpg?height=600&width=800",
    thumbnails: [
      "/coffee.jpg?height=100&width=100",
      "/coffee.jpg?height=100&width=100",
      "/coffee.jpg?height=100&width=100",
      "/coffee.jpg?height=100&width=100"
    ],
    altitude: "1,700 - 1,900 meters",
    area: "120 hectares",
    annualProduction: "70,000 kg"
  },
  {
    id: 5,
    name: "Finca La Soledad",
    location: "Acatenango, Guatemala",
    employees: 80,
    coffeeTypes: ["Bourbon", "Caturra", "Pacamara"],
    description: "Finca La Soledad, located on the slopes of the Acatenango volcano, produces exceptional high-altitude coffees. The farm is known for its sustainable practices and commitment to biodiversity conservation.",
    mainImage: "/coffee.jpg?height=600&width=800",
    thumbnails: [
      "/coffee.jpg?height=100&width=100",
      "/coffee.jpg?height=100&width=100",
      "/coffee-2156978.png?height=100&width=100",
      "/coffee.jpg?height=100&width=100"
    ],
    altitude: "1,600 - 1,950 meters",
    area: "90 hectares",
    annualProduction: "50,000 kg"
  }
]

export default function CoffeeFarms() {
  const [selectedFarm, setSelectedFarm] = useState<FarmInfo>(farms[0])
  const [selectedImage, setSelectedImage] = useState<string>(farms[0].mainImage)

  return (
    <section className="py-16 bg-stone-100">
      <div className="container mx-auto px-4">
      <div className="flex items-center justify-center space-x-6">
        <FaTractor className="text-9xl text-green-600 animate-bounce-truck transform hover:scale-110" />
        <h2 className="text-6xl font-bold  border-g-8 ">Our Coffee Farms</h2>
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
                <p className="text-gray-600 mb-6">{farm.description}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div className="bg-white rounded-lg p-4 shadow-md flex items-center">
                    <MapPin className="w-6 h-6 mr-3 text-green-600" />
                    <div>
                      <h4 className="font-semibold text-sm text-gray-500">Location</h4>
                      <p>{farm.location}</p>
                    </div>
                  </div>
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
