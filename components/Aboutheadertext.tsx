import Image from "next/image";

export default function Component() {
  return (
    <div className="container mx-auto  px-4 py-12">
      <div className="grid lg:grid-cols-2 gap-12 items-center mb-20">
        <div>
          <div className="relative p-6 bg-gray-100 rounded-lg shadow-md max-w-3xl mx-auto">
            <div className="absolute -top-4 -left-4 w-20 h-20 bg-green-600 rotate-[30deg]"></div>
            <blockquote className="relative border-l-4 border-green-600 pl-6 italic text-gray-700">
              <h1 className="text-2xl font-bold leading-tight font-serif mb-2">
                We are a passionate team of coffee enthusiasts and experts,
              </h1>
              <p className="text-md text-green-500">
                working globally to bring the finest coffee exports to the
                world. Our commitment lies in building a sustainable future for
                the coffee trade, connecting growers with markets, and
                delivering quality you can trust.
              </p>
            </blockquote>
          <p className="text-muted-foreground mt-4 ml-3">
            From bean to cup, we value every step—ensuring excellence,
            transparency, and authenticity in every export. Together, we’re
            shaping the future of coffee commerce, one shipment at a time.
          </p>
          </div>

        </div>
        <div className="relative h-[400px] rounded-lg overflow-hidden">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363400/0B3A9561_qsrrx8.jpg"
            alt="Tea field workers harvesting tea leaves" 
            fill
            className="object-cover"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
}
