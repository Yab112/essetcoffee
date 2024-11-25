'use client';

import { useEffect, useState } from 'react';
import CountUp from 'react-countup';
import CustomeButton from './CustomeButton';
import Image from 'next/image';

export default function Hero() {
  const [isImageLoaded, setIsImageLoaded] = useState(false);

  useEffect(() => {
    setIsImageLoaded(true);
  }, []);

  return (
    <div className="bg-white min-h-screen mt-20 relative">
      <div className="absolute -bottom-24 -left-3.5 w-[35%] h-auto z-0">
        <Image 
          src="/coffee-2156978.png" 
          alt="Coffee Bean" 
          layout="responsive" 
          width={100} 
          height={100} 
          objectFit="contain" 
        />
      </div>
      <main className="container mx-auto px-4 py-12 lg:py-24 flex flex-col items-center text-center z-10">
        {/* Video Section */}
        <div className="flex flex-col lg:flex-row items-center lg:space-x-12">
          <div className="lg:w-1/2">
            <h1 className="text-4xl lg:text-5xl font-bold mb-4 leading-tight">
              Premium Coffee Exported Worldwide
            </h1>
            <p className="text-xl text-gray-600 mb-6">
              Bringing the finest coffee beans to your doorstep
            </p>
            <CustomeButton content='Explore Product' />
          </div>
          <div className="lg:w-1/2 mb-8 lg:mb-0">
            {isImageLoaded && (
              <Image
                src="/esset_owner_good.jpg"
                alt="Background"
                layout="responsive"
                width={500} 
                height={500} 
                className="rounded-lg object-cover"
              />
            )}
          </div>
        </div>

        {/* Counter Section */}
        <div className="flex flex-col lg:flex-row items-start gap-8 mt-16 align-baseline ml-10">
          <div>
            <h2 className="text-6xl font-bold text-green-600">
              <CountUp end={200} duration={3} />
            </h2>
            <p className="text-xl text-gray-700 mt-2 font-mono">Employees</p>
          </div>
          
          <div>
            <h2 className="text-6xl font-bold text-green-600">
              <CountUp end={15} duration={3} />
            </h2>
            <p className="text-xl text-gray-700 mt-2 font-mono">Coffee Types Exported</p>
          </div>
          
          <div>
            <h2 className="text-6xl font-bold text-green-600">
              <CountUp end={50} duration={3} />
            </h2>
            <p className="text-xl text-gray-700 mt-2 font-mono">Countries Exported To</p>
          </div>
        </div>
      </main>
      <div
        className="absolute top-0 right-0 w-1/3 h-full bg-cover bg-no-repeat"
        style={{
          backgroundImage: "url('/path/to/coffee-plant-image.jpg')", 
          backgroundPosition: 'center',
          opacity: 0.3, 
          zIndex: -1, 
        }}
      />
    </div>
  );
}
