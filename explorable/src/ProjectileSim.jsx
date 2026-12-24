import { useEffect, useMemo, useRef, useState } from "react";

const AIR_DENSITY = 1.225; // kg/m^3, sea level on Earth

/**
 * Computes a full flight. SI units, angle in degrees above horizontal.
 * Also exported so you can use e.g. `simulate(props).duration` as a slider max.
 */
export function simulate({
  initialHeight = 0,
  speed = 20,
  angle = 45,
  mass = 1,
  gravity = 9.81,
  airResistance = false,
  radius = 0.1,
  dragCoefficient = 0.47, // smooth sphere
}) {
  // Guard against slider values that would break the math
  const h = Math.max(0, Number(initialHeight) || 0);
  const v = Math.max(0, Number(speed) || 0);
  const g = Math.max(0.1, Number(gravity) || 0);
  const m = Math.max(0.01, Number(mass) || 0);
  const rad = ((Number(angle) || 0) * Math.PI) / 180;
  const vx0 = v * Math.cos(rad);
  const vy0 = v * Math.sin(rad);
  const start = { t: 0, x: 0, y: h, vx: vx0, vy: vy0 };

  // On the ground and not heading upward: nothing happens
  if (h === 0 && vy0 <= 0) return finish([start], start);

  if (!airResistance) {
    // Exact solution
    const at = (t) => ({
      t,
      x: vx0 * t,
      y: h + vy0 * t - 0.5 * g * t * t,
      vx: vx0,
      vy: vy0 - g * t,
    });
    const duration = (vy0 + Math.sqrt(vy0 * vy0 + 2 * g * h)) / g;
    const points = Array.from({ length: 401 }, (_, i) => at((duration * i) / 400));
    points[400].y = 0;
    return finish(points, at(Math.max(0, vy0 / g)));
  }

  // With quadratic drag there is no simple formula, so step it with RK4
  const k = (0.5 * AIR_DENSITY * dragCoefficient * Math.PI * radius * radius) / m;
  const deriv = ([, , vx, vy]) => {
    const s = Math.hypot(vx, vy);
    return [vx, vy, -k * s * vx, -g - k * s * vy];
  };
  const add = (a, b, f) => a.map((n, i) => n + b[i] * f);

  const points = [start];
  let state = [0, h, vx0, vy0];
  let t = 0;
  let apex = vy0 <= 0 ? start : null;

  for (let i = 0; i < 200000; i++) {
    // Smaller steps when drag is strong, to stay stable
    const dt = Math.min(0.005, 0.2 / (k * Math.hypot(state[2], state[3]) + 1e-9));
    const k1 = deriv(state);
    const k2 = deriv(add(state, k1, dt / 2));
    const k3 = deriv(add(state, k2, dt / 2));
    const k4 = deriv(add(state, k3, dt));
    state = state.map((n, j) => n + (dt / 6) * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]));
    t += dt;

    const prev = points[points.length - 1];
    const next = { t, x: state[0], y: state[1], vx: state[2], vy: state[3] };

    if (!apex && next.vy <= 0) apex = lerp(prev, next, prev.vy / (prev.vy - next.vy));
    if (next.y <= 0) {
      points.push({ ...lerp(prev, next, prev.y / (prev.y - next.y)), y: 0 });
      break;
    }
    points.push(next);
  }
  return finish(points, apex ?? points[points.length - 1]);
}

