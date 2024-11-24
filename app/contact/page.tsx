"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";

export default function Component() {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    subject: "",
    message: "",
  });
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsImageLoaded(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 } // Adjust threshold to control when the image loads
    );
    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }
    return () => observer.disconnect();
  }, []);

  const handleChange = (e: { target: { name: string; value: string } }) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Form submitted:", formData);
  };

  return (
    <div className="flex flex-col lg:flex-row min-h-screen max-w-7xl mx-auto  py-32 lg:space-x-8">
      {/* Left Section (Image) */}
      <div
        ref={sectionRef}
        className="relative lg:w-1/2 w-full h-96 lg:h-auto flex items-center justify-center"
      >
        {isImageLoaded && (
          <Image
            src="/esset_owner_good.jpg"
            alt="Background"
            fill
            quality={100}
            className="rounded-lg object-cover"
          />
        )}
        <div className="absolute inset-0 flex flex-col justify-center items-center p-8 lg:p-12 text-center">
          <h1 className="text-3xl lg:text-4xl font-bold text-white mb-4">
            Let's Talk
          </h1>
          <p className="text-base lg:text-lg text-white backdrop-blur-xl">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Nunc
            imperdiet vel porttitor pretium volutpat.
          </p>
        </div>
      </div>

      {/* Right Section (Form) */}
      <div className="lg:w-1/2 bg-white p-8 lg:p-12 rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold mb-4">Get in touch</h2>
        <p className="text-gray-600 mb-6 text-sm lg:text-base">
          Feel free to reach out to us.
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              type="text"
              name="firstName"
              placeholder="First Name"
              value={formData.firstName}
              onChange={handleChange}
              required
            />
            <Input
              type="text"
              name="lastName"
              placeholder="Last Name"
              value={formData.lastName}
              onChange={handleChange}
              required
            />
          </div>
          <Input
            type="email"
            name="email"
            placeholder="Email"
            value={formData.email}
            onChange={handleChange}
            required
          />
          <Input
            type="text"
            name="subject"
            placeholder="Subject"
            value={formData.subject}
            onChange={handleChange}
            required
          />
          <Textarea
            name="message"
            placeholder="Your Message"
            value={formData.message}
            onChange={handleChange}
            rows={4}
            required
          />
          <Button
            type="submit"
            className="w-full text-white bg-green-500 hover:bg-green-600"
          >
            Send
          </Button>
        </form>
      </div>
    </div>
  );
}
