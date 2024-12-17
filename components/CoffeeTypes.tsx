"use client"
import React, { useRef, useEffect, useState } from 'react';

const coffeeTypes = [
  { name: 'Sidama', description: 'Complex floral and citrus aroma, medium and smooth body' },
  { name: 'Yirgachefe', description: 'Medium body, herbal notes, citrusy' },
  { name: 'Limmu', description: 'Delicate, earthy, chocolate and floral' },
  { name: 'Guji', description: 'Balanced body with floral notes and rich citrus flavour' },
  { name: 'Jimma', description: 'Fruity with cocoa and tea notes' },
  { name: 'Harrar', description: 'Bold and full bodied, fruity, creamy' },
  { name: 'Nekempti', description: 'Bold and full bodied, fruity, creamy' },
  { name: 'Kaffa', description: 'Delicate coffee with sweet flavours and chocolate aromas' },
];


export default function InfiniteScrollCards() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const scrollContainer = scrollRef.current;
    if (scrollContainer) {
      const scrollWidth = scrollContainer.scrollWidth;
      let scrollPos = 0;
      let animationFrameId: number;

      const scroll = () => {
        if (!isHovered) {
          scrollPos += 0.5;
          if (scrollPos >= scrollWidth / 2) {
            scrollPos = 0;
          }
          scrollContainer.scrollLeft = scrollPos;
        }
        animationFrameId = requestAnimationFrame(scroll);
      };

      animationFrameId = requestAnimationFrame(scroll);

      return () => {
        cancelAnimationFrame(animationFrameId);
      };
    }
  }, [isHovered]);

  return (
    <div 
      className="w-full overflow-hidden bg-green-50 py-8"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div ref={scrollRef} className="flex overflow-x-hidden">
        {[...Array(2)].map((_, index) => (
          <div key={index} className="flex space-x-4 mr-4">
            {coffeeTypes.map((coffee, coffeeIndex) => (
              <div
                key={`${index}-${coffeeIndex}`}
                className="w-64 flex-shrink-0 bg-white rounded-lg shadow-md overflow-hidden transition-all duration-300 ease-in-out transform hover:scale-105 hover:shadow-lg border-2 border-green-200"
              >
                <div className="p-4 h-full flex flex-col">
                  <h3 className="text-xl font-semibold text-green-800 mb-2">{coffee.name}</h3>
                  <p className="text-green-600 flex-grow">{coffee.description}</p>
                  <div className="mt-4 bg-green-100 rounded-full px-3 py-1 text-sm text-green-800 inline-block self-start">
                    Premium Export
                  </div>
                </div>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

