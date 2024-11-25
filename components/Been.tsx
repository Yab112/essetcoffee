import React from 'react';
import Image from 'next/image';

const Been = ({ backgroundColor = 'transparent', size = '40' }) => {
  return (
    <div
      className="absolute top-0 left-0"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor: backgroundColor,
      }}
    >
      <Image
        src="/coffee.png"
        alt="Coffee beans"
        layout="fill" // Ensures the image fills its parent container
        objectFit="cover" // Mimics `object-cover` behavior
        style={{ opacity: 1 }}
      />
    </div>
  );
};

export default Been;
