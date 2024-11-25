import Image from 'next/image'
import { Button } from "@/components/ui/button"

export default function Home() {
  return (
    <main>
      {/* Existing header would go here */}
      <section className="relative bg-muted py-24 sm:py-32 mt-24 h-screen">
        <div className="absolute inset-0 overflow-hidden">
          <Image
            src="/esset_owner_good.jpg?height=1080&width=1920"
            alt="Coffee plantation landscape"
            fill
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 to-black/10" />
        </div>
        <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-start justify-center h-full">
          <div className="max-w-2xl">
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Exporting Excellence in Every Bean
            </h1>
            <p className="mt-6 text-xl text-gray-300">
              From sun-kissed plantations to your cup, we bring the world's finest coffee to global markets, ensuring quality and sustainability in every step.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4">
              <Button size="lg" className="w-full sm:w-auto bg-green-500 text-white hover:bg-green-600">
                Explore Our Coffees
              </Button>
              <Button size="lg" variant="outline" className="w-full sm:w-auto bg-white/10 text-white hover:bg-white/20">
                Our Sourcing Process
              </Button>
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}

