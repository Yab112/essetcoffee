"use client";
import React from "react";
import { Instagram, Linkedin } from "lucide-react";
import { motion } from "framer-motion";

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
    name: "Esete Barega",
    position: "Founder and Owner",
    bio: "A mum and businesswoman, the company takes its name after 'Eset,' which means 'Value' in Amharic. Coffee had been Esete’s family livelihood on a smaller scale, and it has been her dream to make it better and bigger. The demand for quality coffee, reliable partnerships with traders and farmers, and empowering women coffee farmer families inspires her the most.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363400/0B3A9561_qsrrx8.jpg",
    bgColor: "bg-green-500",
    socialMedia: {
      instagram: "https://www.instagram.com/esatebarega?igsh=MTl6ODJkYmdyYmNzeQ==",
    },
  },
  {
    name: "Tewodros Barega",
    position: "Export Manager",
    bio: "Calm, direct, and practical with vast international trade experience. Abrham brings expertise in total coffee supply chain management, from farm, processing, storage, logistics, and export, ensuring everything happens smoothly on the ground.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363400/0B3A9561_qsrrx8.jpg",
    bgColor: "bg-green-500",
    socialMedia: {
      linkedin: "",
    },
  },
  {
    name: "Etsub Dawit",
    position: "Marketing and Events Manager",
    bio: "Social media savvy and always multitasking, Etsub is passionate about coffee's intricate flavors. Known for her barista skills, she enjoys brewing coffee samples with her favorite V60 and engaging with attendees at exhibitions.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1740667563/1c563b5c-c5cc-4302-89d8-470ad28740e8.png",
    bgColor: "bg-green-800",
    socialMedia: {
      instagram: "https://www.instagram.com/dav_etsub?igsh=MXBtYnZzeXIyYTl0Ng==",
    },
  },
];

const TeamMemberCard: React.FC<{ member: TeamMember }> = ({ member }) => (
  <div className="bg-white rounded-lg shadow-md overflow-hidden transition-transform duration-300 hover:scale-105">
    <div className={`${member.bgColor} h-48`}>
      <motion.img
        src={member.image}
        alt={member.name}
        className="w-full h-full object-cover "
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        whileHover={{ scale: 1.1 }}
        transition={{ duration: 0.6 }}
      />
    </div>
    <div className="p-4">
      <h3 className="text-xl font-semibold text-green-800">{member.name}</h3>
      <p className="text-sm text-green-600">{member.position}</p>
      <p className="mt-2 text-sm text-gray-600">{member.bio}</p>
      <div className="mt-4 flex space-x-2">
        {member.socialMedia.instagram && (
          <a
            href={member.socialMedia.instagram}
            className="text-green-500 hover:text-green-700"
            aria-label="Instagram Profile"
          >
            <Instagram size={20} />
          </a>
        )}
        {member.socialMedia.linkedin && (
          <a
            href={member.socialMedia.linkedin}
            className="text-green-500 hover:text-green-700"
            aria-label="LinkedIn Profile"
          >
            <Linkedin size={20} />
          </a>
        )}
      </div>
    </div>
  </div>
);

export default function MeetOurTeam() {
  return (
    <div className="py-12 px-4 sm:px-6 lg:px-8 overflow-hidden relative">
      <div className="absolute top-0 left-0 w-full  transform -skew-y-6"></div>
      <div className="max-w-7xl mx-auto relative z-10">
        <h2 className="text-3xl font-extrabold text-green-900 text-center mb-12">
          Meet Our Team
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {teamMembers.map((member, index) => (
            <TeamMemberCard key={index} member={member} />
          ))}
        </div>
      </div>
    </div>
  );
}
