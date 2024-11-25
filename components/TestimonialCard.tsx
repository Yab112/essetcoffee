import React from 'react'
import { Star } from 'lucide-react'
import Image from 'next/image'

interface TestimonialProps {
  image: string
  name: string
  text: string
  location: string
}

const TestimonialCard: React.FC<TestimonialProps> = ({ image, name, text, location }) => (
  <div className="flex flex-col items-center p-6 bg-white rounded-lg shadow-md">
    <Image
      src={image}
      alt={name}
      width={64} // equivalent to 16x4 (w-16 in Tailwind CSS)
      height={64} // equivalent to 16x4 (h-16 in Tailwind CSS)
      className="rounded-full mb-4"
    />
    <div className="flex mb-2">
      {[...Array(5)].map((_, i) => (
        <Star key={i} className="w-5 h-5 fill-current text-green-500" />
      ))}
    </div>
    <p className="text-center text-gray-600 mb-4">{text}</p>
    <h3 className="font-semibold">{name}</h3>
    <p className="text-sm text-gray-500">{location}</p>
    <div className="mt-2 px-3 py-1 bg-green-100 text-green-800 text-xs font-semibold rounded-full">
      Testimonial
    </div>
  </div>
)

export default TestimonialCard
