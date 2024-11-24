'use client'

import { useState, useEffect, useRef } from 'react'
import { FaYoutube, FaInstagram } from "react-icons/fa"
import { Play, Pause, X, Maximize, Minimize, Volume2, VolumeX } from 'lucide-react'
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"

interface VideoInfo {
  id: string
  title: string
  description: string
  thumbnail: string
  src: string
}

const videoGallery: VideoInfo[] = [
  {
    id: '1',
    title: 'Our Story',
    description: 'Learn about the journey of ESET Coffee from its humble beginnings to today.',
    thumbnail: '/family-7638972_1280.jpg',
    src: '/test.mp4'
  },
  {
    id: '2',
    title: 'Meet Our Founder',
    description: 'Get to know the visionary behind ESET Coffee and our mission.',
    thumbnail: '/coffee.jpg',
    src: '/test.mp4'
  },
  {
    id: '3',
    title: 'Sustainable Practices',
    description: 'Discover how we’re committed to ethical and sustainable coffee production.',
    thumbnail: '/coffee.png',
    src: '/smaplevideo.mp4'
  }
]

export default function CompanyInfo() {
  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [volume, setVolume] = useState(1)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showSocials, setShowSocials] = useState(true)
  const [isClient, setIsClient] = useState(false)
  const [currentVideo, setCurrentVideo] = useState<VideoInfo>(videoGallery[0])

  const videoRef = useRef<HTMLVideoElement>(null)
  const videoContainerRef = useRef<HTMLDivElement>(null)
  const progressRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setIsClient(true)
  }, [])

  const toggleVideo = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
      } else {
        videoRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  const toggleFullscreen = () => {
    if (videoContainerRef.current) {
      if (!document.fullscreenElement) {
        videoContainerRef.current.requestFullscreen()
        setIsFullscreen(true)
      } else {
        document.exitFullscreen()
        setIsFullscreen(false)
      }
    }
  }

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const volumeValue = parseFloat(e.target.value)
    if (videoRef.current) {
      videoRef.current.volume = volumeValue
      setVolume(volumeValue)
    }
  }

  const handleProgressChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = parseFloat(e.target.value)
    if (videoRef.current) {
      videoRef.current.currentTime = time
      setCurrentTime(time)
    }
  }

  useEffect(() => {
    const updateProgress = () => {
      if (videoRef.current) {
        setCurrentTime(videoRef.current.currentTime)
        setDuration(videoRef.current.duration)
        if (progressRef.current) {
          progressRef.current.value = videoRef.current.currentTime.toString()
        }
      }
    }

    const interval = setInterval(updateProgress, 1000)
    return () => clearInterval(interval)
  }, [])

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted
      setIsMuted(!isMuted)
    }
  }

  const changeVideo = (video: VideoInfo) => {
    setCurrentVideo(video)
    setIsPlaying(true) 
  
    if (videoRef.current) {
      videoRef.current.load()
      videoRef.current.play() 
    }
  }
  

  if (!isClient) {
    return null
  }

  return (
    <div className="bg-gradient-to-b from-green-50 to-white min-h-screen mt-10">
      <div className="container mx-auto px-4 py-32">
        <div className="grid md:grid-cols-2 gap-8 items-start">
          <div>
            <Card className="bg-white/80 backdrop-blur-sm mb-8">
              <CardContent className="p-6">
                <h2 className="text-2xl font-bold mb-4">About ESET Coffee</h2>
                <p className="text-gray-600 mb-4">
                  ESET Coffee was founded in 2010 with a passion for delivering the finest, ethically sourced coffee to our customers. Our journey began in the lush coffee plantations of South America and has since expanded to include partnerships with farmers across the globe.
                </p>
              </CardContent>
            </Card>
            <div className="mt-8 grid grid-cols-3 gap-4">
                    {videoGallery.map((video) => (
                        <Card key={video.id} className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => changeVideo(video)}>
                        <div className="relative aspect-video">
                            <img src={video.thumbnail} alt={video.title} className="w-full h-full object-cover rounded-t-lg" />
                            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                            <Play className="h-8 w-8 text-white" />
                            </div>
                        </div>
                        <CardContent className="p-4">
                            <h3 className="text-lg font-semibold text-gray-800">{video.title}</h3>
                            <p className="text-sm text-gray-600 mt-1">{video.description}</p>
                        </CardContent>
                        </Card>
                    ))}
            </div>

          </div>

          <div>
            <div
              ref={videoContainerRef}
              className={`relative rounded-lg overflow-hidden shadow-xl w-full h-[500px]`}
            >
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                poster={currentVideo.thumbnail}
                aria-label={currentVideo.title}
              >
                <source src={currentVideo.src} type="video/mp4" />
                Your browser does not support the video tag.
              </video>

              <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                <Button
                  variant="outline"
                  size="icon"
                  className="w-16 h-16 rounded-full bg-white/80 hover:bg-white transition-colors"
                  onClick={toggleVideo}
                  aria-label={isPlaying ? "Pause video" : "Play video"}
                >
                  {isPlaying ? (
                    <Pause className="h-8 w-8 text-green-600" />
                  ) : (
                    <Play className="h-8 w-8 text-green-600" />
                  )}
                </Button>
              </div>

              <Button
                variant="outline"
                size="icon"
                className="absolute top-2 right-2 bg-white/80 hover:bg-white transition-colors"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
              >
                {isFullscreen ? (
                  <Minimize className="h-4 w-4 text-green-600" />
                ) : (
                  <Maximize className="h-4 w-4 text-green-600" />
                )}
              </Button>

              <Button
                variant="outline"
                size="icon"
                className="absolute top-2 left-2 bg-white/80 hover:bg-white transition-colors"
                onClick={toggleMute}
                aria-label={isMuted ? "Unmute video" : "Mute video"}
              >
                {isMuted ? (
                  <VolumeX className="h-4 w-4 text-green-600" />
                ) : (
                  <Volume2 className="h-4 w-4 text-green-600" />
                )}
              </Button>

              <input
                type="range"
                ref={progressRef}
                className="absolute bottom-4 left-4 right-4"
                min="0"
                max={duration}
                value={currentTime}
                onChange={handleProgressChange}
              />
            </div>

            
          </div>
        </div>
      </div>
    </div>
  )
}
