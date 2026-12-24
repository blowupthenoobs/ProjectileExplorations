import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import ProjectileSim from './ProjectileSim'

function App() {

  return (
    <div className="bg-blue-400 h-[50px] w-full">
      <p>Hey</p>
      <div className='w-[50%]'>
        <ProjectileSim angle={50} initialHeight={500}/>
      </div>
    </div>
  )
}

export default App
