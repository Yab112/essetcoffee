import React from 'react'
import { Button } from "@/components/ui/button"
import { Twitter, Facebook, Instagram, Linkedin } from 'lucide-react'
import Been from './Been';

interface TeamMember {
  name: string;
  position: string;
  bio: string;
  image: string;
  bgColor: string;
  socialMedia: {
    twitter?: string;
    facebook?: string;
    instagram?: string;
    linkedin?: string;
  };
}

const teamMembers: TeamMember[] = [
  {
    name: "Bonnie Green",
    position: "Senior Front-End Developer",
    bio: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc vulputate libero et velit interdum, ac aliquet odio mattis.",
    image: "/coffee.jpg?height=400&width=400",
    bgColor: "bg-green-500",
    socialMedia: {
      twitter: "#",
      facebook: "#",
      linkedin: "#"
    }
  },
  {
    name: "Bonnie Green",
    position: "Senior Front-End Developer",
    bio: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc vulputate libero et velit interdum, ac aliquet odio mattis.",
    image: "/coffee.jpg?height=400&width=400",
    bgColor: "bg-green-200",
    socialMedia: {
      twitter: "#",
      facebook: "#",
      instagram: "#",
      linkedin: "#"
    }
  },
  {
    name: "Bonnie Green",
    position: "Senior Front-End Developer",
    bio: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc vulputate libero et velit interdum, ac aliquet odio mattis.",
    image: "/coffee.jpg?height=400&width=400",
    bgColor: "bg-green-400",
    socialMedia: {
      twitter: "#",
      facebook: "#",
      instagram: "#",
      linkedin: "#"
    }
  },
  {
    name: "Bonnie Green",
    position: "Senior Front-End Developer",
    bio: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc vulputate libero et velit interdum, ac aliquet odio mattis.",
    image: "/coffee.jpg?height=400&width=400",
    bgColor: "bg-green-100",
    socialMedia: {
      twitter: "#",
      facebook: "#",
      instagram: "#",
      linkedin: "#"
    }
  }
]

const TeamMemberCard: React.FC<{ member: TeamMember }> = ({ member }) => (
  <div className="bg-white rounded-lg shadow-md overflow-hidden transition-transform duration-300 hover:scale-105">
    <div className={`${member.bgColor} h-48`}>
      <img src={member.image} alt={member.name} className="w-full h-full object-cover mix-blend-overlay" />
    </div>
    <div className="p-4">
      <h3 className="text-xl font-semibold text-green-800">{member.name}</h3>
      <p className="text-sm text-green-600">{member.position}</p>
      <p className="mt-2 text-sm text-gray-600">{member.bio}</p>
      <div className="mt-4 flex space-x-2">
        {member.socialMedia.twitter && (
          <a href={member.socialMedia.twitter} className="text-green-500 hover:text-green-700">
            <Twitter size={20} />
          </a>
        )}
        {member.socialMedia.facebook && (
          <a href={member.socialMedia.facebook} className="text-green-500 hover:text-green-700">
            <Facebook size={20} />
          </a>
        )}
        {member.socialMedia.instagram && (
          <a href={member.socialMedia.instagram} className="text-green-500 hover:text-green-700">
            <Instagram size={20} />
          </a>
        )}
        {member.socialMedia.linkedin && (
          <a href={member.socialMedia.linkedin} className="text-green-500 hover:text-green-700">
            <Linkedin size={20} />
          </a>
        )}
      </div>
    </div>
  </div>
)

export default function MeetOurTeams() {
  return (

    <div className="bg-green-50 py-12 px-4 sm:px-6 lg:px-8  overflow-hidden relative">
      <div className="absolute top-0 left-0 w-full  bg-green-500 transform -skew-y-6"></div>
      {/* <Been backgroundColor='transparent' size='100%' /> */}
      <div className="max-w-7xl mx-auto">
        <h2 className="text-3xl font-extrabold text-green-900 text-center mb-12">Meet Our Teams</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {teamMembers.map((member, index) => (
            <TeamMemberCard key={index} member={member} />
          ))}
        </div>
        <div className="mt-12 text-center">
          <Button className="bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded transition-colors duration-300">
            Read More
          </Button>
        </div>
      </div>
    </div>
  )
}