import Image from "next/image"
import { Card, CardContent } from "@/components/ui/card"

interface CoffeeProduct {
  id: number
  name: string
  type: string
  roast: string
  price: number
  image: string
}

export default function Component() {
  const greenCoffee: CoffeeProduct[] = Array(4).fill({
    id: 1,
    name: "Sidamo",
    type: "Green",
    roast: "Unroasted",
    image: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg?height=200&width=200"
  })

  const roastedCoffee: CoffeeProduct[] = Array(4).fill({
    id: 2,
    name: "Sidamo",
    type: "Roasted",
    roast: "Unroasted",
    image: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg?height=200&width=200"
  })

  return (
    <div  className="w-full max-w-6xl mx-auto px-4 py-32">
      <section className="mb-12">
        <h2 className="text-2xl font-bold mb-6">Green Coffee Selection</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {greenCoffee.map((coffee, index) => (
            <Card key={`green-${index}`}>
              <CardContent className="p-4">
                <Image
                  src={coffee.image}
                  alt={`${coffee.name} coffee beans`}
                  width={200}
                  height={200}
                  className="rounded-lg mb-4"
                  loading={index < 2 ? "eager" : "lazy"} // Load first 2 images eagerly [^2]
                />
                <h3 className="font-semibold">{coffee.name}</h3>
                <p className="text-sm text-muted-foreground">{coffee.roast}</p> 
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="mb-12">
        <h2 className="text-2xl font-bold mb-6">Roasted Coffee Selection</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {roastedCoffee.map((coffee, index) => (
            <Card key={`roasted-${index}`}>
              <CardContent className="p-4">
                <Image
                  src={coffee.image}
                  alt={`${coffee.name} coffee beans`}
                  width={200}
                  height={200}
                  className="rounded-lg mb-4"
                  loading="lazy" // Lazy load all roasted coffee images [^1]
                />
                <h3 className="font-semibold">{coffee.name}</h3>
                <p className="text-sm text-muted-foreground">{coffee.roast}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid md:grid-cols-2 gap-8 items-center">
        <Image
          src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363427/photo_2024-11-24_14-13-41_dk1qww.jpg?height=400&width=600"
          alt="Coffee plantation workers"
          width={600}
          height={400}
          className="rounded-lg"
          loading="lazy" 
        />
        <div>
          <h2 className="text-2xl font-bold mb-4">We Care About Every Detail.</h2>
          <p className="text-muted-foreground mb-4">
            At our core, we believe that every detail matters. From the quality of our materials to the craftsmanship of our products, 
            we pour our passion into every piece we create. Each product is meticulously designed to exceed your expectations 
            and bring joy to your everyday life. Discover the care and dedication we put into every detail today.
          </p>
        </div>
      </section>
    </div>
  )
}