"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Check, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

const activities = [
  {
    title: "Supporting Women Coffee Farmers",
    description:
      "We are dedicated to empowering women coffee farmers by providing them with essential knowledge, skills, and resources to enhance their farming practices and grow their businesses. Our support includes training programs, access to funding, and creating platforms for their voices to be heard in the coffee industry.",
    image: [
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363413/0B3A9806_zvxkgz.jpg?height=200&width=300",
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363427/0B3A9151_vvivyf.jpg?height=200&width=300",
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363427/0B3A9853_o998dr.jpg?height=200&width=300",
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375936/women_2_kwf2cx.webp?height=200&width=300",
    ],
    alt: "Female coffee farmers receiving training and support",
  },
  {
    title: "Cultural Festivals",
    description:
      "Celebrating and preserving local traditions through vibrant cultural festivals that bring communities together.",
    image: [
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363396/0B3A9964_qxvxx5.jpg?height=200&width=300",
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375938/women_1_orektv.webp",
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375943/community_5_jeluj0.webp",
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375967/community_4_uwitmk.webp",
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375962/community_1_il7umn.webp",
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375961/community_2_zubv2s.webp",
    ],
    alt: "Colorful cultural festival with traditional performances",
  },
  {
    title: "Health and Wellness Programs",
    description:
      "Providing essential health services and wellness education to farming families, ensuring their well-being.",
    image: [
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375987/community_3_r4cvm5.webp?height=200&width=300",
    ],
    alt: "Health check-up being conducted for a farming family",
  },
  {
    title: "Environmental Conservation",
    description:
      "Implementing sustainable practices and conservation projects to protect the local ecosystem and biodiversity.",
    image: ["https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365041/farm_5_juyakn.jpg?height=200&width=300"],
    alt: "Volunteers planting trees for environmental conservation",
  },
];

export default function SocialActivitySection() {
  const [activeStep, setActiveStep] = useState(0);
  const sectionRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const observers = sectionRefs.current.map((ref, index) => {
      if (!ref) return null;

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setActiveStep(index);
          }
        },
        { threshold: 0.5 } // Trigger when 50% of the element is visible
      );

      observer.observe(ref);
      return observer;
    });

    return () => {
      observers.forEach((observer) => observer?.disconnect());
    };
  }, []);

  return (
    <section className="py-12 bg-muted">
      <div className="container mx-auto px-4">
        <h2 className="text-4xl font-bold text-center mb-8">
          Our Social Impact
        </h2>
        <div className="grid md:grid-cols-[240px_1fr] gap-8">
          {/* Vertical Stepper */}
          <div className="relative flex flex-col gap-1 md:sticky md:top-64 md:self-start">
            {activities.map((activity, index) => (
              <div key={index} className="flex items-start gap-4">
                <div className="relative">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full border-2 flex items-center justify-center",
                      index <= activeStep
                        ? "border-green-500 bg-green-500 text-white"
                        : "border-gray-300 bg-white"
                    )}
                  >
                    {index < activeStep ? (
                      <Check className="w-5 h-5" />
                    ) : index === activeStep ? (
                      <Circle className="w-3 h-3 fill-current" />
                    ) : (
                      <span className="text-gray-500">{index + 1}</span>
                    )}
                  </div>
                  {index < activities.length - 1 && (
                    <div
                      className={cn(
                        "absolute top-8 left-1/2 w-0.5 h-12 -translate-x-1/2",
                        index < activeStep ? "bg-green-500" : "bg-gray-300"
                      )}
                    />
                  )}
                </div>
                <span
                  className={cn(
                    "py-1.5 px-3 rounded-md transition-colors",
                    index === activeStep
                      ? "text-green-500 font-medium"
                      : "text-gray-600"
                  )}
                >
                  {activity.title}
                </span>
              </div>
            ))}
          </div>

          {/* Content Area */}
          <div className="space-y-16">
            {activities.map((activity, index) => (
              <Card
                key={index}
                className="p-6"
                ref={(el) => {
                  sectionRefs.current[index] = el;
                }}
              >
                <div
                  className="flex flex-wrap"
                  style={{
                    columnCount: 3,
                    columnGap: "16px",
                  }}
                >
                  {activity.image.map((imgSrc, i) => (
                    <div
                      key={i}
                      className="mb-4"
                      style={{
                        breakInside: "avoid",
                      }}
                    >
                      <Image
                        src={imgSrc}
                        alt={activity.alt}
                        className="rounded-md border border-gray-300 w-full"
                        width={200}
                        height={200} 
                      />
                    </div>
                  ))}
                </div>

                <CardContent className="p-0">
                  <h3 className="text-xl font-semibold mb-2">
                    {activity.title}
                  </h3>
                  <p className="text-gray-600">{activity.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
