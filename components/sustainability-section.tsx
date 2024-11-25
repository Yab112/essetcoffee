import React from 'react'
import { Leaf, Users, Recycle, Coffee, Sun, Droplet } from 'lucide-react'

const SustainabilitySection = () => {
  return (
    <section className="py-32 bg-green-10 h-screen lg:mb-0 mb-64 items-center">
      <div className="container mx-auto px-4">
        <h2 className="text-4xl font-bold text-center mb-12 text-black">Sustainability & Ethical Practices</h2>
        
        <div className="grid md:grid-cols-2 gap-8">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-xl font-semibold mb-4 flex items-center text-green-700">
              <Leaf className="mr-2" />
              Eco-Friendly Farming Methods
            </h3>
            <ul className="space-y-4">
              <li className="flex items-start">
                <Sun className="mr-2 text-yellow-500 flex-shrink-0" />
                <span>Solar-powered processing facilities</span>
              </li>
              <li className="flex items-start">
                <Droplet className="mr-2 text-blue-500 flex-shrink-0" />
                <span>Water-efficient irrigation systems</span>
              </li>
              <li className="flex items-start">
                <Recycle className="mr-2 text-green-500 flex-shrink-0" />
                <span>Composting and organic fertilizer use</span>
              </li>
            </ul>
          </div>
          
          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="text-xl font-semibold mb-4 flex items-center text-green-700">
              <Users className="mr-2" />
              Support for Coffee Farmers
            </h3>
            <ul className="space-y-4">
              <li className="flex items-start">
                <Coffee className="mr-2 text-brown-500 flex-shrink-0" />
                <span>Fair trade partnerships ensuring living wages</span>
              </li>
              <li className="flex items-start">
                <Users className="mr-2 text-indigo-500 flex-shrink-0" />
                <span>Community development programs</span>
              </li>
              <li className="flex items-start">
                <Leaf className="mr-2 text-green-500 flex-shrink-0" />
                <span>Training in sustainable farming practices</span>
              </li>
            </ul>
          </div>
        </div>
        
        <div className="mt-12">
          <h3 className="text-3xl font-semibold mb-6 text-center text-black">Our Impact</h3>
          <div className="flex flex-wrap justify-center gap-12 mt-12">
            {[
              { icon: <Coffee className="text-brown-500" />, value: '5,000+', label: 'Farmers Supported' },
              { icon: <Leaf className="text-green-500" />, value: '10,000', label: 'Acres of Sustainable Farming' },
              { icon: <Recycle className="text-blue-500" />, value: '30%', label: 'Reduction in Water Usage' },
            ].map((stat, index) => (
              <div key={index} className="text-center">
                <div className="mb-2">{stat.icon}</div>
                <div className="text-5xl font-bold text-green-800">{stat.value}</div>
                <div className="text-xl text-green-600">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default SustainabilitySection

