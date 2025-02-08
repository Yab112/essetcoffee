"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronDown, Mountain } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

export interface CoffeeVariety {
    name: string;
    image: string;
    description: string;
    altitude: { min: number; max: number };
    types: string[];
    flavorProfiles: { name: string; level: number; icon: React.ElementType }[];
    details: { title: string; description: string }[];
  }

  

interface CoffeeCardProps {
  coffee: CoffeeVariety;
  className?: string;
}

export default function CoffeeCard({ coffee, className }: CoffeeCardProps) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [isHovered, setIsHovered] = React.useState(false);

  return (
    <Card
      className={`max-w-md overflow-hidden group transition-all duration-300 
        hover:shadow-[0_0_15px_rgba(34,197,94,0.3)] relative ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Decorative green gradient border effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-green-500/20 via-emerald-500/20 to-green-500/20 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

      {/* Coffee Image */}
      <div className="relative h-48 overflow-hidden">
        <Image
          src={coffee.image || "/placeholder.svg"}
          alt={`${coffee.name} coffee`}
          fill
          className="object-cover group-hover:scale-110 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/30 to-transparent" />
        <div className="absolute bottom-4 left-4 right-4">
          <h2 className="text-2xl font-bold text-white mb-2 group-hover:text-green-300 transition-colors">
            {coffee.name}
          </h2>
          <div className="flex gap-2">
            {coffee.types.map((type) => (
              <Badge
                key={type}
                variant="secondary"
                className="bg-green-500/80 hover:bg-green-600 transition-colors duration-300 border border-green-400/20"
              >
                {type}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      {/* Coffee Details */}
      <CardContent className="p-6 relative z-10 bg-white dark:bg-gray-950">
        <div className="space-y-4">
          <p className="text-muted-foreground leading-relaxed">{coffee.description}</p>

          {/* Growing Altitude */}
          <div className="flex items-center gap-2 text-sm p-3 rounded-lg bg-green-50 dark:bg-green-950/30 border border-green-100 dark:border-green-900">
            <Mountain className="h-4 w-4 text-green-600 dark:text-green-400" />
            <span className="text-green-700 dark:text-green-300">Growing Altitude:</span>
            <span className="font-medium text-green-800 dark:text-green-200">
              {coffee.altitude.min}-{coffee.altitude.max}m
            </span>
          </div>

          {/* Flavor Profiles */}
          <div className="space-y-3">
            {coffee.flavorProfiles.map((profile) => (
              <div key={profile.name} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <profile.icon className="h-4 w-4 text-green-600 dark:text-green-400" />
                    <span className="text-green-700 dark:text-green-300">{profile.name}</span>
                  </div>
                  <span className="font-medium text-green-800 dark:text-green-200">{profile.level}%</span>
                </div>
                <div className="h-2 rounded-full bg-green-100 dark:bg-green-950 overflow-hidden">
                  <motion.div
                    className="h-full bg-green-500 dark:bg-green-400 transition-all duration-500 ease-out"
                    style={{
                      width: isHovered ? `${profile.level}%` : "0%",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Expandable Details */}
          <Collapsible open={isOpen} onOpenChange={setIsOpen}>
            <CollapsibleTrigger asChild>
              <Button
                variant="ghost"
                className="w-full justify-between hover:bg-green-50 dark:hover:bg-green-950/50"
                size="sm"
              >
                More Details
                <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="space-y-2">
              {coffee.details.map((detail, index) => (
                <div key={index} className="mt-2">
                  <h3 className="font-medium text-green-700 dark:text-green-300">{detail.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{detail.description}</p>
                </div>
              ))}
            </CollapsibleContent>
          </Collapsible>
        </div>
      </CardContent>
    </Card>
  );
}
