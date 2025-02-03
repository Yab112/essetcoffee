import Image from "next/image"
import { Card, CardContent } from "@/components/ui/card"

interface CoffeeProduct {
  id: number
  name: string
  roast: "roasted" | "unroasted"
  image: string
  description: string;
}

const coffeeTypes = [
  { name: "Yirgacheffe", description: "Ethiopian Yirgacheffe is the coffee that's delicate, floral, and tea-like, with shimmery citrus notes and a clean, light body. (It's worth mentioning that the prized Geisha or Gesha varietal, which carries similar tasting notes to washed Yirgacheffe beans, comes from Ethiopia as well" },
  { name: "Sidamo", description: "A wet-processed (washed) Ethiopian coffee best known for its rich, full body (mouthfeel), sweet and complex flavor, low acidity, floral aroma, and an finish that is bright and soft. Growing Altitude: 1500-2220 meters above sea level." },
  { name: "Harrar", description: "Heavy-bodied, spicy and fragrant, Ethiopian Harrar coffee is a wild and exotic dry processed (natural) Arabica coffee that is grown on small farms in the Oromia region (formerly Harrar) in southern Ethiopia at elevations between 1,400 meters and 2,000 meters." },
  { name: "Limu", description: "Limu is a high-quality wet-processed (washed) Ethiopian coffee that exhibits a relatively low acidity yet is somewhat sharp. The brewed cup is distinguished by its well-balanced body (mouthfeel) and noticeable winey and spicy flavors, often fruit-toned, pleasantly sweet and vibrant with floral overtones." },
  { name: "Guji", description: "Guji coffee is a medium-roasted coffee from the Guji region of Ethiopia. It's known for its smooth, floral notes and rich flavor. " },
  { name: "Gimbi", description: "Gimbo coffee refers to a type of high-quality Arabica coffee grown in the Gimbo district of the Kaffa Zone in Ethiopia, known for its unique flavor profile often described as floral, citrusy, and with a bright acidity, usually harvested from forest coffee trees grown in the shade of a rich natural environment; essentially, it's considered a premium Ethiopian coffee variety originating from the Gimbo region. " }
]

export default function Component() {
  const greenCoffee: CoffeeProduct[] = coffeeTypes.map((coffee, index) => ({
    id: index + 1,
    name : coffee.name,
    description: coffee.description,
    roast: "unroasted",
    image: "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363412/0B3A9528_hipguz.jpg?height=200&width=200"
  }))

  return (
    <div className="w-full max-w-8xl mx-auto px-4 py-32">
      <section className="mb-12">
        <h2 className="text-2xl font-bold mb-6 text-center ">Products We export </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {greenCoffee.map((coffee) => (
            <Card key={coffee.id} >
                <CardContent className="p-4 flex gap-2">
                <div className="flex flex-col items-start w-1/2">
                  <Image
                  src={coffee.image}
                  alt={`${coffee.name} coffee beans`}
                  width={200}
                  height={200}
                  className="rounded-lg mb-4"
                  loading="lazy"
                  />
                  <h3 className="font-semibold bg-green-400 p-2 rounded-sm">{coffee.name}</h3>
                  <p className="text-sm text-muted-foreground mt-2">Both <span className="bg-green-200 ">Roasted</span> and <span className="bg-green-200">Green</span></p>
                </div>
                <div className=" w-2/3 text-3 xl border-green-400 pl-4 border-l-2 text-center flex justify-center items-center">
                  <p className="text-sm">{coffee.description}</p>
                </div>
                </CardContent>
            </Card>
          ))}
        </div>
      </section>
    <section className="mb-12"></section>
    </div>
  )
}
