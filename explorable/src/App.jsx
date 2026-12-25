import { useState } from 'react'
import heroImg from './assets/hero.png'
import reactLogo from './assets/react.svg'
import viteLogo from './assets/vite.svg'
import './App.css'
import ProjectileSim, { useProjectileSim } from "./ProjectileSim";

function App() {
  const [manipulatedAngle, setManipulatedAngle] = useState(50);
  const [manipulatedSpeed, setManipulatedSpeed] = useState(50);
  const [manipulatedHeight, setManipulatedHeight] = useState(20);
  const [manipulatedMass, setManipulatedMass] = useState(20);
  const [angleSandbox, setAngleSandbox] = useState(50);
  const [speedSandbox, setSpeedSandbox] = useState(20);
  const [initialHeightSandbox, setInitialHeightSandbox] = useState(10);
  const [massSandbox, setSandboxMass] = useState(10);

  const defaultSpeed = 20;
  const defaultAngle = 20;
  const defaultHeight = 5;
  const defaultMass = 5;

const angleSim = useProjectileSim({ manipulatedAngle, defaultSpeed, defaultHeight, defaultMass });
const speedSim = useProjectileSim({ defaultAngle, manipulatedSpeed, defaultHeight, defaultMass });
const heightSim = useProjectileSim({ defaultAngle, defaultSpeed, manipulatedHeight, defaultMass });
const massSim = useProjectileSim({ defaultAngle, defaultSpeed, defaultHeight, manipulatedMass });

const sandbox = useProjectileSim({angleSandbox, speedSandbox, initialHeightSandbox, massSandbox});

  return (
    <div className=''>
      <div className="w-[70%] place-self-center border-x border-b border-black bg-white">
        <div className='bg-blue-400 w-full'>
          <h1 className='text-[50px] place-self-center bg-blue-400'>Projectile Motion</h1>
        </div>
        <p>There a lot of different things that come into play when it comes to projectile motion, so here's a small bite-sized explorable on what each part of it does</p>
        <div className='w-[90%] place-self-center'>
          <ProjectileSim sim={angleSim} showPrediction />
          
          <div className='gap-x-2'>
            <button onClick={angleSim.launch} className='bg-blue-400 rounded-md p-1 px-2 mr-1'>Launch</button>
            <button onClick={angleSim.clear} className='bg-red-400 rounded-md p-1 px-2'>Clear</button>
          </div>

          <div>
            <input type='range' min={1} max={100}></input>
          </div>
        </div>

        <div className='w-[90%] place-self-center'>
          <ProjectileSim sim={massSim} showPrediction />
          
          <div className='gap-x-2'>
            <button onClick={massSim.launch} className='bg-blue-400 rounded-md p-1 px-2 mr-1'>Launch</button>
            <button onClick={massSim.clear} className='bg-red-400 rounded-md p-1 px-2'>Clear</button>
          </div>

          <div>
            <input type='range' min={1} max={100}></input>
          </div>
        </div>

        <div className='w-[90%] place-self-center'>
          <ProjectileSim sim={speedSim} showPrediction />
          
          <div className='gap-x-2'>
            <button onClick={speedSim.launch} className='bg-blue-400 rounded-md p-1 px-2 mr-1'>Launch</button>
            <button onClick={speedSim.clear} className='bg-red-400 rounded-md p-1 px-2'>Clear</button>
          </div>

          <div>
            <input type='range' min={1} max={100}></input>
          </div>
        </div>

        <div className='w-[90%] place-self-center'>
          <ProjectileSim sim={heightSim} showPrediction />
          
          <div className='gap-x-2'>
            <button onClick={heightSim.launch} className='bg-blue-400 rounded-md p-1 px-2 mr-1'>Launch</button>
            <button onClick={heightSim.clear} className='bg-red-400 rounded-md p-1 px-2'>Clear</button>
          </div>

          <div>
            <input type='range' min={1} max={100}></input>
          </div>
        </div>

      </div>
    </div>
    
  )
}

export default App
