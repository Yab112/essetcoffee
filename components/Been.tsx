import React from 'react';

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
      <img
        src="/coffee.png"
        alt="Coffee beans"
        className="w-full h-full object-cover"
        style={{ opacity: 1 }}
      />
    </div>
  );
};

export default Been;
