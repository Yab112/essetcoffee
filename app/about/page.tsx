import React from 'react'
import Plooter from "@/components/plooter";
import Header from  "@/components/Aboutheadertext";
import OurPeople from "@/components/ourPeople"
import CereerSelection from "@/components/CereeSelection"
import CoreValues from '@/components/core-values';

const page = () => {
  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-20">
     <Header/>
     <CoreValues/>
     {/* <Plooter/> */}
     <OurPeople/>
     <CereerSelection/>
    </div>
  )
}

export default page
