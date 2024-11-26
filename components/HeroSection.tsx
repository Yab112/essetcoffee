import Image from 'next/image';
import Link from 'next/link'; // Correct Next.js Link
import CustomeButton from './CustomeButton';

export default function Home() {
  return (
    <main>
      <section className="relative bg-muted py-24 sm:py-32 mt-24 h-screen">
        <div className="absolute inset-0 overflow-hidden">
          <Image
            src="/esset_owner_good.jpg?height=1080&width=1920"
            alt="Coffee plantation landscape"
            fill
            className="object-cover"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/90 to-black/10" />
        </div>
        <div className="relative container mx-auto px-4 sm:px-6 lg:px-8 flex flex-col items-start justify-center h-full">
          <div className="max-w-2xl">
            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl border-r-4 border-green-700">
              Exporting Excellence in Every Bean
            </h1>
            <p className="mt-6 text-xl text-gray-300 backdrop-blur-lg rounded-lg">
              From sun-kissed plantations to your cup, we bring the world's finest coffee to global markets, ensuring quality and sustainability in every step.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4">
              <Link href="/product">
                <button className="bg-green-700 hover:bg-green-800 text-white font-bold py-2 px-6  rounded-md">
                  Explore Our Products
                </button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
