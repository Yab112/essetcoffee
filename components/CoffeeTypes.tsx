'use client';

import React from 'react';

const coffeeTypes = [
  "Espresso",
  "Latte",
  "Cappuccino",
  "Americano",
  "Macchiato",
  "Mocha",
  "Flat White",
  "Irish Coffee",
  "Affogato",
];

export default function CoffeeTypesMarquee() {
  return (
    <section className="py-16 bg-green-100 overflow-hidden my-12">
      <div className="relative w-full h-16">
        {/* First set of coffee types */}
        <div className="absolute whitespace-nowrap animate-marquee">
          {coffeeTypes.map((coffee, index) => (
            <span
              key={index}
              className="text-3xl lg:text-4xl font-semibold mx-6 text-gray-700"
            >
              {coffee}
            </span>
          ))}
        </div>
        {/* Second set for seamless transition */}
        <div className="absolute whitespace-nowrap animate-marquee second">
          {coffeeTypes.map((coffee, index) => (
            <span
              key={index + coffeeTypes.length}
              className="text-3xl lg:text-4xl font-semibold mx-6 text-gray-700"
            >
              {coffee}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
