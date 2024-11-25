import Image from "next/image"

export default function Component() {
  
return (
    <div className="container mx-auto px-4 py-12">
      <div className="grid lg:grid-cols-2 gap-12 items-center mb-20">
        <div>
          <h1 className="text-4xl font-bold leading-tight mb-6">
            We are a passionate group of people working from around the world to build the future of ecommerce.
          </h1>
          <p className="text-muted-foreground">
            Anim aute id magna aliqua ad ad non deserunt sunt. Qui irure qui lorem cupidatat commodo. Elit sunt amet fugiat veniam occaecat fugiat aliqua. Anim aute id magna aliqua ad ad non deserunt sunt. Qui irure qui lorem cupidatat commodo.
          </p>
        </div>
        <div className="relative h-[400px] rounded-lg overflow-hidden">
          <Image
            src="/leaf.jpeg"
            alt="Tea field workers harvesting tea leaves"
            fill
            className="object-cover"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  )
}