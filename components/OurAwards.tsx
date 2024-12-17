"use client"

import { useState } from "react"
import { motion } from "framer-motion"
import { Award } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import Image from "next/image"

interface AwardType {
  id: number
  title: string
  year: number
  description: string
  longDescription: string
  image: string
}

const awards: AwardType[] = [
  {
    id: 1,
    title: "Best Coffee Exporter",
    year: 2023,
    description: "Recognized for outstanding quality and service in coffee exportation.",
    longDescription: "Our commitment to delivering the finest coffee beans to our global customers has earned us the prestigious 'Best Coffee Exporter' award. This recognition highlights our dedication to maintaining the highest standards of quality, from carefully selecting the best coffee plantations to ensuring optimal roasting and packaging processes.",
    image: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365042/farm_7_vtat8p.jpg"
  },
  {
    id: 2,
    title: "Sustainable Trade Award",
    year: 2022,
    description: "Awarded for commitment to sustainable and ethical coffee trading practices.",
    longDescription: "The 'Sustainable Trade Award' acknowledges our efforts in promoting environmentally friendly and socially responsible coffee production. We've implemented fair trade practices, supported local communities, and invested in sustainable farming techniques to ensure the long-term viability of coffee production while minimizing our environmental impact.",
    image: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365042/farm_7_vtat8p.jpg"
  },
  {
    id: 3,
    title: "Innovation in Coffee",
    year: 2021,
    description: "Honored for introducing innovative methods in coffee processing and exportation.",
    longDescription: "Our 'Innovation in Coffee' award recognizes our groundbreaking approaches to coffee processing and exportation. We've developed new techniques for enhancing flavor profiles, improved packaging solutions for maintaining freshness during long-distance transportation, and implemented cutting-edge tracking systems to ensure transparency throughout the supply chain.",
    image: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365042/farm_7_vtat8p.jpg"
  },
  {
    id: 4,
    title: "Customer Satisfaction Excellence",
    year: 2020,
    description: "Acknowledged for maintaining the highest standards of customer satisfaction in the industry.",
    longDescription: "The 'Customer Satisfaction Excellence' award is a testament to our unwavering commitment to meeting and exceeding our clients' expectations. We've implemented comprehensive quality control measures, responsive customer support systems, and personalized service to ensure that every customer receives the best possible experience when working with our coffee export company.",
    image: "/leaf.jpeg?height=300&width=300"
  }
]

export default function Awards() {
  const [selectedAward, setSelectedAward] = useState<AwardType | null>(null)

  return (
    <section className="py-32 bg-gray-50">
      <div className="container mx-auto px-4">
        <h2 className="text-4xl font-bold text-center mb-8">Our Awards</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {awards.map((award) => (
            <motion.div
              key={award.id}
              className="bg-white p-6 rounded-lg shadow-md cursor-pointer transition-all duration-300 ease-in-out hover:shadow-xl hover:bg-green-400 group relative overflow-hidden"
              whileHover={{ scale: 1.05 }}
              onClick={() => setSelectedAward(award)}
            >
              <Award className="w-12 h-12 text-primary mx-auto mb-4 group-hover:scale-110 transition-transform duration-300" />
              <h3 className="text-xl font-semibold text-center mb-2">{award.title}</h3>
              <p className="text-gray-600 text-center">{award.year}</p>
              <div className="absolute bottom-2 right-2 bg-primary text-primary-foreground rounded-full p-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" width="24" height="24" strokeWidth="2"> <path d="M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0 -14 0"></path> <path d="M21 21l-6 -6"></path> <path d="M8 8l-2 2l2 2"></path> <path d="M12 8l2 2l-2 2"></path> </svg> 
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <Dialog open={!!selectedAward} onOpenChange={() => setSelectedAward(null)}>
        <DialogContent className="sm:max-w-[1025px]">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold mb-2">{selectedAward?.title}</DialogTitle>
            <DialogDescription>
              <div className="flex flex-col md:flex-row gap-4">
                <div className="md:w-1/2">
                  <Image
                    src={selectedAward?.image || "/placeholder.svg?height=300&width=300"}
                    alt={selectedAward?.title || "Award"}
                    width={300}
                    height={300}
                    className="rounded-lg object-cover w-full h-auto"
                  />
                </div>
                <div className="md:w-1/2">
                  <p className="text-sm text-gray-500 mb-2">Year: {selectedAward?.year}</p>
                  <p className="text-gray-700 mb-4">{selectedAward?.description}</p>
                  <p className="text-gray-600 text-sm">{selectedAward?.longDescription}</p>
                </div>
              </div>
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </section>
  )
}

