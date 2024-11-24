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
    price: 12.99,
    image: "/placeholder.svg?height=200&width=200"
  })

  const roastedCoffee: CoffeeProduct[] = Array(4).fill({
    id: 2,
    name: "Sidamo",
    type: "Roasted",
    roast: "Unroasted",
    price: 12.99,
    image: "/placeholder.svg?height=200&width=200"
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
                <p className="mt-2 font-bold">${coffee.price} / lb</p>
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
                <p className="mt-2 font-bold">${coffee.price} / lb</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="grid md:grid-cols-2 gap-8 items-center">
        <Image
          src="/placeholder.svg?height=400&width=600"
          alt="Coffee plantation workers"
          width={600}
          height={400}
          className="rounded-lg"
          loading="lazy" // Lazy load the recruitment section image [^2]
        />
        <div>
          <h2 className="text-2xl font-bold mb-4">We&apos;re always looking for awesome people to join us.</h2>
          <p className="text-muted-foreground mb-4">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Eget nec, eget est tristique ut. Eu non placerat nam arcu.
            Cras proin nWP cursus sit eu sit.
          </p>
          <button className="bg-primary text-primary-foreground px-4 py-2 rounded-md">Read More</button>
        </div>
      </section>
    </div>
  )
}