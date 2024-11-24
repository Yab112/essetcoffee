export default function Component() {
  const timelineItems = [
    {
      date: "Aug 2021",
      title: "Founded company",
      description: "Nihil aut nam. Dignissimos a pariatur et quos omnis.",
    },
    {
      date: "Aug 2021",
      title: "Founded company",
      description: "Nihil aut nam. Dignissimos a pariatur et quos omnis.",
    },
    {
      date: "Aug 2021",
      title: "Founded company",
      description: "Nihil aut nam. Dignissimos a pariatur et quos omnis.",
    },
    {
      date: "Aug 2021",
      title: "Founded company",
      description: "Nihil aut nam. Dignissimos a pariatur et quos omnis.",
    },
  ]

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-8">
      <div className="mb-12">
        <div className="relative">
          <div className="absolute top-3 left-0 right-0 h-px bg-green-200 hidden md:block" aria-hidden="true">
            <div className="absolute top-0 left-0 right-0 flex justify-between">
              {timelineItems.map((_, index) => (
                <div key={index} className="w-1/3 border-t-2 border-green-200 border-dashed" />
              ))}
            </div>
          </div>
          <div className="relative flex flex-col md:flex-row justify-between items-center md:items-start">
            {timelineItems.map((item, index) => (
              <div key={index} className="flex flex-col items-center text-center mb-8 md:mb-0 w-full md:w-1/4">
                <div className="w-6 h-6 rounded-full bg-green-500 mb-2" />
                <div className="text-green-600 font-medium mb-1">{item.date}</div>
                <h3 className="font-semibold mb-2">{item.title}</h3>
                <p className="text-sm text-muted-foreground max-w-[200px]">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}