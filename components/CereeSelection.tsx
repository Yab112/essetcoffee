"use client";
import React from "react";
import { Instagram, Linkedin } from "lucide-react";
import Image from "next/image";
import { motion } from "framer-motion";
import { useLanguage } from "@/hooks/useLanguage";

// interface TeamMember {
//   name: string;
//   position: string;
//   bio: string;
//   image: string;
//   socialMedia: {
//     twitter?: string;
//     facebook?: string;
//     instagram?: string;
//     linkedin?: string;
//   };
// }

interface TeamMemberData {
  name: string;
  positionKey: string;
  bio: string;
  image: string;
  socialMedia: {
    twitter?: string;
    facebook?: string;
    instagram?: string;
    linkedin?: string;
  };
}

const teamMembers: TeamMemberData[] = [
  {
    name: "Esete Barega",
    positionKey: "team.founder",
    bio: "A mum and businesswoman, the company takes its name after 'Eset,' which means 'Value' in Amharic. Coffee had been Esete's family livelihood on a smaller scale, and it has been her dream to make it better and bigger. The demand for quality coffee, reliable partnerships with traders and farmers, and empowering women coffee farmer families inspires her the most.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363400/0B3A9561_qsrrx8.jpg",
    socialMedia: {
      instagram:
        "https://www.instagram.com/esatebarega?igsh=MTl6ODJkYmdyYmNzeQ==",
    },
  },
  {
    name: "Tewodros Barega",
    positionKey: "team.exportManager",
    bio: "Calm, direct, and practical with vast international trade experience. Abrham brings expertise in total coffee supply chain management, from farm, processing, storage, logistics, and export, ensuring everything happens smoothly on the ground.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1734363400/0B3A9561_qsrrx8.jpg",
    socialMedia: {
      linkedin: "",
    },
  },
  {
    name: "Etsub Dawit",
    positionKey: "team.marketingManager",
    bio: "Social media savvy and always multitasking, Etsub is passionate about coffee's intricate flavors. Known for her barista skills, she enjoys brewing coffee samples with her favorite V60 and engaging with attendees at exhibitions.",
    image:
      "https://res.cloudinary.com/dqho0rsp3/image/upload/v1740667563/1c563b5c-c5cc-4302-89d8-470ad28740e8.png",
    socialMedia: {
      instagram:
        "https://www.instagram.com/dav_etsub?igsh=MXBtYnZzeXIyYTl0Ng==",
    },
  },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
    },
  },
};

const itemVariants = {
  hidden: { y: 30, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 100,
    },
  },
};

const TeamMemberCard: React.FC<{
  member: TeamMemberData;
  index: number;
  t: (key: string) => string;
}> = ({ member, t }) => (
  <motion.div
    variants={itemVariants}
    whileHover={{ y: -8, scale: 1.02 }}
    className="group"
  >
    <div className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-200 overflow-hidden h-full flex flex-col">
      {/* Image Section */}
      <div className="relative h-64 w-full bg-gradient-to-br from-green-100 to-emerald-100 overflow-hidden">
        <Image
          src={member.image}
          alt={member.name}
          fill
          className="object-cover object-center transform transition-transform duration-500 group-hover:scale-110"
        />
        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent"></div>

        {/* Name & Position Overlay */}
        <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
          <h3 className="text-2xl font-bold mb-1">{member.name}</h3>
          <p className="text-sm font-medium text-green-200">
            {t(member.positionKey)}
          </p>
        </div>
      </div>

      {/* Content Section */}
      <div className="p-6 flex-1 flex flex-col">
        <p className="text-gray-700 text-sm leading-relaxed flex-1">
          {member.bio}
        </p>

        {/* Social Media Links */}
        <div className="mt-4 pt-4 border-t border-gray-200 flex items-center gap-3">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            {t("team.connect")}
          </span>
          {member.socialMedia.instagram && (
            <a
              href={member.socialMedia.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-full bg-green-100 text-green-700 hover:bg-green-600 hover:text-white transition-all duration-300"
              aria-label="Instagram Profile"
            >
              <Instagram size={18} />
            </a>
          )}
          {member.socialMedia.linkedin &&
            member.socialMedia.linkedin !== "" && (
              <a
                href={member.socialMedia.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2 rounded-full bg-blue-100 text-blue-700 hover:bg-blue-600 hover:text-white transition-all duration-300"
                aria-label="LinkedIn Profile"
              >
                <Linkedin size={18} />
              </a>
            )}
        </div>

        {/* Bottom Accent */}
        <div className="h-1 bg-green-600 mt-4 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left rounded-full"></div>
      </div>
    </div>
  </motion.div>
);

export default function MeetOurTeam() {
  const { t } = useLanguage();

  return (
    <section className="py-20 bg-gradient-to-b from-white via-green-50/20 to-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-sm font-semibold text-green-600 tracking-widest uppercase mb-3">
            {t("team.subtitle")}
          </h2>
          <h3 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-4">
            <span className="text-gray-900">{t("team.title1")}</span>{" "}
            <span className="bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent">
              {t("team.title2")}
            </span>
          </h3>
          <div className="h-1 w-24 bg-gradient-to-r from-green-500 to-emerald-500 mx-auto rounded-full mb-6"></div>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            {t("team.description")}
          </p>
        </motion.div>

        {/* Team Grid */}
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: "-50px" }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {teamMembers.map((member, index) => (
            <TeamMemberCard key={index} member={member} index={index} t={t} />
          ))}
        </motion.div>
      </div>
    </section>
  );
}
