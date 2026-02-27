import React from 'react'

export default function Loader({ text = 'Loading…' }) {
  return (
    <div className="loader-screen">
      <div className="loader-ring"/>
      <div className="loader-word">{text}</div>
    </div>
  )
}
