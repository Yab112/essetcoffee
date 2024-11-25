import Image from "next/image"
import { CircleDot, Grid3X3, ListChecks, User } from "lucide-react"

import { Card } from "@/components/ui/card"

export default function Component() {
  const positions = [
    {
      icon: <CircleDot className="w-6 h-6 text-red-500" />,
      title: "Initial Consultation",
      description: "Book this service to start your tax preparation process!",
      bgColor: "bg-red-50",
    },
    {
      icon: <Grid3X3 className="w-6 h-6 text-indigo-500" />,
      title: "Standard Tax Return",
      description: "For filers with W-2, capital gains, interest and/or dividend income.",
      bgColor: "bg-indigo-50",
    },
    {
      icon: <ListChecks className="w-6 h-6 text-emerald-500" />,
      title: "Itemized Tax Return",
      description: "For filers not taking the standard deduction.",
      bgColor: "bg-emerald-50",
    },
    {
      icon: <User className="w-6 h-6 text-purple-500" />,
      title: "Single-Member LLC Tax Return",
      description: "For filers who operate their own business.",
      bgColor: "bg-purple-50",
    },
  ]

  return (
    <div className="container mx-auto px-4 py-16">
      <div className="grid lg:grid-cols-2 gap-12 items-start">
        <div className="space-y-8">
          <div className="space-y-4">
            <h2 className="text-4xl font-bold tracking-tight">
              We are always looking for awesome people to join us.
            </h2>
            <p className="text-muted-foreground">
              Diam nunc lacus lacus aliquam turpis enim. Eget hac velit est euismod lacus. Est non placerat nam arcu. Cras purus nibh cursus sit eu in id.
            </p>
          </div>
          <div className="relative aspect-square w-full max-w-md rounded-lg overflow-hidden">
            <Image
              src="/coffee.jpg"
              alt="Tea field worker in traditional hat"
              fill
              className="object-cover"
              loading="lazy"
            />
          </div>
        </div>
        
        <div className="grid gap-4">
          {positions.map((position, index) => (
            <Card key={index} className="p-6">
              <div className="flex items-start gap-4">
                <div className={`${position.bgColor} p-3 rounded-lg`}>
                  {position.icon}
                </div>
                <div className="space-y-1">
                  <h3 className="font-semibold">{position.title}</h3>
                  <p className="text-sm text-muted-foreground">{position.description}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  )
}