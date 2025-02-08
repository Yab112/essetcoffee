"use client"
import Image from "next/image";
import {motion} from "framer-motion";

export default function Component() {
  return (
    <div className="container mx-auto px-6 py-12">
  <motion.div
    initial={{ opacity: 0, x: -50 }}
    whileInView={{ opacity: 1, x: 0 }}
    transition={{ duration: 1 }}
    className="grid lg:grid-cols-2 gap-8 items-center"
  >
    {/* Left Text Content */}
    <div className="space-y-6">
      <motion.h2
        initial={{ opacity: 0, x: -50 }}
        whileInView={{ opacity: 1, x: 0 }}
        transition={{ duration: 1 }}
        className="text-4xl font-extrabold tracking-tight text-gray-900"
      >
        Who <span className="text-green-600">is behind our success?</span>
      </motion.h2>
      <motion.p
        initial={{ opacity: 0, x: -50 }}
        whileInView={{ opacity: 1, x: 0 }}
        transition={{ duration: 1 }}
        className="text-lg text-gray-600 leading-relaxed"
      >
        Behind every cup of coffee lies a story of <span className="font-semibold">dedication</span> and <span className="font-semibold">craftsmanship</span>. 
        Our team—from expert farmers to quality specialists and global partners—works together to bring you exceptional coffee from bean to brew.
      </motion.p>
      <motion.p
        initial={{ opacity: 0, x: -50 }}
        whileInView={{ opacity: 1, x: 0 }}
        transition={{ duration: 1 }}
        className="text-lg text-gray-600 leading-relaxed"
      >
        We connect coffee-growing communities with the world, building <span className="font-semibold">trust</span>, 
        ensuring <span className="font-semibold">quality</span>, and supporting a more <span className="font-semibold text-green-600">sustainable future</span> for all.
      </motion.p>
    </div>

    {/* Right Image Grid */}
    <div className="grid grid-cols-12 gap-4">
      {/* Large Top Image */}
      <motion.div
        className="col-span-12 lg:col-span-8 lg:col-start-5"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <div className="relative aspect-[4/3] rounded-lg overflow-hidden shadow-lg">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734365042/farm_7_vtat8p.jpg"
            alt="Coffee farmers working together"
            fill
            className="object-cover"
            loading="lazy"
          />
        </div>
      </motion.div>

      {/* Small Left Image */}
      <motion.div
        className="col-span-6 lg:col-span-4"
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 1 }}
      >
        <div className="relative aspect-square rounded-lg overflow-hidden shadow-md">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734375935/on_farm_1_d8r2sp.webp"
            alt="Farmer harvesting coffee beans"
            fill
            className="object-cover"
            loading="lazy"
          />
        </div>
      </motion.div>

      {/* Large Bottom Image */}
      <motion.div
        className="col-span-12 lg:col-span-8"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <div className="relative aspect-[16/9] rounded-lg overflow-hidden shadow-lg">
          <Image
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354082/sset_logo_with_cups_fqkzsq.jpg"
            alt="Quality control in coffee production"
            fill
            className="object-cover"
            loading="lazy"
          />
        </div>
      </motion.div>
    </div>
  </motion.div>
</div>
  );
}
