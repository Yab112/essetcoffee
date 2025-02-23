'use client';
import { InlineWidget } from 'react-calendly';
import { useEffect } from 'react';

const CalendlyWidget = () => {
  useEffect(() => {
    // Optional: Add any viewport resize handlers if needed
  }, []);

  return (
    <div className="min-h-screen w-screen bg-green-50 py-8 px-2 sm:px-6 lg:px-8 ">
        <div className="h-[600px] w-full p-4 sm:h-[700px] sm:p-6 md:p-8 my-12 sm:my-2">
          <InlineWidget
            url={process.env.NEXT_PUBLIC_CALENDLY_URL}
            styles={{
              height: '100%',
              width: '100%',
            }}
            pageSettings={{
              backgroundColor: '10b981',
              hideEventTypeDetails: false,
              hideLandingPageDetails: false,
              primaryColor: 'ffffff',
              textColor: 'fffff'
            }}
          />
      </div>
    </div>
  );
};

export default CalendlyWidget;