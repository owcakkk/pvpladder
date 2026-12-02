const FLAKES = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${(i * 4.2 + (i % 3) * 1.1) % 98}%`,
  size: 4 + (i % 4) * 2,
  duration: 10 + (i % 6) * 2.5,
  delay: -((i * 1.7) % 14),
  opacity: 0.25 + (i % 4) * 0.14,
}));

const BULBS = [
  "bg-christmas-red shadow-christmas-red",
  "bg-christmas-gold shadow-christmas-gold",
  "bg-christmas-berry shadow-christmas-berry",
  "bg-christmas-frost shadow-christmas-frost",
];

export function ChristmasSnowfall() {
  return (
    <div className="christmas-snowfall pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
      {FLAKES.map((f) => (
        <span
          key={f.id}
          className="christmas-flake absolute -top-3 rounded-full bg-christmas-frost"
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
          }}
        />
      ))}
    </div>
  );
}

export function ChristmasHeaderLights() {
  return (
    <div className="pointer-events-none absolute inset-x-3 -top-1.5 flex items-center justify-between" aria-hidden="true">
      {Array.from({ length: 18 }, (_, i) => (
        <span
          key={i}
          className={`christmas-bulb h-2 w-2 rounded-full ${BULBS[i % BULBS.length]}`}
          style={{ animationDelay: `${(i % 4) * 0.6}s` }}
        />
      ))}
    </div>
  );
}