import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Coffee, Users, Leaf, DollarSign, BookOpen } from 'lucide-react'

export default function CoreValues() {
  return (
    <Card className="w-full max-w-6xl mx-auto my-12  bg-slate-100/10">
      <CardHeader>
        <CardTitle className="text-3xl font-bold text-center text-primary">Core Values</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-center mb-6 text-lg text-muted-foreground">
          Eset coffee is dedicated to being the best supplier of quality Ethiopian coffee to the world sustainably and healthily.
        </p>
        <h2 className="text-xl font-semibold mb-4 text-center">We practice</h2>
        <ul className="space-y-4">
          <CoreValue icon={Users} text="Reliable and meaningful relationship with buyers and farmers "/>
          <CoreValue icon={Coffee} text="That there is a value for all types of coffee from speciality to commercial grade" />
          <CoreValue icon={Leaf} text="TRACEABILITY of our coffee is something we don't compromise" />
          <CoreValue icon={DollarSign} text="Fair price from farm to buyers and everybody in the middle" />
          <CoreValue icon={BookOpen} text="Commit and learn to best practices towards customers, innovations, community, environment and employees" />
        </ul>
      </CardContent>
    </Card>
  )
}

function CoreValue({ icon: Icon, text }: { icon: React.ElementType; text: string }) {
  return (
    <li className="flex items-start space-x-3">
      <Icon className="h-6 w-6 flex-shrink-0 mt-1 text-green-700 text-3xl" />
      <span className="text-base">{text}</span>
    </li>
  )
}

