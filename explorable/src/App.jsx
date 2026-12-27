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
  const [mass, setMass] = useState(1);

  const [simIndex, setSim] = useState(0);

  const defaultSpeed = 20;
  const defaultAngle = 20;
  const defaultHeight = 5;
  const defaultMass = 1;

  const speedSimIndex = 0;
  const massSimIndex = 2;
  const heightSimIndex = 5;
  const angleSimIndex = 7;
  const sandBoxIndex = 9;

  const sim = useProjectileSim({angle, speed, initialHeight, mass});

  const changeSim = (change) => {
  setSim((e) => Math.min(Math.max(e += change, 0), sandBoxIndex));

  switch(simIndex + change)
  {
    case speedSimIndex:
      setAngle(defaultAngle);
      // setSpeed(defaultSpeed);
      setinitialHeight(defaultHeight);
      setMass(defaultMass);
      break;
    case massSimIndex:
      setAngle(defaultAngle);
      setSpeed(defaultSpeed);
      setinitialHeight(defaultHeight);
      // setMass(defaultMass);
      break;
    case heightSimIndex:
      setAngle(defaultAngle + 45);
      setSpeed(defaultSpeed);
      // setinitialHeight(defaultHeight);
      setMass(defaultMass);
      break;
    case angleSimIndex:
      // setAngle(defaultAngle);
      setSpeed(defaultSpeed);
      setinitialHeight(defaultHeight);
      setMass(defaultMass);
      break;
    case 4:
      break;
  }

  sim.clear();
  // console.log(simIndex)
}
  const doodles = Object.values(import.meta.glob("./assets/Doodlz/*.svg", {eager: true, query: "?url", import: "default"}))
  const [frame, setFrame] = useState(0);
  const getRandomDoodle = () => {
    return doodles[Math.floor(Math.random() * doodles.length)];
  }
  
  const generateDoodles = () => Array.from({length: 50}, (_, i) => ({
    id: i,
    src: getRandomDoodle(),
    left: Math.random() * 100,
    top: Math.random() * 100,
    height: Math.random() * 100
  }))

  const [randomDoodlez, setDoodlez] = useState(generateDoodles);

  useEffect(() => {
      const handleResize = () => {
          setDoodlez(generateDoodles());
      }

      window.addEventListener("resize", handleResize);

      return () => window.removeEventListener("resize", handleResize);
  }, [])

  return (
    <div className='overflow-hidden'>
      <div className="w-[70%] place-self-center border-x border-b border-black bg-white min-h-[30vh]">
        <div className='bg-blue-400 w-full'>
          <h1 className='text-[50px] place-self-center bg-blue-400'>Projectile Motion</h1>
        </div>

        <div>
          {simIndex === 0 && <p className='px-2.5 text-center mt-2'>There a lot of different things that come into play when it comes to projectile motion, so here's a small bite-sized explorable on what each part of it does. For anyone who's already seen the whole thing, or just wants to get to the sandbox, he's a button to get to the <button className='bg-green-400 rounded-md p-0.5 px-2 translate-y-0.5 cursor-pointer' onClick={() => changeSim(1000)}>End</button> But for everyone else, I'm going to be starting with speed since that's probably the most obvious variable to manipulate. Also, for reference the equations used in this simulation are simplified versions of what the actually are, forgoeing things like air resistance.</p>}
          {simIndex === 2 && <p className='px-2.5 text-center mt-2'>This time around, let's checkout a variable that probably doesn't behave the way you think it will</p>}
          {simIndex === 5 && <p className='px-2.5 text-center mt-2'>Now, let's checkout how starting at different heights affects the distance managed to travel. (Slight suggestion, try increasing the height by a constant interval and comparing the time it flies.)</p>}
          {simIndex === 7 && <p className='px-2.5 text-center mt-2'>Lastly, it's time to checkout the variable that I find is most interesting in terms of projectile motion: the angle it was shot at.</p>}
          {simIndex === 9 && <p className='px-2.5 text-center mt-2'>Now that we got through all the variables I set up (or just skipped to this part), lets see how all of them interact with each other.<br/>Have fun :D</p>}
          {(simIndex === speedSimIndex || simIndex === massSimIndex || simIndex === heightSimIndex || simIndex === angleSimIndex || simIndex === sandBoxIndex) &&
            <div className='w-[90%] place-self-center'>
              <ProjectileSim sim={sim} />

              {(simIndex === speedSimIndex || simIndex === sandBoxIndex) && 
                <div className='flex flex-row w-full justify-center'>
                  <p for="angleRange" className='mr-2'>Speed</p>
                  <input type='range' className='w-[60%] mr-2' min={1} max={30} id='angleRange' onChange={(e) => setSpeed(e.target.value)} value={speed}></input>
                  <input type='number' className='border w-[40px] text-center' value={speed} onChange={(e) => setSpeed(Math.min(Math.max(e.target.value, 1)), 30)}/>
                </div>
              }

              {(simIndex === angleSimIndex || simIndex === sandBoxIndex) && 
                <div className='flex flex-row w-full justify-center'>
                  <p for="angleRange" className='mr-2'>Angle</p>
                  <input type='range' className='w-[60%] mr-2' min={1} max={90} id='angleRange' onChange={(e) => setAngle(e.target.value)} value={angle}></input>
                  <input type='number' className='border w-[40px] text-center' value={angle} onChange={(e) => setAngle(Math.min(Math.max(e.target.value, 1)), 90)}/>
                </div>
              }

              {(simIndex === heightSimIndex || simIndex === sandBoxIndex) && 
                <div className='flex flex-row w-full justify-center'>
                  <p for="angleRange" className='mr-2'>Height</p>
                  <input type='range' className='w-[60%] mr-2' min={0} max={30} id='angleRange' onChange={(e) => setinitialHeight(Number(e.target.value))} value={initialHeight}></input>
                  <input type='number' className='border w-[40px] text-center' value={initialHeight} onChange={(e) => setinitialHeight(Math.min(Math.max(e.target.value, 0)), 30)}/>
                </div>
              }

              {(simIndex === massSimIndex || simIndex === sandBoxIndex) && 
                <div className='flex flex-row w-full justify-center'>
                  <p for="angleRange" className='mr-2'>Mass</p>
                  <input type='range' className='w-[60%] mr-2' min={1} max={15} id='angleRange' onChange={(e) => setMass(e.target.value)} value={mass}></input>
                  <input type='number' className='border w-[40px] text-center' value={mass} onChange={(e) => setMass(Math.min(Math.max(e.target.value, 1)), 15)}/>
                </div>
              }

              <div className='gap-x-2 ml-10 mb-5'>
                <button onClick={sim.launch} className='bg-blue-400 rounded-md p-1 px-2 mr-1'>Launch</button>
                <button onClick={sim.clear} className='bg-red-400 rounded-md p-1 px-2'>Clear</button>
              </div>

            </div>
          }
        </div>

        {!(simIndex === speedSimIndex || simIndex === massSimIndex || simIndex === heightSimIndex || simIndex === angleSimIndex || simIndex === sandBoxIndex) && 
          <div className='min-h-[30vh] flex items-center'>
            {simIndex === 1 && <p className='px-2.5 w-full text-center text-[22px] my-5'>As you might expect, the more speed you gave it, the farther it went, and the faster it did so. If you break the vector down into its components, the reasoning is pretty simple. Because we don't have air resistance or anything, the x velocity stays constant for the entire flight, while the y velocity is constantly decellerated (or negatively accellerated) so that it eventually falls negative. The negative y velocity then bringing the ball to plumet into the ground. Therefore, by increasing the initial net velocity, you're increasing the distance it can travel in a second while also increasing the amount of time it stays airborne</p>}
            {simIndex === 3 && <p className='px-2.5 w-full text-center text-[22px] my-5'>Kinda boring, Right?</p>}
            {simIndex === 4 && <p className='px-2.5 w-full text-center text-[22px] my-5'>Quite counterintuitively to how you might think, mass doesn't really play a part in the effects of gravity unless you take wind resistance into account, which we already stated we aren't. If you look at the equation for the height of the projectile in motion, [y(t) = y₀ + vᵧ₀t − ½gt²] you might notice that mass isn't included in there at all. Gravity here is actually a constant here for accelleration [about 9.81m/s²] which means that the vertical velocity component is decreasing by a constant amount per second regardless of weight.<br/>The weight of the object is still useful to know the amount of force applied by gravity [F=ma] but increased force doesn't necessarily mean increased accelleration. It should also be noted that the in the gravity equation itself [F = G * (m₁ * m₂) / r²] mass is a variable that's included, but because of the universal gravitational constant (G), anything that's not a massive body or something will have negligable effects, thus why it's ignored in a simplified physics demonstration.</p>}
            {simIndex === 6 && <p className='px-2.5 w-full text-center text-[22px] my-5'>As you might expect, increasing the height the projectile was launched from also helped increase the distance it flew. As you probably know by now, increasing the amount of airtime it gets will also increase the distance the projectile manages to travel. But if you were tracking the differences between each of the flights, you might've noticed that as you increased it there were diminishing returns for distance (or time in flight). Because we're launching the projectile with the same amount of power and angle, the initial vertical velocity is the same and thus with more time to fly, the accelleration due to gravity will have more time to make it fall faster and thus the time it flies doesn't scale linearly with the height we launch the projectile from.<br/>In a real world setting, this would be somewhat counteracted by the air thinning and air resistance giving things a terminal velocity (essentially the friction of air preventing something from falling any faster than it currently is), but again, because this is a simplified simulation we're not taking those into account.</p>}
            {simIndex === 8 && <p className='px-2.5 w-full text-center text-[22px] my-5'>The angle you choose is basically a tradeoff between two directions of velocity. But choosing a lower angle, you're shooting the projectile more directly to the right, giving you more speed in that regard, but at the cost of not defending your airtime as much. If you decide to go with a higher angle, you'll find that you might be getting more airtime, but you're not travelling as far forwards. The ideal angle will be somewhere in the middle so that we can maximize both. I rekon it's a similar reasoning to why the most efficient way to capture area, if not a circle, is to make a square. By choosing an angle towards the middle, you're maximizing both variables and thus getting as close to a square as you can with the number you know thus maximizing the distance you throw the projectile.</p>}
            </div>
        }
        
        <div className='flex flex-row justify-between w-[90%] mb-5 place-self-center'>
          <button className='border-1 p-1 px-3' onClick={() => changeSim(-1)}>Prev</button>
          <button className='border-1 p-1 px-3'  onClick={() => changeSim(1)}>Next</button>
        </div>
      </div>

      <div className={"w-full h-screen pointer-events-none overflow-hidden"}>
        {
            // Array.from({ length: 150 }, () => (
            //     <div className="bg-blue-400 absolute -z-1"
            //         style={{left: Math.floor(Math.random() * 100) + "%", top: Math.floor(Math.random() * 100) + "%", width: Math.floor(Math.random() * 80 ) + "px", height: Math.floor(Math.random() * 40 ) + "px"}}/>
            // ))
            randomDoodlez.map((doodle) => (
                <img className=" absolute -z-1" src={doodle.src} key={`${doodle.id}`}
                    style={{left: doodle.left + "%", top: doodle.top + "%", height: doodle.height + "px"}}/>
            ))
        }
        </div>
    </div>
  )
}

export default App
