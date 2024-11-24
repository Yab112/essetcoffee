'use client'
import React, { useState } from 'react'
import { format, addMonths, subMonths, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addDays } from 'date-fns'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from "@/components/ui/button"

export default function Component() {
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedTime, setSelectedTime] = useState('9:30')

  const monthStart = startOfMonth(currentMonth)
  const monthEnd = endOfMonth(monthStart)
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd })

  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  const times = Array.from({ length: 9 }, (_, i) => `${9 + Math.floor(i / 2)}:${i % 2 === 0 ? '30' : '00'}`)

  const handlePrevMonth = () => setCurrentMonth(subMonths(currentMonth, 1))
  const handleNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1))

  const handleDateClick = (day: Date) => setSelectedDate(day)

  const handleTimeClick = (time: string) => setSelectedTime(time)

  const handleSchedule = () => {
    alert(`Meeting scheduled for ${format(selectedDate, 'MMMM d, yyyy')} at ${selectedTime}`)
  }

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-32 lg:flex lg:gap-4 ">
      <div className="w-full md:w-1/2">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold">{format(currentMonth, 'MMMM yyyy')}</h2>
          <div className="flex gap-2">
            <Button variant="outline" size="icon" onClick={handlePrevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={handleNextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="grid grid-cols-7 gap-2 mb-2">
          {weekDays.map(day => (
            <div key={day} className="text-center font-semibold text-gray-500">
              {day}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-2">
          {monthDays.map((day, dayIdx) => (
            <Button
              key={day.toString()}
              variant={isSameDay(day, selectedDate) ? "default" : "ghost"}
              className={`h-10 w-10 p-0 ${
                !isSameMonth(day, currentMonth) ? 'invisible' : ''
              }`}
              onClick={() => handleDateClick(day)}
            >
              {format(day, 'd')}
            </Button>
          ))}
        </div>
      </div>
      <div className="w-full md:w-1/2">
        <h2 className="text-xl font-bold mb-4">Pick Time</h2>
        <div className="grid grid-cols-3 gap-2">
          {times.map(time => (
            <Button
              key={time}
              variant={time === selectedTime ? "default" : "outline"}
              className="w-full"
              onClick={() => handleTimeClick(time)}
            >
              {time}
            </Button>
          ))}
        </div>
        <div className="mt-6 flex gap-4">
          <Button className="w-full" onClick={handleSchedule}>Schedule Meeting</Button>
          <Button variant="outline" className="w-full">Cancel</Button>
        </div>
      </div>
    </div>
  )
}