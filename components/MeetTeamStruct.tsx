"use client"
import Image from 'next/image'
import { FaTwitter, FaLinkedin, FaGithub } from 'react-icons/fa'

interface MeetTeamStructProps {
  name: string
  title: string
  description: string
  imageSrc: string
  socialLinks: {
    twitter?: string
    linkedin?: string
    github?: string
  }
}

export default function MeetTeamStruct({
  name,
  title,
  description,
  imageSrc,
  socialLinks
}: MeetTeamStructProps) {
  return (
    <div className="max-w-sm mx-auto bg-white rounded-lg overflow-hidden shadow-lg">
      <div className="relative">
        <div className="absolute inset-0 border-8 border-green-500 rounded-lg"></div>
        <div className="relative z-10 aspect-[3/4] overflow-hidden rounded-lg hover:scale-105 transition-transform">
          <Image
            src={imageSrc}
            alt={name}
            layout="fill"
            objectFit="cover"
            className="rounded-lg"
          />
        </div>
      </div>
      <div className="p-6">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-2xl font-semibold text-green-700">{name}</h2>
          <div className="flex space-x-2">
            {socialLinks.twitter && (
              <a href={socialLinks.twitter} target="_blank" rel="noopener noreferrer" className="text-green-500 hover:text-green-600">
                <FaTwitter size={20} />
              </a>
            )}
            {socialLinks.linkedin && (
              <a href={socialLinks.linkedin} target="_blank" rel="noopener noreferrer" className="text-green-500 hover:text-green-600">
                <FaLinkedin size={20} />
              </a>
            )}
            {socialLinks.github && (
              <a href={socialLinks.github} target="_blank" rel="noopener noreferrer" className="text-green-500 hover:text-green-600">
                <FaGithub size={20} />
              </a>
            )}
          </div>
        </div>
        <p className="text-green-600 mb-4">{title}</p>
        <p className="text-green-800">{description}</p>
      </div>
    </div>
  )
}
