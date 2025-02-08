"use client";

import { useState, useEffect, useRef } from "react";
import {
  Play,
  Pause,
  Maximize,
  Minimize,
  Volume2,
  VolumeX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { motion } from "framer-motion";
import Image from "next/image";

interface VideoInfo {
  id: string;
  title: string;
  description: string;
  thumbnail: string;
  src: string;
  isYouTube?: boolean;
  youtubeId?: string;
}

const videoGallery: VideoInfo[] = [
  {
    id: "1",
    title: "Our Story",
    description:
      "Learn about the journey of ESET Coffee from its humble beginnings to today.",
    thumbnail:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363424/0B3A9200_ncjxb6.jpg",
    src: "",
    isYouTube: true,
    youtubeId: "DOGY5_Rz1eM",
  },
  {
    id: "2",
    title: "Meet Our Founder",
    description:
      "Get to know the visionary behind ESET Coffee and our mission.",
    thumbnail:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363426/photo_2024-11-24_14-13-51_azw2o2.jpg",
    src: "",
    isYouTube: true,
    youtubeId: "sTVav857b7s?si=loGtU1wB5L7W41IM",
  },
  {
    id: "3",
    title: "Sustainable Practices",
    description:
      "Discover how we’re committed to ethical and sustainable coffee production.",
    thumbnail:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363426/DJI_0694_cul5sh.jpg",
    src: "",
    isYouTube: true,
    youtubeId: "hhw3A2haAFA",
  },
];

export default function CompanyInfo() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isClient, setIsClient] = useState(false);
  const [currentVideo, setCurrentVideo] = useState<VideoInfo>(videoGallery[0]);

  const videoRef = useRef<HTMLVideoElement>(null);
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const toggleVideo = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
      setCurrentTime(time);
    }
  };

  useEffect(() => {
    const updateProgress = () => {
      if (videoRef.current) {
        setCurrentTime(videoRef.current.currentTime);
        setDuration(videoRef.current.duration);
        if (progressRef.current) {
          progressRef.current.value = videoRef.current.currentTime.toString();
        }
      }
    };

    const interval = setInterval(updateProgress, 1000);
    return () => clearInterval(interval);
  }, []);

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const changeVideo = (video: VideoInfo) => {
    setCurrentVideo(video);
    setIsPlaying(false);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.load();
      if (!video.isYouTube) {
        videoRef.current.play();
        setIsPlaying(true);
      }
    }
  };

  if (!isClient) {
    return null;
  }

  return (
    <div className="bg-gradient-to-b from-green-50 to-white min-h-screen mt-10">
      <div className="px-4 py-8 md:px-12 md:py-16 lg:px-24 lg:py-32">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-16 items-start">
          <motion.div
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            whileInView={{ scale: 1.05 }}
          >
            <Card className="bg-gradient-to-tr from-green-900 to-green-900 mb-8">
              <CardContent className="p-6">
                <h2 className="text-3xl md:text-5xl font-bold mb-4 text-center text-white">
                  ESET Coffee
                </h2>
                <motion.p
                  className="text-gray-100 mb-4 mx-4 md:mx-12 border-l border-y-white p-2"
                  whileInView={{ opacity: 1, y: 0 }}
                  initial={{ opacity: 0, y: 10 }}
                  transition={{ duration: 0.6 }}
                >
                  ESET COFFEE has run a successful business with partner company
                  DMT exports with offices in Ethiopia and UAE in the export of
                  oil seeds, pulses and spices since 2004 before embarking in
                  coffee business in 2020. Since its inception, ESET has
                  exported premium and commercial grade Ethiopian Arabica green
                  coffee to Middle East, China, UK, and USA and recently
                  launched its ground and roasted coffee having a presence in
                  major supermarkets and coffee shops.
                </motion.p>
              </CardContent>
            </Card>
            <motion.div
              className="flex flex-nowrap overflow-x-auto gap-4 w-full"
              whileInView={{ opacity: 1, scale: 1 }}
              initial={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.5 }}
              style={{WebkitScrollSnapType: 'x mandatory'}}
            >
              {videoGallery.map((video) => (
                <motion.div
                  key={video.id}
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5 }}
                  whileHover={{ scale: 1.05, rotate: 1 }}
                  className="min-w-[250px] sm:min-w-[300px] md:min-w-[350px] lg:min-w-[400px] h-auto flex items-center"
                >
                  <Card
                    className="cursor-pointer transition-shadow w-full"
                    onClick={() => changeVideo(video)}
                  >
                    <div className="relative aspect-video">
                      <Image
                        src={video.thumbnail}
                        alt={video.title}
                        layout="fill"
                        objectFit="cover"
                        className="rounded-t-lg"
                      />
                      <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                        <Play className="h-8 w-8 text-white" />
                      </div>
                    </div>
                    <CardContent className="p-2">
                      <p className="text-sm font-semibold text-gray-800">
                        {video.title}
                      </p>
                      <p className="text-sm text-gray-600 mt-1 hidden sm:block">
                        {video.description}
                      </p>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
            <div>
              <h3 className="text-2xl font-bold text-green-900 mt-8 mb-4">
                {currentVideo.title}
              </h3>
              <p className="text-gray-700">{currentVideo.description}</p>
            </div>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8 }}
            whileInView={{ scale: 1.02 }}
          >
            <div
              ref={videoContainerRef}
              className="relative rounded-lg overflow-hidden w-full h-64 sm:h-96 md:h-[40rem] lg:h-[50rem]"
            >
              {currentVideo.isYouTube ? (
                <iframe
                  src={`https://www.youtube.com/embed/${
                    currentVideo.youtubeId
                  }??autoplay=${isPlaying ? 1 : 0}&rel=0&modestbranding=3&showinfo=0&controls=1&disablekb=0&iv_load_policy=3`}
                  className="absolute top-0 left-0 w-full h-full"
                  frameBorder="0"
                  allow="autoplay; encrypted-media"
                  allowFullScreen
                  allowTransparency
                  title={currentVideo.title}
                ></iframe>
              ) : (
                <motion.video
                  ref={videoRef}
                  className="w-full h-full object-cover"
                  poster={currentVideo.thumbnail}
                  aria-label={currentVideo.title}
                  whileHover={{ scale: 1.02 }}
                  whileInView={{ scale: 1.02 }}
                >
                  <source src={currentVideo.src} type="video/mp4" />
                  Your browser does not support the video tag.
                </motion.video>
              )}

              {!currentVideo.isYouTube && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                  <Button
                    variant="outline"
                    size="icon"
                    className="w-16 h-16 rounded-full bg-white/80 hover:bg-white transition-colors"
                    onClick={toggleVideo}
                  >
                    {isPlaying ? (
                      <Pause className="h-8 w-8 text-green-600" />
                    ) : (
                      <Play className="h-8 w-8 text-green-600" />
                    )}
                  </Button>
                </div>
              )}


              {!currentVideo.isYouTube && (
                <Button
                  variant="outline"
                  size="icon"
                  className="absolute top-2 left-2 bg-white/80 hover:bg-white transition-colors"
                  onClick={toggleMute}
                >
                  {isMuted ? (
                    <VolumeX className="h-4 w-4 text-green-600" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-green-600" />
                  )}
                </Button>
              )}

              {!currentVideo.isYouTube && (
                <input
                  type="range"
                  ref={progressRef}
                  className="absolute bottom-4 left-4 right-4"
                  min="0"
                  max={duration}
                  value={currentTime}
                  onChange={handleProgressChange}
                />
              )}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
