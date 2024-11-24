import React from 'react'
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { Heart } from 'lucide-react'

interface BlogPost {
  title: string;
  description: string;
  date: string;
  image: string;
}

const blogPosts: BlogPost[] = [
  {
    title: "Unveiling the Key Lessons from 2023",
    description: "As we step into a new year, it's important to pause and reflect on the lessons learned over the past twelve months ...",
    date: "Mon 19th June, 2024",
    image: "/placeholder.svg?height=400&width=600"
  },
  {
    title: "Unveiling the Key Lessons from 2023",
    description: "As we step into a new year, it's important to pause and reflect on the lessons learned over the past twelve months ...",
    date: "Mon 19th June, 2024",
    image: "/placeholder.svg?height=400&width=600"
  },
  {
    title: "Unveiling the Key Lessons from 2023",
    description: "As we step into a new year, it's important to pause and reflect on the lessons learned over the past twelve months ...",
    date: "Mon 19th June, 2024",
    image: "/placeholder.svg?height=400&width=600"
  }
]

const BlogPostCard: React.FC<{ post: BlogPost }> = ({ post }) => (
  <Card className="overflow-hidden">
    <CardHeader className="p-0">
      <div className="relative aspect-[3/2]">
        <img
          src={post.image}
          alt={post.title}
          className="absolute inset-0 w-full h-full object-cover"
          loading="lazy"
        />
      </div>
    </CardHeader>
    <CardContent className="p-4">
      <h3 className="text-lg font-semibold mb-2">{post.title}</h3>
      <p className="text-sm text-gray-600">{post.description}</p>
    </CardContent>
    <CardFooter className="p-4 flex justify-between items-center">
      <span className="text-sm text-gray-500">{post.date}</span>
      <Button variant="ghost" size="icon">
        <Heart className="h-5 w-5 text-red-500" />
      </Button>
    </CardFooter>
  </Card>
)

export default function BlogPostsSection() {
  return (
    <section className="py-12 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-extrabold text-gray-900 text-center mb-12">Blogs</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8">
          {blogPosts.map((post, index) => (
            <BlogPostCard key={index} post={post} />
          ))}
        </div>
        <div className="text-center">
          <Button className="bg-green-500 hover:bg-green-600 text-white font-semibold py-2 px-6 rounded-full">
            Read More
          </Button>
        </div>
      </div>
    </section>
  )
}
