"use client";

import * as React from "react";
import Image from "next/image";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface ImageData {
  src: string;
  alt: string;
}

interface SectionData {
  title: string;
  description: string;
  images: ImageData[];
  className?: string;
}

const sections: SectionData[] = [
  {
    title: "Supporting Women Coffee Farmers",
    description:
      "We are dedicated to empowering women coffee farmers by providing them with essential knowledge, skills, and resources to enhance their farming practices and grow their businesses. Our support includes training programs, access to funding, and creating platforms for their voices to be heard in the coffee industry.",
    images: [
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363413/0B3A9806_zvxkgz.jpg",
        alt: "Woman coffee farmer in the field",
      },
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363427/0B3A9151_vvivyf.jpg",
        alt: "Woman coffee farmer portrait",
      },
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363427/0B3A9853_o998dr.jpg",
        alt: "Coffee processing demonstration",
      },
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375936/women_2_kwf2cx.webp",
        alt: "Group of women farmers",
      },
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363413/0B3A9806_zvxkgz.jpg",
        alt: "Woman coffee farmer in the field",
      },
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363427/0B3A9151_vvivyf.jpg",
        alt: "Woman coffee farmer portrait",
      },
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363413/0B3A9806_zvxkgz.jpg",
        alt: "Women coffee farmers meeting",
      },
    ],
    className: "md:grid-cols-2 md:grid-rows-2 row-span-2",
  },
  {
    title: "Cultural Festivals",
    description:
      "Celebrating and preserving local traditions through vibrant cultural festivals that bring communities together.",
    images: [
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363396/0B3A9964_qxvxx5.jpg",
        alt: "Cultural festival celebration 1",
      },
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375938/women_1_orektv.webp",
        alt: "Cultural festival celebration 2",
      },
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375943/community_5_jeluj0.webp",
        alt: "Cultural festival celebration 3",
      },
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375967/community_4_uwitmk.webp",
        alt: "Cultural festival celebration 4",
      },
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363396/0B3A9964_qxvxx5.jpg",
        alt: "Cultural festival celebration 1",
      },
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363396/0B3A9964_qxvxx5.jpg",
        alt: "Cultural festival celebration 2",
      },
    ],
    className: "md:col-span-1",
  },
  {
    title: "Health and Wellness Programs",
    description:
      "Providing essential health services and wellness education to farming families, ensuring their well-being.",
    images: [
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375987/community_3_r4cvm5.webp",
        alt: "Community health gathering",
      },
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363396/0B3A9964_qxvxx5.jpg",
        alt: "Community health gathering",
      },
    ],
    className: "md:col-span-1",
  },
  {
    title: "Environmental Conservation",
    description:
      "Implementing sustainable practices and conservation projects to protect the local ecosystem and biodiversity.",
    images: [
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365041/farm_5_juyakn.jpg",
        alt: "Environmental conservation project",
      },
      {
        src: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734525029/book_covers/1734525029878-farm_7.jpg",
        alt: "Environmental conservation project",
      },
      {
        src:"https://res.cloudinary.com/dqho0rsp3/image/upload/v1734374527/farm_4_qap5bn.jpg",
        alt:"enviromental conservation project"
      },
      {
        src:"https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363402/0B3A9056_t66wzh.jpg",
        alt:"enviromental conservation project"
      },
    ],
    className: "md:col-span-1",
  },
];

export default function SocialImpact() {
  const [selectedImage, setSelectedImage] = React.useState<ImageData | null>(
    null
  );

  return (
    <div className="mx-auto p-6 space-y-8 relative">
      <h1 className="text-3xl sm:text-6xl font-bold text-center text-green-600 mb-12">
        {["Our", "Social", "Impact"].map((word, index) => (
          <motion.span
            key={index}
            className={cn(
              "inline-block mx-2",
              word === "Social" &&
                "text-white bg-green-800 scale-105 p-4 rounded-lg"
            )}
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: index * 0.3 }}
          >
            {word}
          </motion.span>
        ))}
      </h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {sections.map((section, index) => (
          <Card
            key={index}
            className={cn("overflow-hidden", section.className)}
          >
            <CardHeader>
              <CardTitle className="text-center text-2xl font-bold text-green-900">
                {section.title}
              </CardTitle>
              <CardDescription>{section.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="w-full whitespace-nowrap rounded-md border border-green-600">
                <div className="flex w-max space-x-4 p-4">
                  {section.images.map((image, imageIndex) => (
                    <div
                      key={imageIndex}
                      className={cn(
                        "relative aspect-square w-[200px] flex-none cursor-pointer overflow-hidden rounded-lg",
                        section.title === "Supporting Women Coffee Farmers"
                          ? "h-[400px] w-[300] rounded-lg m-8"
                          : "h-[200px]"
                      )}
                      onClick={() => setSelectedImage(image)}
                    >
                      <Image
                        src={image.src || "/placeholder.svg"}
                        alt={image.alt}
                        fill
                        className="object-cover transition-transform hover:scale-105"
                      />
                    </div>
                  ))}
                  {section.title === "Supporting Women Coffee Farmers"}
                </div>
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog
        open={!!selectedImage}
        onOpenChange={() => setSelectedImage(null)}
      >
        <DialogContent className="max-w-3xl">
          {selectedImage && (
            <div className="relative aspect-square w-full">
              <Image
                src={selectedImage.src || "/placeholder.svg"}
                alt={selectedImage.alt}
                fill
                className="object-contain w-full h-full"
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
