import { useEffect, useRef, useState } from "react";

/**
 * Two pieces:
 *   useProjectileSim(settings)  -> the data and the launch/clear functions
 *   <ProjectileSim sim={sim} /> -> only the graph
 * SI units, angle in degrees above horizontal. No air resistance.
 */

// Computes one full flight. Mass is not needed: without air it has no effect.
export function simulate({ initialHeight = 0, speed = 20, angle = 45, gravity = 9.81 }) {
  // Guard against slider values that would break the math
  const h = Math.max(0, Number(initialHeight) || 0);
  const v = Math.max(0, Number(speed) || 0);
  const g = Math.max(0.1, Number(gravity) || 0);
  const rad = ((Number(angle) || 0) * Math.PI) / 180;
  const vx = v * Math.cos(rad);
  const vy0 = v * Math.sin(rad);

  const at = (t) => ({ t, x: vx * t, y: h + vy0 * t - 0.5 * g * t * t, vx, vy: vy0 - g * t });

  // Zero if the ball starts on the ground and isn't heading upward
  const duration = Math.max(0, (vy0 + Math.sqrt(vy0 * vy0 + 2 * g * h)) / g);
  const points = Array.from({ length: 401 }, (_, i) => at((duration * i) / 400));
  const landing = { ...points[400], y: 0 };
  points[400] = landing;
  const apex = at(Math.min(duration, Math.max(0, vy0 / g)));

  return { points, apex, landing, duration, range: landing.x, maxHeight: apex.y };
}

function lerp(a, b, f) {
  const out = {};
  for (const key in a) out[key] = a[key] + (b[key] - a[key]) * f;
  return out;
}

// Position and velocity at any time during the flight
function stateAt(points, t) {
  if (t <= 0) return points[0];
  let lo = 0;
  let hi = points.length - 1;
  if (t >= points[hi].t) return points[hi];
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (points[mid].t <= t) lo = mid;
    else hi = mid;
  }
  return lerp(points[lo], points[hi], (t - points[lo].t) / (points[hi].t - points[lo].t));
}

// Round grid spacing: 1, 2 or 5 times a power of ten
function niceStep(rough) {
  const pow = 10 ** Math.floor(Math.log10(rough));
  return pow * ([1, 2, 5, 10].find((n) => n * pow >= rough) ?? 10);
}

const fmt = (n) => (Math.abs(n) >= 100 ? n.toFixed(0) : n.toFixed(1));
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

function Arrow({ x1, y1, x2, y2, className }) {
  const len = Math.hypot(x2 - x1, y2 - y1);
  if (len < 6) return null;
  const ux = (x2 - x1) / len;
  const uy = (y2 - y1) / len;
  const bx = x2 - ux * 9;
  const by = y2 - uy * 9;
  return (
    <g className={className}>
      <line x1={x1} y1={y1} x2={bx} y2={by} strokeWidth="3" />
      <polygon
        points={`${x2},${y2} ${bx - uy * 5},${by + ux * 5} ${bx + uy * 5},${by - ux * 5}`}
        stroke="none"
      />
    </g>
  );
}

// Velocity at a point: horizontal, vertical and total
function Vectors({ x, y, vx, vy, scale }) {
  const tipX = x + vx * scale;
  const tipY = y - vy * scale;
  return (
    <g pointerEvents="none">
      <Arrow className="fill-emerald-600 stroke-emerald-600" x1={x} y1={y} x2={tipX} y2={y} />
      <Arrow className="fill-violet-600 stroke-violet-600" x1={x} y1={y} x2={x} y2={tipY} />
      <Arrow className="fill-slate-800 stroke-slate-800" x1={x} y1={y} x2={tipX} y2={tipY} />
    </g>
  );
}

// Text with a white outline so it stays readable over lines
function Label({ children, className = "fill-slate-800", ...props }) {
  return (
    <text
      className={`text-sm font-semibold ${className}`}
      stroke="white"
      strokeWidth="4"
      paintOrder="stroke"
      {...props}
    >
      {children}
    </text>
  );
}

