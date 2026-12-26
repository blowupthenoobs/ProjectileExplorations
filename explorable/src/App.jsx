import { useEffect, useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import ProjectileSim, { useProjectileSim } from "./ProjectileSim";

function App() {
  const [angle, setAngle] = useState(50);
  const [speed, setSpeed] = useState(20);
  const [initialHeight, setinitialHeight] = useState(10);
  const [mass, setMass] = useState(10);

  const [simIndex, setSim] = useState(0);

  const defaultSpeed = 20;
  const defaultAngle = 20;
  const defaultHeight = 5;
  const defaultMass = 1;

const sim = useProjectileSim({angle, speed, initialHeight, mass});

const changeSim = (change) => {
  setSim((e) => Math.min(Math.max(e += change, 0), 5));

  switch(simIndex)
  {
    case 0:
      setAngle(defaultAngle);
      // setSpeed(defaultSpeed);
      setinitialHeight(defaultHeight);
      setMass(defaultMass);
      break;
    case 1:
      setAngle(defaultAngle);
      setSpeed(defaultSpeed);
      setinitialHeight(defaultHeight);
      // setMass(defaultMass);
      break;
    case 2:
      setAngle(defaultAngle);
      setSpeed(defaultSpeed);
      // setinitialHeight(defaultHeight);
      setMass(defaultMass);
      break;
    case 3:
      // setAngle(defaultAngle);
      setSpeed(defaultSpeed);
      setinitialHeight(defaultHeight);
      setMass(defaultMass);
      break;
    case 4:
      break;
  }

  sim.clear();
  console.log(simIndex)
}

// changeSim(0);

  return (
    <div className=''>
      <div className="w-[70%] place-self-center border-x border-b border-black bg-white">
        <div className='bg-blue-400 w-full'>
          <h1 className='text-[50px] place-self-center bg-blue-400'>Projectile Motion</h1>
        </div>
        <p className='px-2.5 text-center'>There a lot of different things that come into play when it comes to projectile motion, so here's a small bite-sized explorable on what each part of it does. For anyone who's already seen the whole thing, or just wants to get to the sandbox, he's a button to get to the <button className='bg-green-400 rounded-md p-0.5 px-2 translate-y-0.5 cursor-pointer' onClick={() => changeSim(1000)}>End</button> But for everyone else, I'm going to be starting with speed since that's probably the most obvious variable to manipulate</p>
        <div className='w-[90%] place-self-center'>
          <ProjectileSim sim={sim} />

          {simIndex === 0 || simIndex === 5 && 
            <div className='flex flex-row w-full justify-center'>
              <p for="angleRange" className='mr-2'>Speed</p>
              <input type='range' className='w-[60%] mr-2' min={1} max={30} id='angleRange' onChange={(e) => setSpeed(e.target.value)} value={speed}></input>
              <input type='number' className='border w-[40px] text-center' value={speed} onChange={(e) => setSpeed(Math.max(Math.min(e.target.value, 30)), 1)}/>
            </div>
          }

          {simIndex === 4 || simIndex === 5 && 
            <div className='flex flex-row w-full justify-center'>
              <p for="angleRange" className='mr-2'>Angle</p>
              <input type='range' className='w-[60%] mr-2' min={1} max={90} id='angleRange' onChange={(e) => setAngle(e.target.value)} value={angle}></input>
              <input type='number' className='border w-[40px] text-center' value={angle} onChange={(e) => setAngle(Math.max(Math.min(e.target.value, 90)), 1)}/>
            </div>
          }

          {simIndex === 4 || simIndex === 5 && 
            <div className='flex flex-row w-full justify-center'>
              <p for="angleRange" className='mr-2'>Angle</p>
              <input type='range' className='w-[60%] mr-2' min={1} max={90} id='angleRange' onChange={(e) => setAngle(e.target.value)} value={angle}></input>
              <input type='number' className='border w-[40px] text-center' value={angle} onChange={(e) => setAngle(Math.max(Math.min(e.target.value, 90)), 1)}/>
            </div>
          }

          <div className='gap-x-2 ml-10 mb-2'>
            <button onClick={sim.launch} className='bg-blue-400 rounded-md p-1 px-2 mr-1'>Launch</button>
            <button onClick={sim.clear} className='bg-red-400 rounded-md p-1 px-2'>Clear</button>
          </div>

          <div className='flex flex-row justify-between w-full mb-5'>
            <button className='border-1 p-1 px-3' onClick={() => changeSim(-1)}>Prev</button>
            <button  onClick={() => changeSim(1)}>Next</button>
          </div>
        </div>
      </div>
    </div>
    
  )
}

export default App
