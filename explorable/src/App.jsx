import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import ProjectileSim from './ProjectileSim'

function App() {

  return (
    <div className=''>
      <div className="w-[70%] place-self-center border-x border-b border-black bg-white">
        <div className='bg-blue-400 w-full'>
          <h1 className='text-[50px] place-self-center bg-blue-400'>Projectile Motion</h1>
        </div>
        <p>There a lot of different things that come into play when it comes to projectile motion, so here's a small bite-sized explorable on what each part of it does</p>
        <div className='w-[90%] place-self-center'>
          <ProjectileSim angle={50} initialHeight={10} radius={.1}/>
        </div>
        <div>
          <input type='range' min={1} max={100}></input>
        </div>
      </div>
    </div>
    
  )
}

export default App
