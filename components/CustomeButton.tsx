
import React from 'react'
type Props = {
    content : string
}
const CustomeButton = ({content}: Props) => {
  return (
    <button className="bg-green-600 text-white px-6 py-2 rounded-full hover:bg-green-700 transition-colors text-lg border-4 ">
            {content}
    </button>
  )
}

export default CustomeButton
