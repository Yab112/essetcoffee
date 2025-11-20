"use client";
import Image from "next/image";

export default function Component() {
  return (
    <div className="container mx-auto px-4 py-12">
      {/* Header */}
      <div className="text-center max-w-4xl mx-auto mb-16">
        <h2 className="text-sm font-semibold text-green-600 tracking-widest uppercase mb-3">
          Our Mission
        </h2>
        <h3 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4">
          <span className="text-gray-900">Passionate Coffee</span>{" "}
          <span className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
            Experts
          </span>
        </h3>
        <div className="h-1 w-24 bg-gradient-to-r from-green-500 to-emerald-500 mx-auto rounded-full mb-6"></div>
        <p className="text-lg text-gray-600 leading-relaxed">
          Building a sustainable future for coffee trade, connecting growers with global markets
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-12 items-center">
        <div>
          <div className="relative p-6 bg-white rounded-2xl shadow-lg border border-gray-200 max-w-3xl mx-auto">
            <div className="absolute -top-3 -left-3 w-16 h-16 bg-green-600 rounded-lg rotate-12"></div>
            <blockquote className="relative border-l-4 border-green-600 pl-6 text-gray-700">
              <h4 className="text-2xl font-bold leading-tight mb-4 text-gray-900">
                We are a passionate team of coffee enthusiasts and experts
              </h4>
              <p className="text-base text-gray-600 mb-4">
                working globally to bring the finest coffee exports to the
                world. Our commitment lies in building a sustainable future for
                the coffee trade, connecting growers with markets, and
                delivering quality you can trust.
              </p>
              <p className="text-base text-gray-600">
                From bean to cup, we value every step—ensuring excellence,
                transparency, and authenticity in every export. Together, we&apos;re
                shaping the future of coffee commerce, one shipment at a time.
              </p>
            </blockquote>
          </div>
        </div>

        <div className="relative h:auto sm:h-[400px] rounded-lg overflow-hidden">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363400/0B3A9561_qsrrx8.jpg"
            alt="Tea field workers harvesting tea leaves"
            fill
            className="object-cover hover:scale-105 transition-transform"
            loading="lazy"
          />
        </div>
      </div>
    </div>
  );
}
