"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "../../components/ui/input";
import { Textarea } from "../../components/ui/textarea";
import toast from "react-hot-toast";

export default function ContactPageClient() {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    subject: "",
    message: "",
  });
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [loading, setloading] = useState(false);
  const sectionRef = useRef(null);

  useEffect(() => {
    if (!sectionRef.current) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsImageLoaded(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.1 }
    );

    observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, [sectionRef]);

  const handleChange = (e: { target: { name: string; value: string } }) => {
    const { name, value } = e.target;
    setFormData((prevData) => ({
      ...prevData,
      [name]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const toastId = toast.loading("Sending your message...");
    try {
      setloading(true);
      const response = await fetch("/api/Email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          subject: formData.subject,
          message: formData.message,
        }),
      });

      if (response.ok) {
        setloading(false);
        toast.success("Email sent successfully!", { id: toastId });
        setFormData({
          firstName: "",
          lastName: "",
          email: "",
          subject: "",
          message: "",
        });
      } else {
        setloading(false);
        const errorText = await response.text();
        toast.error(`Failed to send email: ${errorText}`, { id: toastId });
      }
    } catch (error) {
      setloading(false);
      console.error("Error sending email:", error);
      toast.error("Something went wrong. Please try again later.", {
        id: toastId,
      });
    }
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
            src="https://res.cloudinary.com/dqho0rsp3/image/upload/v1734354076/esset_owner_good_icqncw.webp"
            alt="Background"
            fill
            quality={100}
            className="rounded-lg object-cover"
          />
        )}

        <div className="absolute inset-0 flex flex-col justify-center items-center p-8 lg:p-12 text-center">
          <h1 className="text-3xl lg:text-4xl font-bold text-white mb-4">
            Drop Us a Message
          </h1>
          <p className="text-base lg:text-lg text-white backdrop-blur-xl">
            We`&apos`d love to hear from you! Use the form below to send us your
            inquiries, and one of our representatives will get back to you as
            soon as possible.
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
            disabled={loading}
            className={`w-full text-white ${
              loading
                ? "bg-gray-400 cursor-not-allowed"
                : "bg-green-500 hover:bg-green-600"
            }`}
          >
            {loading ? "Sending..." : "Send"}
          </Button>
        </form>
      </div>
    </div>
  );
}
