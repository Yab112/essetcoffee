"use client"

import { useState, useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import { motion, useScroll, useTransform, useInView } from "framer-motion"
import { Coffee, Leaf, Truck, Users, Bean, ChevronDown, Menu } from "lucide-react"
import Image from "next/image"
import { Card, CardContent } from "@/components/ui/card"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { Init } from "v8"
import React from "react"

const steps = [
  { 
    title: "Premium Bean Selection", 
    description: "Sourcing the world's finest coffee beans",
    content: "Our journey begins with meticulously selecting the most exquisite coffee beans from renowned plantations worldwide. We prioritize single-origin, shade-grown Arabica beans, known for their complex flavor profiles and smooth finish. Our master roasters travel to various regions, fostering relationships with local farmers and ensuring only the most exceptional beans make it into our exports.",
    icon: Bean,
    image: "https://images.unsplash.com/photo-1611854779393-1b2da9d400fe?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8Y29mZmVlJTIwYmVhbnN8ZW58MHx8MHx8fDA%3D"
  },
  { 
    title: "Sustainable Practices", 
    description: "Nurturing the earth that nurtures our coffee",
    content: "We're deeply committed to sustainable and ethical practices throughout our supply chain. This includes supporting fair trade initiatives, implementing water-conserving processing methods, and using biodegradable packaging. Our dedication to sustainability not only preserves the delicate ecosystems where our coffee grows but also ensures the prosperity of coffee farming communities for generations to come.",
    icon: Leaf,
    image: "https://images.unsplash.com/photo-1495556650867-99590cea3657?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8Y29mZmVlJTIwZmFybXxlbnwwfHwwfHx8MA%3D%3D"
  },
  { 
    title: "Artisanal Roasting", 
    description: "Perfecting the art of coffee roasting",
    content: "Our master roasters bring decades of experience to the delicate art of coffee roasting. Using state-of-the-art equipment, we carefully roast each batch to perfection, bringing out the unique characteristics of every bean. From light, fruity roasts to deep, chocolatey profiles, we offer a spectrum of flavors to satisfy the most discerning palates.",
    icon: Coffee,
    image: "https://images.unsplash.com/photo-1501747315-124a0eaca060?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8N3x8Y29mZmVlJTIwcm9hc3Rpbmd8ZW58MHx8MHx8fDA%3D"
  },
  { 
    title: "Global Distribution", 
    description: "Delivering excellence to coffee lovers worldwide",
    content: "Our sophisticated logistics network allows us to distribute our premium coffee beans to discerning markets across the globe. We've cultivated strong partnerships with high-end retailers, specialty coffee shops, and five-star hotels, ensuring our exquisite beans reach coffee connoisseurs worldwide. Our cutting-edge tracking system provides real-time updates on shipments, guaranteeing the freshest possible delivery of our artisanal coffee.",
    icon: Truck,
    image: "https://images.unsplash.com/photo-1559122987-10c1dad4b0ff?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTB8fGNvZmZlZSUyMGV4cG9ydHxlbnwwfHwwfHx8MA%3D%3D"
  },
  { 
    title: "Customer Experience", 
    description: "Crafting moments of coffee perfection",
    content: "Our success is measured by the satisfaction of our clients and the smiles of coffee lovers worldwide. We pride ourselves on providing an unparalleled customer experience, from personalized consultations to after-sales support. Regular cupping sessions and feedback events help us stay attuned to our clients' evolving tastes, allowing us to continuously refine our offerings and maintain our position as the premier choice for luxury coffee exports.",
    icon: Users,
    image: "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&auto=format&fit=crop&q=60&ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8Y29mZmVlJTIwc2hvcHxlbnwwfHwwfHx8MA%3D%3D"
  },
]

const colors = [
  "from-amber-700 to-amber-900",
  "from-green-800 to-green-950",
  "from-amber-800 to-amber-950",
  "from-green-700 to-green-900",
  "from-amber-900 to-amber-950",
]

export default function Component() {
  const [currentStep, setCurrentStep] = useState(0)
  const containerRef = useRef(null)
  const { scrollYProgress } = useScroll({ target: containerRef })
  const lineHeight = useTransform(scrollYProgress, [0, 1], ["0%", "100%"])

  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: "0px",
      threshold: 0.5,
    }

    const observerCallback = (entries: IntersectionObserverEntry[]) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const step = entry.target.getAttribute('data-step')
          if (step !== null) {
            setCurrentStep(Number(step))
          }
        }
      })
    }

    const observer = new IntersectionObserver(observerCallback, observerOptions)

    const stepElements = document.querySelectorAll("[data-step]")
    stepElements.forEach((el) => observer.observe(el))

    return () => {
      stepElements.forEach((el) => observer.unobserve(el))
    }
  }, [])

  const scrollToStep = (index:number) => {
    const element = document.querySelector(`[data-step="${index}"]`)
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" })
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-amber-50" ref={containerRef}>
      <Sheet>
        <SheetTrigger asChild>
          <button className="fixed top-4 left-4 z-50 p-2 bg-green-900 text-amber-100 rounded-full lg:hidden">
            <Menu size={24} />
          </button>
        </SheetTrigger>
        <SheetContent side="left" className="w-[300px] sm:w-[400px] bg-gradient-to-b from-green-900 to-amber-900 text-amber-100">
          <Sidebar currentStep={currentStep} scrollToStep={scrollToStep} lineHeight={lineHeight} />
        </SheetContent>
      </Sheet>

      <div className="hidden lg:block w-1/4 p-8 h-screen overflow-auto bg-gradient-to-b from-green-900 to-amber-900 text-amber-100 scrollbar-thin scrollbar-thumb-amber-500 scrollbar-track-green-900">
        <Sidebar currentStep={currentStep} scrollToStep={scrollToStep} lineHeight={lineHeight} />
      </div>

      <div className="w-full lg:w-3/4 lg:ml-[25%]">
        {steps.map((step, index) => (
          <StepContent key={index} step={step} index={index} isLast={index === steps.length - 1} />
        ))}
      </div>
    </div>
  )
}