// One color per launch: [line, fill, background for your own legend]
const SHOT_COLORS = [
  ["stroke-blue-600", "fill-blue-600", "bg-blue-600"],
  ["stroke-emerald-600", "fill-emerald-600", "bg-emerald-600"],
  ["stroke-violet-600", "fill-violet-600", "bg-violet-600"],
  ["stroke-amber-600", "fill-amber-600", "bg-amber-600"],
  ["stroke-pink-600", "fill-pink-600", "bg-pink-600"],
];
const color = (id) => SHOT_COLORS[id % SHOT_COLORS.length];

export function useProjectileSim({
  initialHeight = 0, // m
  speed = 20, // m/s
  angle = 45, // degrees
  mass = 1, // kg (never changes the path; sets weight, energy, momentum, ball size)
  gravity = 9.81, // m/s^2

  animate = true, // false draws the whole path right away
  time = null, // seconds; a number scrubs by hand and turns off animation
  playbackRate = 1, // 1 = real time, 0.5 = slow motion
  maxTrails = 5, // launches kept on screen (1 = only the latest)

  target = null, // distance in m
  targetTolerance = 1, // m
} = {}) {
  // Launches so far, oldest first. The last one is the live shot.
  const [history, setHistory] = useState([]);
  const [elapsed, setElapsed] = useState(0);
  const [hover, setHover] = useState(null);
  const nextId = useRef(0);
  const rateRef = useRef(playbackRate);
  rateRef.current = playbackRate;

  const animating = animate && time === null;
  const live = animating ? history[history.length - 1] : undefined;
  const inFlight = !!live && elapsed < live.flight.duration;
  const flight = simulate({ initialHeight, speed, angle, gravity });

  useEffect(() => {
    if (!live) return;
    let frame;
    let last;
    let t = 0;
    const tick = (now) => {
      if (last !== undefined) t += ((now - last) / 1000) * rateRef.current;
      last = now;
      setElapsed(Math.min(t, live.flight.duration));
      if (t < live.flight.duration) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [live?.id]);

  function launch() {
    const id = nextId.current++;
    const shot = { id, flight, angle, speed, initialHeight, mass, gravity };
    setElapsed(0);
    setHover(null);
    setHistory((old) => [...old, shot].slice(-Math.max(1, maxTrails)));
  }

  function clear() {
    setHistory([]);
    setHover(null);
  }

  // `shown` is the flight that the ball, key points and stats describe
  const shown = animating ? live?.flight : flight;
  const now = !animating ? time : live ? elapsed : null;
  const ball = shown && now !== null ? stateAt(shown.points, now) : null;
  const done = !!shown && !inFlight;

  // Everything that depends on mass, for a point on a flight
  const withMass = (p, m, g) => {
    const v = Math.hypot(p.vx, p.vy);
    return {
      speed: v, // m/s
      momentum: m * v, // kg*m/s
      kineticEnergy: 0.5 * m * v * v, // J
      potentialEnergy: m * g * p.y, // J, measured from the ground
    };
  };
  const used = live ?? { mass, gravity }; // settings of the flight being shown

  // Values at the ball if there is one, otherwise for the whole flight
  const at = ball ?? shown?.landing;
  const stats = {
    time: at?.t ?? null, // s
    distance: at?.x ?? null, // m
    height: at?.y ?? null, // m
    vx: at?.vx ?? null, // m/s
    vy: at?.vy ?? null, // m/s
    speed: null,
    momentum: null,
    kineticEnergy: null,
    potentialEnergy: null,
    ...(at && withMass(at, used.mass, used.gravity)),
    mass: used.mass, // kg
    weight: used.mass * used.gravity, // N, the force of gravity
    maxHeight: !at ? null : at.t >= shown.apex.t ? shown.maxHeight : at.y, // highest so far, m
  };

  const shots = history.map((s) => ({
    ...s,
    colorClass: color(s.id)[2],
    range: s.id === live?.id && inFlight ? null : s.flight.range,
  }));

  return {
    // For your own UI
    stats,
    shots,
    hover: hover && { ...hover, ...withMass(hover, hover.mass, hover.gravity) },
    hit: target !== null && done && Math.abs(shown.range - target) <= targetTolerance,
    inFlight,
    duration: flight.duration, // for a time slider's max
    launch,
    clear,
    // Used by the graph
    graph: {
      initialHeight, speed, angle, mass, gravity, target, targetTolerance,
      flight, shown, ball, live, elapsed, animating, inFlight, hover, setHover,
    },
  };
}

export default function ProjectileSim({
  sim, // from useProjectileSim
  showPrediction = false, // faint preview of where the current settings will go
  showKeyPoints = true,
  showVelocity = true, // arrows on the ball
  showTooltip = true, // numbers beside the hovered point
  showShadows = false, // needs `time` or a launch
  showTimeDots = false,
  timeDotInterval = 0.5, // s

  // Smallest visible area. It grows if a shot would leave it.
  xMax = 60, // m
  yMax = 30, // m
  height = 420, // px
  className = "",
}) {
  const {
    initialHeight, speed, angle, mass, gravity, target, targetTolerance,
    flight, shown, ball, live, elapsed, animating, inFlight, hover, setHover,
  } = sim.graph;
  const shots = sim.shots;
  const hit = sim.hit;

  const wrapRef = useRef(null);
  const [width, setWidth] = useState(720);

  // Draw at real pixel size so text stays readable on any screen
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(entry.contentRect.width);
    });
    observer.observe(wrapRef.current);
    return () => observer.disconnect();
  }, []);

  // ---- Scales (same on both axes, so angles look true) ----
  const pad = { left: 52, right: 20, top: 32, bottom: 44 };
  const plotW = Math.max(100, width - pad.left - pad.right);
  const plotH = height - pad.top - pad.bottom;

  // While animating, don't zoom to fit an unlaunched shot unless it's previewed
  const flights = [
    ...(!animating || showPrediction ? [flight] : []),
    ...(animating ? shots.map((s) => s.flight) : []),
  ];
  const xs = flights.flatMap((f) => f.points.map((p) => p.x));
  const farX = Math.max(xMax, target ?? 0, ...flights.map((f) => f.range)) * 1.05;
  const nearX = Math.min(0, ...xs); // negative if the angle is past 90 degrees
  const highY = Math.max(yMax, ...flights.map((f) => f.maxHeight * 1.15));
  const leftX = nearX - farX * 0.05;

  const scale = Math.min(plotW / (farX - leftX), plotH / highY); // px per meter
  const rightX = leftX + plotW / scale;
  const topY = plotH / scale;

  const sx = (x) => pad.left + (x - leftX) * scale;
  const sy = (y) => pad.top + plotH - y * scale;
  const path = (points) =>
    points.map((p, i) => `${i ? "L" : "M"}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join("");

  const step = niceStep(55 / scale);
  const ticks = (from, to) => {
    const out = [];
    for (let i = Math.ceil(from / step); i * step <= to; i++) out.push(i * step);
    return out;
  };
  const tickText = (n) => Number(n.toFixed(6));

  // ---- Things to draw ----
  const passed = (p) => !animating || (!!live && elapsed >= p.t);

  // Arrows ride the ball; between launches they show the current settings
  const atLaunch = !ball || (animating && !inFlight);
  const vectorAt = atLaunch ? flight.points[0] : ball;
  const vectorScale = 80 / Math.max(atLaunch || !live ? speed : live.speed, 1);

  // Every path on screen, cut off at the ball if still flying
  const trails = animating
    ? shots.map((s) => {
        const flying = s.id === live.id && inFlight;
        const points = flying
          ? [...s.flight.points.filter((p) => p.t < elapsed), stateAt(s.flight.points, elapsed)]
          : s.flight.points;
        return { ...s, points, latest: s.id === live.id };
      })
    : [{ id: 0, points: flight.points, latest: true }];
  const dots = [];
  if (showTimeDots && timeDotInterval > 0 && shown) {
    // Cap the count so long flights don't turn into a solid line
    const gap = Math.max(timeDotInterval, shown.duration / 60);
    const end = animating ? elapsed : shown.duration;
    for (let t = gap; t < end; t += gap) dots.push(stateAt(shown.points, t));
  }

  const ox = sx(0);
  const oy = sy(initialHeight > 0 ? initialHeight : 0);
  const rad = (angle * Math.PI) / 180;
  const done = !!shown && !inFlight;
  const ballSize = clamp(8 * Math.cbrt(mass), 5, 16);
  const labelX = (x) => clamp(sx(x), pad.left + 55, width - pad.right - 55);

  function handlePointer(e) {
    const box = e.currentTarget.getBoundingClientRect();
    const mx = e.clientX - box.left;
    const my = e.clientY - box.top;
    let best = null;
    let bestDist = 30; // px
    for (const trail of trails) {
      for (const p of trail.points) {
        const d = Math.hypot(sx(p.x) - mx, sy(p.y) - my);
        if (d < bestDist) {
          const source = animating ? trail : { speed, mass, gravity };
          best = { ...p, speed: undefined, launchSpeed: source.speed, mass: source.mass, gravity: source.gravity };
          bestDist = d;
        }
      }
    }
    setHover(best);
  }

  return (
    <div ref={wrapRef} className={`w-full ${className}`}>
        <svg
          width={width}
          height={height}
          className="block max-w-full select-none"
          style={{ touchAction: "pan-y" }}
          onPointerMove={handlePointer}
          onPointerDown={handlePointer}
          onPointerLeave={(e) => e.pointerType === "mouse" && setHover(null)}
          role="img"
          aria-label={
            done
              ? `Projectile path: range ${fmt(shown.range)} meters, maximum height ${fmt(
                  shown.maxHeight
                )} meters, flight time ${fmt(shown.duration)} seconds`
              : "Projectile motion graph"
          }
        >
          {/* Graph paper */}
          {ticks(leftX, rightX).map((x) => (
            <g key={`x${x}`}>
              <line x1={sx(x)} x2={sx(x)} y1={pad.top} y2={sy(0)} className="stroke-slate-200" />
              <text x={sx(x)} y={sy(0) + 18} textAnchor="middle" className="fill-slate-500 text-xs">
                {tickText(x)}
              </text>
            </g>
          ))}
          {ticks(0, topY).map((y) => (
            <g key={`y${y}`}>
              <line x1={pad.left} x2={pad.left + plotW} y1={sy(y)} y2={sy(y)} className="stroke-slate-200" />
              <text x={pad.left - 8} y={sy(y) + 4} textAnchor="end" className="fill-slate-500 text-xs">
                {tickText(y)}
              </text>
            </g>
          ))}
          <line x1={pad.left} x2={pad.left + plotW} y1={sy(0)} y2={sy(0)} className="stroke-slate-600" strokeWidth="2" />
          <line x1={pad.left} x2={pad.left} y1={pad.top} y2={sy(0)} className="stroke-slate-600" strokeWidth="2" />
          <text x={pad.left + plotW / 2} y={height - 6} textAnchor="middle" className="fill-slate-600 text-xs font-medium">
            Distance (m)
          </text>
          <text x={8} y={14} className="fill-slate-600 text-xs font-medium">
            Height (m)
          </text>

          {/* Target */}
          {target !== null && (
            <g>
              <line
                x1={sx(target - targetTolerance)}
                x2={sx(target + targetTolerance)}
                y1={sy(0)}
                y2={sy(0)}
                strokeWidth="8"
                strokeLinecap="round"
                className={hit ? "stroke-emerald-500" : "stroke-amber-500"}
              />
              <Label x={labelX(target)} y={sy(0) - 10} textAnchor="middle">
                {hit ? "Hit!" : "Target"}
              </Label>
            </g>
          )}

          {/* Launch height and angle */}
          {initialHeight > 0 && (
            <g>
              <line x1={ox} x2={ox} y1={oy} y2={sy(0)} className="stroke-slate-500" strokeWidth="2" strokeDasharray="3 3" />
              <Label x={ox + 6} y={(oy + sy(0)) / 2 + 5}>
                {fmt(initialHeight)} m
              </Label>
            </g>
          )}
          <line x1={ox} x2={ox + 44} y1={oy} y2={oy} className="stroke-slate-400" />
          <line x1={ox} x2={ox + 44 * Math.cos(rad)} y1={oy} y2={oy - 44 * Math.sin(rad)} className="stroke-slate-400" />
          <path
            d={`M${ox + 28},${oy} A28,28 0 0 ${angle >= 0 ? 0 : 1} ${ox + 28 * Math.cos(rad)},${oy - 28 * Math.sin(rad)}`}
            fill="none"
            className="stroke-slate-600"
            strokeWidth="1.5"
          />
          <Label x={ox + 48} y={oy + (angle >= 0 ? -6 : 16)}>
            {Math.round(angle * 10) / 10}°
          </Label>

          {/* Faint preview of the current settings */}
          {animating && showPrediction && (
            <path d={path(flight.points)} fill="none" className="stroke-slate-500" strokeWidth="2" strokeDasharray="2 6" opacity="0.35" />
          )}

          {/* The path(s): older launches are faded */}
          {trails.map((trail) => (
            <path
              key={trail.id}
              d={path(trail.points)}
              fill="none"
              className={color(trail.id)[0]}
              strokeWidth={trail.latest ? 3.5 : 2.5}
              strokeLinejoin="round"
              opacity={trail.latest ? 1 : 0.4}
            />
          ))}
          {dots.map((p) => (
            <circle key={p.t} cx={sx(p.x)} cy={sy(p.y)} r="4" className={`fill-white ${color(live?.id ?? 0)[0]}`} strokeWidth="2" />
          ))}

          {/* Key points appear as the ball reaches them */}
          <circle cx={ox} cy={oy} r="6" className="fill-slate-900" />
          {showKeyPoints && shown && shown.duration > 0 && (
            <g>
              {shown.apex.t > 0 && passed(shown.apex) && (
                <g>
                  <circle cx={sx(shown.apex.x)} cy={sy(shown.apex.y)} r="6" className="fill-orange-500" />
                  <Label x={labelX(shown.apex.x)} y={sy(shown.apex.y) - 12} textAnchor="middle">
                    Peak: {fmt(shown.apex.y)} m
                  </Label>
                </g>
              )}
              {passed(shown.landing) && (
                <g>
                  <circle cx={sx(shown.landing.x)} cy={sy(0)} r="6" className="fill-rose-600" />
                  <Label x={labelX(shown.landing.x)} y={sy(0) - (target === null ? 12 : 28)} textAnchor="middle">
                    Lands: {fmt(shown.landing.x)} m
                  </Label>
                </g>
              )}
            </g>
          )}

          {/* Shadows: horizontal and vertical motion on their own */}
          {showShadows && ball && (
            <g>
              <path
                d={`M${pad.left},${sy(ball.y)}H${sx(ball.x)}V${sy(0)}`}
                fill="none"
                className="stroke-slate-400"
                strokeDasharray="4 4"
              />
              <circle cx={sx(ball.x)} cy={sy(0)} r="7" className="fill-emerald-600" />
              <circle cx={pad.left} cy={sy(ball.y)} r="7" className="fill-violet-600" />
            </g>
          )}

          {ball && <circle cx={sx(ball.x)} cy={sy(ball.y)} r={ballSize} className={`stroke-white ${color(live?.id ?? 0)[1]}`} strokeWidth="2" />}

          {/* Arrows on the ball; hidden while hovering to avoid two sets */}
          {showVelocity && !hover && (
            <Vectors x={sx(vectorAt.x)} y={sy(vectorAt.y)} vx={vectorAt.vx} vy={vectorAt.vy} scale={vectorScale} />
          )}

          {/* Hovered point: small marker, its vectors and its numbers */}
          {hover && (() => {
            const x = sx(hover.x);
            const y = sy(hover.y);
            const rows = [
              ["fill-slate-600", `t = ${hover.t.toFixed(2)} s`],
              ["fill-emerald-700", `vx = ${fmt(hover.vx)} m/s`],
              ["fill-violet-700", `vy = ${fmt(hover.vy)} m/s`],
              ["fill-slate-900", `v = ${fmt(Math.hypot(hover.vx, hover.vy))} m/s`],
            ];
            // Left of the point, since the arrows mostly point right
            const boxX = x - 142 >= 0 ? x - 142 : Math.min(x + 100, width - 130);
            const boxY = clamp(y - 92, 2, height - 86);
            return (
              <g pointerEvents="none">
                <Vectors x={x} y={y} vx={hover.vx} vy={hover.vy} scale={80 / Math.max(hover.launchSpeed, 1)} />
                <circle cx={x} cy={y} r="4" className="fill-white stroke-slate-900" strokeWidth="2" />
                {showTooltip && (
                  <g>
                    <rect x={boxX} y={boxY} width="128" height="84" rx="8" className="fill-white stroke-slate-300" opacity="0.95" />
                    {rows.map(([tone, text], i) => (
                      <text key={i} x={boxX + 10} y={boxY + 21 + i * 18} className={`text-sm font-semibold tabular-nums ${tone}`}>
                        {text}
                      </text>
                    ))}
                  </g>
                )}
              </g>
            );
          })()}
        </svg>
    </div>
  );
}