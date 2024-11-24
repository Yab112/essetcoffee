import Image from "next/image"

export default function Component() {
  return (
    <div className="container mx-auto px-4 py-12">
      <div className="grid lg:grid-cols-2 gap-8 items-start">
        <div className="space-y-4">
          <h2 className="text-4xl font-bold tracking-tight">Our people</h2>
          <p className="text-muted-foreground">
            Quasi est quaerat. Sit molestiae et. Provident ad dolorem occaecati eos iste. Soluta rerum quidem minus ut molestiae velit error quod. Excepturi quidem expedita molestias quas.
          </p>
          <p className="text-muted-foreground">
            Anim aute id magna aliqua ad ad non deserunt sunt. Qui irure qui lorem cupidatat commodo. Elit sunt amet fugiat veniam occaecat fugiat. Quasi aperiam sit non sit neque reprehenderit.
          </p>
        </div>

        {/* Image Grid */}
        <div className="grid grid-cols-12 gap-4">
          {/* Top Right Large Image */}
          <div className="col-span-12 lg:col-span-8 lg:col-start-5">
            <div className="relative aspect-[4/3] rounded-lg overflow-hidden">
              <Image
                src="/coffee.jpg"
                alt="Tea field workers harvesting tea leaves"
                fill
                className="object-cover"
                loading="lazy"
              />
            </div>
          </div>

          {/* Middle Left Small Image */}
          <div className="col-span-6 lg:col-span-4">
            <div className="relative aspect-square rounded-lg overflow-hidden">
              <Image
                src="/leaf.jpeg"
                alt="Tea field worker in traditional hat"
                fill
                className="object-cover"
                loading="lazy"
              />
            </div>
          </div>

          {/* Middle Large Image */}
          <div className="col-span-12 lg:col-span-8">
            <div className="relative aspect-[16/9] rounded-lg overflow-hidden">
              <Image
                src="/coffee.jpg"
                alt="Tea field panorama with workers"
                fill
                className="object-cover"
                loading="lazy"
              />
            </div>
          </div>

          {/* Bottom Right Small Image */}
          
        </div>
      </div>
    </div>
  )
}