function Sidebar({ currentStep, scrollToStep, lineHeight }:{currentStep:number, scrollToStep:(index:number) => void, lineHeight:any}) {
  return (
    <>
      <h1 className="text-3xl font-bold mb-8 text-amber-200">Our Coffee Journey</h1>
      <div className="relative">
        <motion.div
          className="absolute left-4 w-[2px] bg-gradient-to-b from-amber-300 via-green-500 to-amber-700"
          style={{ height: lineHeight, top: 0 }}
        >
          <motion.div
            className="w-full h-full bg-gradient-to-b from-amber-300 via-green-500 to-amber-700"
            animate={{
              y: ["0%", "100%"],
            }}
            transition={{
              repeat: Infinity,
              repeatType: "reverse",
              duration: 3,
              ease: "linear",
            }}
          />
        </motion.div>
        {steps.map((step, index) => (
          <div key={index} className="mb-16 last:mb-0 relative">
            <div 
              className="flex items-center cursor-pointer group"
              onClick={() => scrollToStep(index)}
            >
              <motion.div
                className={cn(
                  "w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium mr-4 z-10 bg-amber-100 border-2",
                  currentStep >= index ? `text-green-900 border-amber-500` : "text-gray-400 border-gray-400"
                )}
                initial={{ scale: 0.8, opacity: 0.5 }}
                animate={{ 
                  scale: currentStep >= index ? 1 : 0.8, 
                  opacity: currentStep >= index ? 1 : 0.5 
                }}
                transition={{ duration: 0.3 }}
              >
                <step.icon size={20} />
              </motion.div>
              <div>
                <h3 className={cn(
                  "font-semibold transition-colors duration-300 text-lg group-hover:text-amber-300",
                  currentStep >= index ? "text-amber-300" : "text-gray-400"
                )}>
                  {step.title}
                </h3>
                <p className={cn(
                  "text-sm transition-colors duration-300",
                  currentStep >= index ? "text-amber-100" : "text-gray-500"
                )}>
                  {step.description}
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}

function StepContent({ step, index, isLast }:{step:any, index:number, isLast:boolean}) {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, amount: 0.3 })

  return (
    <div
      ref={ref}
      className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-8 lg:p-12"
      data-step={index}
    >
      <Card className="w-full max-w-5xl overflow-hidden shadow-xl">
        <CardContent className="p-0">
          <motion.div
            className="grid md:grid-cols-2 gap-0"
            initial={{ opacity: 0, y: 50 }}
            animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <div className="relative h-64 md:h-full">
            <Image
                src={step.image}
                alt={step.title}
                fill
                style={{ objectFit: 'cover' }}
                className="absolute inset-0"
            />

              <div className={cn(
                "absolute inset-0 bg-gradient-to-br opacity-75",
                colors[index]
              )} />
              <div className="absolute inset-0 flex items-center justify-center">
                <step.icon size={80} className="text-amber-100" />
              </div>
            </div>
            <div className="p-6 sm:p-8 flex flex-col justify-center bg-gradient-to-br from-amber-50 to-green-50">
              <h2 className={cn(
                "text-3xl sm:text-4xl font-bold mb-4",
                index % 2 === 0 ? "text-amber-800" : "text-green-800"
              )}>
                {step.title}
              </h2>
              <p className="text-amber-900 leading-relaxed text-sm sm:text-base">{step.content}</p>
            </div>
          </motion.div>
        </CardContent>
      </Card>
      {!isLast && (
        <motion.div 
          className="mt-8 text-center text-green-800"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1, duration: 0.5 }}
        >
          <ChevronDown size={24} className="inline-block animate-bounce" />
          <p className="text-sm">Scroll for more</p>
        </motion.div>
      )}
    </div>
  )
}