function finish(points, apex) {
  const landing = points[points.length - 1];
  return {
    points,
    apex,
    landing,
    duration: landing.t,
    range: landing.x,
    maxHeight: apex.y,
    impactSpeed: Math.hypot(landing.vx, landing.vy),
  };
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

// One color per launch, so trails can be told apart
const SHOT_COLORS = [
  ["stroke-blue-600", "fill-blue-600", "bg-blue-600"],
  ["stroke-emerald-600", "fill-emerald-600", "bg-emerald-600"],
  ["stroke-violet-600", "fill-violet-600", "bg-violet-600"],
  ["stroke-amber-600", "fill-amber-600", "bg-amber-600"],
  ["stroke-pink-600", "fill-pink-600", "bg-pink-600"],
];

export default function ProjectileSim({
  // Physics
  initialHeight = 0, // m
  speed = 20, // m/s
  angle = 45, // degrees
  mass = 1, // kg (only matters with air resistance)
  gravity = 9.81, // m/s^2
  airResistance = false,
  radius = 0.1, // m
  dragCoefficient = 0.47,

  // Animation
  animate = true, // false draws the whole path right away
  showPrediction = false, // faint preview of where the current settings will go
  playbackRate = 1, // 1 = real time, 0.5 = slow motion
  maxTrails = 5, // launches kept on screen (1 = only the latest)

  // Display
  time = null, // seconds; a number scrubs by hand and turns off animation
  showKeyPoints = true,
  showVelocity = false,
  showShadows = false, // needs `time`
  showTimeDots = false,
  timeDotInterval = 0.5, // s
  showStats = true,
  previousShot = null, // object of physics props, drawn faded
  target = null, // distance in m
  targetTolerance = 1, // m

  // Smallest visible area. It grows if a shot would leave it.
  xMax = 60, // m
  yMax = 30, // m
  height = 420, // px
  className = "",
}) {
  const wrapRef = useRef(null);
  const [width, setWidth] = useState(720);
  const [hover, setHover] = useState(null);

  // Launches so far, oldest first. The last one is the live shot.
  const [shots, setShots] = useState([]);
  const [elapsed, setElapsed] = useState(0);
  const nextId = useRef(0);
  const rateRef = useRef(playbackRate);
  rateRef.current = playbackRate;

  const animating = animate && time === null;
  const live = animating ? shots[shots.length - 1] : undefined;
  const inFlight = !!live && elapsed < live.flight.duration;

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

  // Draw at real pixel size so text stays readable on any screen
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width > 0) setWidth(entry.contentRect.width);
    });
    observer.observe(wrapRef.current);
    return () => observer.disconnect();
  }, []);

  const flight = useMemo(
    () =>
      simulate({ initialHeight, speed, angle, mass, gravity, airResistance, radius, dragCoefficient }),
    [initialHeight, speed, angle, mass, gravity, airResistance, radius, dragCoefficient]
  );
  const ghost = previousShot ? simulate(previousShot) : null;

  function launch() {
    const id = nextId.current++;
    const shot = { id, flight, angle, speed, initialHeight, mass, gravity, airResistance };
    setElapsed(0);
    setHover(null);
    setShots((old) => [...old, shot].slice(-Math.max(1, maxTrails)));
  }

  function clear() {
    setShots([]);
    setHover(null);
  }

  // ---- Scales (same on both axes, so angles look true) ----
  const pad = { left: 52, right: 20, top: 32, bottom: 44 };
  const plotW = Math.max(100, width - pad.left - pad.right);
  const plotH = height - pad.top - pad.bottom;

  // While animating, don't zoom to fit an unlaunched shot unless it's previewed
  const flights = [
    ...(!animating || showPrediction ? [flight] : []),
    ...(animating ? shots.map((s) => s.flight) : []),
    ...(ghost ? [ghost] : []),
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
  // `shown` is the flight that the ball, key points and stats describe
  const shown = animating ? live?.flight : flight;
  const now = !animating ? time : live ? elapsed : null;
  const ball = shown && now !== null ? stateAt(shown.points, now) : null;
  const done = !!shown && !inFlight;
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
  const color = (id) => SHOT_COLORS[id % SHOT_COLORS.length];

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
  const hit = target !== null && done && Math.abs(shown.range - target) <= targetTolerance;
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
          best = p;
          bestDist = d;
        }
      }
    }
    setHover(best);
  }
  const probe = hover;

  return (
    <div className={`w-full rounded-xl border border-slate-200 bg-white p-3 ${className}`}>
      {animating && (
        <div className="mb-2 flex gap-2">
          <button type="button" onClick={launch} className="rounded-lg bg-blue-600 px-5 py-2 font-semibold text-white hover:bg-blue-700">
            Launch
          </button>
          <button type="button" onClick={clear} disabled={!shots.length} className="rounded-lg bg-slate-100 px-4 py-2 font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-40">
            Clear
          </button>
        </div>
      )}

      <div ref={wrapRef} className="w-full">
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

          {/* Previous shot */}
          {ghost && (
            <path d={path(ghost.points)} fill="none" className="stroke-slate-400" strokeWidth="2" strokeDasharray="6 5" />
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

          {/* Velocity: total, horizontal, vertical */}
          {showVelocity && (
            <g>
              <Arrow
                className="fill-emerald-600 stroke-emerald-600"
                x1={sx(vectorAt.x)}
                y1={sy(vectorAt.y)}
                x2={sx(vectorAt.x) + vectorAt.vx * vectorScale}
                y2={sy(vectorAt.y)}
              />
              <Arrow
                className="fill-violet-600 stroke-violet-600"
                x1={sx(vectorAt.x)}
                y1={sy(vectorAt.y)}
                x2={sx(vectorAt.x)}
                y2={sy(vectorAt.y) - vectorAt.vy * vectorScale}
              />
              <Arrow
                className="fill-slate-800 stroke-slate-800"
                x1={sx(vectorAt.x)}
                y1={sy(vectorAt.y)}
                x2={sx(vectorAt.x) + vectorAt.vx * vectorScale}
                y2={sy(vectorAt.y) - vectorAt.vy * vectorScale}
              />
            </g>
          )}

          {ball && <circle cx={sx(ball.x)} cy={sy(ball.y)} r="8" className={`stroke-white ${color(live?.id ?? 0)[1]}`} strokeWidth="2" />}

          {/* Hover readout */}
          {probe && (
            <g pointerEvents="none">
              <circle cx={sx(probe.x)} cy={sy(probe.y)} r="7" fill="none" className="stroke-slate-900" strokeWidth="2" />
              <Label x={width - pad.right - 4} y={16} textAnchor="end">
                t = {probe.t.toFixed(2)} s · x = {fmt(probe.x)} m · y = {fmt(probe.y)} m
              </Label>
            </g>
          )}
        </svg>
      </div>

      {showStats && (
        <dl className="mt-2 grid grid-cols-2 gap-2 text-center sm:grid-cols-4">
          {[
            // These count up while the ball is in the air
            ["Flight time", inFlight ? ball.t : shown?.duration, "s"],
            ["Distance", inFlight ? ball.x : shown?.range, "m"],
            [inFlight ? "Height" : "Max height", inFlight ? ball.y : shown?.maxHeight, "m"],
            [inFlight ? "Speed" : "Landing speed", inFlight ? Math.hypot(ball.vx, ball.vy) : shown?.impactSpeed, "m/s"],
          ].map(([name, value, unit]) => (
            <div key={name} className="rounded-lg bg-slate-100 px-2 py-1.5">
              <dt className="text-xs text-slate-500">{name}</dt>
              <dd className="text-lg font-semibold tabular-nums text-slate-900">
                {value === undefined ? "–" : `${fmt(value)} ${unit}`}
              </dd>
            </div>
          ))}
        </dl>
      )}

      {/* What was different about each launch */}
      {animating && shots.length > 1 && (
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-700">
          {shots.map((s) => (
            <li key={s.id} className="flex items-center gap-1.5">
              <span className={`h-3 w-3 rounded-full ${color(s.id)[2]}`} />
              {s.angle}°, {s.speed} m/s, {s.initialHeight} m high, g = {s.gravity}
              {s.airResistance && `, ${s.mass} kg with air`}
              {(s.id !== live.id || !inFlight) && ` → ${fmt(s.flight.range)} m`}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
