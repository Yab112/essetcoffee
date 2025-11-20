"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import Image from "next/image";
import { motion } from "framer-motion";

interface VideoInfo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  youtubeId?: string;
}

const videoGallery: VideoInfo[] = [
  {
    id: "1",
    title: "Our Story",
    description: "The journey of EssetCoffee from humble beginnings",
    thumbnail:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363424/0B3A9200_ncjxb6.jpg",
    youtubeId: "DOGY5_Rz1eM",
  },
  {
    id: "2",
    title: "Meet Our Founder",
    description: "The visionary behind EssetCoffee",
    thumbnail:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363426/photo_2024-11-24_14-13-51_azw2o2.jpg",
    youtubeId: "sTVav857b7s",
  },
  {
    id: "3",
    title: "Sustainable Practices",
    description: "Our commitment to ethical coffee production",
    thumbnail:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363426/DJI_0694_cul5sh.jpg",
    youtubeId: "hhw3A2haAFA",
  },
];

export default function AboutEssetCoffee() {
  const [currentVideo, setCurrentVideo] = useState<VideoInfo>(videoGallery[0]);

  return (
    <section className="py-20 bg-gradient-to-b from-white via-green-50/30 to-white">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center max-w-4xl mx-auto mb-16">
          <h2 className="text-sm font-semibold text-green-600 tracking-widest uppercase mb-3">
            Discover Our Story
          </h2>
          <h3 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4">
            <span className="text-gray-900">About</span>{" "}
            <span className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
              EssetCoffee
            </span>
          </h3>
          <div className="h-1 w-24 bg-gradient-to-r from-green-500 to-emerald-500 mx-auto rounded-full mb-6"></div>
          <p className="text-lg text-gray-600 leading-relaxed">
            From humble beginnings to global excellence - our journey in Ethiopian coffee
          </p>
        </div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-2 gap-12 items-start">

          {/* Left Column - Info Card */}
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
              {/* Header with gradient */}
              <div className="bg-gradient-to-br from-green-600 to-emerald-700 p-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
                <h4 className="text-3xl font-bold text-white relative z-10 mb-2">
                  Our Journey
                </h4>
                <div className="h-1 w-16 bg-white/50 rounded-full"></div>
              </div>

              {/* Content */}
              <div className="p-8">
                <p className="text-gray-700 leading-relaxed mb-6">
                  <span className="font-bold text-green-700">EssetCoffee</span> has run a successful business with partner company
                  <span className="font-semibold"> DMT Exports</span> with offices in Ethiopia and UAE in the export of
                  oil seeds, pulses and spices since <span className="font-semibold text-green-700">2004</span> before embarking in
                  coffee business in <span className="font-semibold text-green-700">2020</span>.
                </p>
                <p className="text-gray-700 leading-relaxed">
                  Since its inception, ESET has exported <span className="font-semibold">premium and commercial grade Ethiopian Arabica green
                  coffee</span> to Middle East, China, UK, and USA and recently launched its ground and roasted coffee having a presence in
                  major supermarkets and coffee shops.
                </p>

                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 mt-8 pt-6 border-t border-gray-200">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-green-600">2004</p>
                    <p className="text-xs text-gray-600 mt-1">Established</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-green-600">15+</p>
                    <p className="text-xs text-gray-600 mt-1">Countries</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-green-600">100%</p>
                    <p className="text-xs text-gray-600 mt-1">Quality</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Column - Video Section */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="space-y-6"
          >
            {/* Main Video Player */}
            <div className="relative rounded-2xl overflow-hidden shadow-2xl border-4 border-white bg-black aspect-video">
              {currentVideo.youtubeId && (
                <iframe
                  src={`https://www.youtube.com/embed/${currentVideo.youtubeId}?rel=0&modestbranding=1&showinfo=0&controls=1`}
                  className="absolute top-0 left-0 w-full h-full"
                  frameBorder="0"
                  allow="autoplay; encrypted-media"
                  allowFullScreen
                  title={currentVideo.title}
                ></iframe>
              )}
            </div>

            {/* Video Info */}
            <div className="bg-white rounded-xl p-4 shadow-md border border-gray-200">
              <h5 className="text-lg font-bold text-gray-900 mb-1">
                {currentVideo.title}
              </h5>
              <p className="text-sm text-gray-600">{currentVideo.description}</p>
            </div>

            {/* Video Thumbnails */}
            <div className="grid grid-cols-3 gap-4">
              {videoGallery.map((video) => (
                <motion.div
                  key={video.id}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setCurrentVideo(video)}
                  className={`relative aspect-video rounded-xl overflow-hidden cursor-pointer border-2 transition-all ${
                    currentVideo.id === video.id
                      ? "border-green-600 shadow-lg"
                      : "border-gray-200 hover:border-green-400"
                  }`}
                >
                  <Image
                    src={video.thumbnail}
                    alt={video.title}
                    fill
                    className="object-cover"
                  />
                  {/* Play Overlay */}
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center group-hover:bg-black/40 transition-colors">
                    <div className="bg-white/90 rounded-full p-2">
                      <Play className="w-4 h-4 text-green-600" fill="currentColor" />
                    </div>
                  </div>
                  {/* Active Indicator */}
                  {currentVideo.id === video.id && (
                    <div className="absolute top-2 right-2 bg-green-600 text-white text-xs px-2 py-1 rounded-full font-semibold">
                      Playing
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Bottom CTA */}
        
      </div>
    </section>
  );
}
