"use client"
import Image from "next/image";

export default function Component() {
  return (
    <div className="container mx-auto px-6 py-20">
      {/* Header */}
      <div className="text-center max-w-4xl mx-auto mb-16">
        <h2 className="text-sm font-semibold text-green-600 tracking-widest uppercase mb-3">
          The Heart of Our Business
        </h2>
        <h3 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4">
          <span className="text-gray-900">Who&apos;s Behind</span>{" "}
          <span className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
            Our Success?
          </span>
        </h3>
        <div className="h-1 w-24 bg-gradient-to-r from-green-500 to-emerald-500 mx-auto rounded-full mb-6"></div>
        <p className="text-lg text-gray-600 leading-relaxed">
          Dedicated people connecting coffee-growing communities with the world
        </p>
      </div>

  <div className="grid lg:grid-cols-2 gap-8 items-center">
    {/* Left Text Content */}
    <div className="space-y-6">
      <p className="text-lg text-gray-600 leading-relaxed">
        Behind every cup of coffee lies a story of <span className="font-semibold">dedication</span> and <span className="font-semibold">craftsmanship</span>. 
        Our team—from expert farmers to quality specialists and global partners—works together to bring you exceptional coffee from bean to brew.
      </p>
      <p className="text-lg text-gray-600 leading-relaxed">
        We connect coffee-growing communities with the world, building <span className="font-semibold">trust</span>, 
        ensuring <span className="font-semibold">quality</span>, and supporting a more <span className="font-semibold text-green-600">sustainable future</span> for all.
      </p>
    </div>

    {/* Right Image Grid */}
    <div className="grid grid-cols-12 gap-4">
      {/* Large Top Image */}
      <div className="col-span-12 lg:col-span-8 lg:col-start-5">
        <div className="relative aspect-[4/3] rounded-lg overflow-hidden shadow-lg">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365042/farm_7_vtat8p.jpg"
            alt="Coffee farmers working together"
            fill
            className="object-cover"
            loading="lazy"
          />
        </div>
      </div>

      {/* Small Left Image */}
      <div className="col-span-6 lg:col-span-4">
        <div className="relative aspect-square rounded-lg overflow-hidden shadow-md">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375935/on_farm_1_d8r2sp.webp"
            alt="Farmer harvesting coffee beans"
            fill
            className="object-cover"
            loading="lazy"
          />
        </div>
      </div>

      {/* Large Bottom Image */}
      <div className="col-span-12 lg:col-span-8">
        <div className="relative aspect-[16/9] rounded-lg overflow-hidden shadow-lg">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354082/sset_logo_with_cups_fqkzsq.jpg"
            alt="Quality control in coffee production"
            fill
            className="object-cover"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  </div>
</div>
  );
}
