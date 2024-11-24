"use client"
import { ReactNode } from 'react'
import Image from 'next/image'
import { motion } from 'framer-motion'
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
    <motion.div 
      className="max-w-sm mx-auto bg-white rounded-lg overflow-hidden shadow-lg"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <div className="relative">
        <motion.div 
          className="absolute inset-0 border-8 border-green-500 rounded-lg"
          initial={{ scale: 0.9 }}
          animate={{ scale: 1 }}
          transition={{ delay: 0.2, duration: 0.3 }}
        ></motion.div>
        <motion.div 
          className="relative z-10 aspect-[3/4] overflow-hidden rounded-lg"
          whileHover={{ scale: 1.05 }}
          transition={{ type: "spring", stiffness: 300, damping: 10 }}
        >
          <Image
            src={imageSrc}
            alt={name}
            layout="fill"
            objectFit="cover"
            className="rounded-lg"
          />
        </motion.div>
      </div>
      <motion.div 
        className="p-6"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.3 }}
      >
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
      </motion.div>
    </motion.div>
  )
}
