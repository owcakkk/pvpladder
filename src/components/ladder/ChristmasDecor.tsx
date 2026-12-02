const RED = "var(--christmas-red)";
const BERRY = "var(--christmas-berry)";
const GOLD = "var(--christmas-gold)";
const FROST = "var(--christmas-frost)";

const FLAKES = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  left: `${(i * 4.2 + (i % 3) * 1.1) % 98}%`,
  size: 4 + (i % 4) * 2,
  duration: 10 + (i % 6) * 2.5,
  delay: -((i * 1.7) % 14),
  opacity: 0.25 + (i % 4) * 0.14,
}));

// Larger snowflake sprites that drift down slower and spin as they fall.
const GLYPHS = Array.from({ length: 7 }, (_, i) => ({
  id: i,
  left: `${5 + i * 13.5}%`,
  size: 14 + (i % 3) * 5,
  duration: 18 + (i % 4) * 5,
  delay: -((i * 4.3) % 20),
  opacity: 0.18 + (i % 3) * 0.09,
}));

const BULBS = [
  "bg-christmas-red shadow-christmas-red",
  "bg-christmas-gold shadow-christmas-gold",
  "bg-christmas-berry shadow-christmas-berry",
  "bg-christmas-frost shadow-christmas-frost",
];

// Frost icicles hanging from the very top edge of the page.
const ICICLES = Array.from({ length: 16 }, (_, i) => ({
  id: i,
  left: `${(i * 6.4 + (i % 2) * 2.4) % 97}%`,
  height: 12 + ((i * 7) % 5) * 5,
  width: 7 + (i % 3) * 3,
  opacity: 0.26 + (i % 4) * 0.08,
}));

// Baubles on strings hanging from the top of the page.
const ORNAMENTS = Array.from({ length: 8 }, (_, i) => ({
  id: i,
  left: `${5 + i * 10}%`,
  string: 10 + (i % 4) * 9,
  size: 13 + (i % 3) * 4,
  delay: (i % 5) * 0.55,
  color: [RED, GOLD, BERRY, FROST][i % 4] ?? RED,
}));

const SPARKLES = Array.from({ length: 14 }, (_, i) => ({
  id: i,
  left: `${(i * 7.3 + 3) % 96}%`,
  top: `${(i * 11.7 + 6) % 86}%`,
  size: 8 + (i % 3) * 5,
  delay: (i % 6) * 0.55,
  color: i % 3 === 0 ? GOLD : FROST,
}));

function SnowflakeGlyph({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
      {[0, 60, 120].map((a) => (
        <g key={a} transform={`rotate(${a} 12 12)`}>
          <line x1="12" y1="2.5" x2="12" y2="21.5" />
          <line x1="12" y1="6" x2="15" y2="3.6" />
          <line x1="12" y1="6" x2="9" y2="3.6" />
          <line x1="12" y1="18" x2="15" y2="20.4" />
          <line x1="12" y1="18" x2="9" y2="20.4" />
        </g>
      ))}
    </svg>
  );
}

function Bauble({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size * 1.6} viewBox="0 0 24 38" fill="none" aria-hidden="true">
      <rect x="9" y="5" width="6" height="5" rx="1.2" fill={GOLD} />
      <circle cx="12" cy="24" r="11" fill={color} />
      <circle cx="8" cy="19.5" r="3" fill={FROST} opacity="0.35" />
    </svg>
  );
}

function GiftBox({ size, body, ribbon }: { size: number; body: string; ribbon: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true">
      <rect x="5" y="15" width="30" height="21" rx="2" fill={body} />
      <rect x="3" y="10" width="34" height="8" rx="2" fill={body} opacity="0.85" />
      <rect x="17" y="10" width="6" height="26" fill={ribbon} />
      <path d="M20 10c-3-6-9-7-9-3s6 3 9 3z" fill={ribbon} />
      <path d="M20 10c3-6 9-7 9-3s-6 3-9 3z" fill={ribbon} />
    </svg>
  );
}

function CandyCane({ size }: { size: number }) {
  const d = "M16 36V14a7 7 0 0 0-14 0";
  return (
    <svg width={size} height={size * 1.6} viewBox="0 0 24 40" fill="none" aria-hidden="true">
      <path d={d} stroke={RED} strokeWidth="6" strokeLinecap="round" />
      <path d={d} stroke={FROST} strokeWidth="6" strokeDasharray="4 6" strokeDashoffset="2" />
    </svg>
  );
}

function Snowman({ size }: { size: number }) {
  return (
    <svg width={size} height={size * 1.2} viewBox="0 0 40 48" fill="none" aria-hidden="true">
      <circle cx="20" cy="35" r="12" fill={FROST} />
      <circle cx="20" cy="16" r="8.5" fill={FROST} />
      <rect x="14.5" y="0" width="11" height="6.5" rx="1.5" fill={BERRY} />
      <rect x="14.5" y="3.5" width="11" height="2.5" fill={GOLD} />
      <rect x="11.5" y="5.5" width="17" height="3" rx="1.5" fill={BERRY} />
      <path d="M12.5 21.5c4.5 3.5 10.5 3.5 15 0l1.5 4.5c-5.5 3.5-12.5 3.5-18 0z" fill={RED} />
      <circle cx="17" cy="14" r="1.3" fill="var(--background)" />
      <circle cx="23" cy="14" r="1.3" fill="var(--background)" />
      <path d="M20 16.5l5 2-5 2z" fill={GOLD} />
      <circle cx="20" cy="31" r="1.6" fill={BERRY} />
      <circle cx="20" cy="37" r="1.6" fill={BERRY} />
    </svg>
  );
}

function Sparkle({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0l2.2 9.8L24 12l-9.8 2.2L12 24l-2.2-9.8L0 12l9.8-2.2z" fill={color} />
    </svg>
  );
}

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
      {GLYPHS.map((g) => (
        <span
          key={`glyph-${g.id}`}
          className="christmas-flake absolute -top-8"
          style={{
            left: g.left,
            opacity: g.opacity,
            animationDuration: `${g.duration}s`,
            animationDelay: `${g.delay}s`,
          }}
        >
          <span className="christmas-glyph-spin block">
            <SnowflakeGlyph size={g.size} color={FROST} />
          </span>
        </span>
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

export function ChristmasIcicles() {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 h-9 overflow-hidden" aria-hidden="true">
      {ICICLES.map((ic) => (
        <span
          key={ic.id}
          className="absolute top-0 bg-christmas-frost-soft"
          style={{
            left: ic.left,
            width: ic.width,
            height: ic.height,
            opacity: ic.opacity,
            clipPath: "polygon(0 0, 100% 0, 50% 100%)",
          }}
        />
      ))}
    </div>
  );
}

export function ChristmasOrnaments() {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-40 h-24 overflow-hidden" aria-hidden="true">
      {ORNAMENTS.map((o) => (
        <span
          key={o.id}
          className="christmas-ornament absolute top-0 flex flex-col items-center"
          style={{ left: o.left, animationDelay: `${o.delay}s` }}
        >
          <span className="block w-px bg-christmas-frost-soft" style={{ height: o.string }} />
          <Bauble size={o.size} color={o.color} />
        </span>
      ))}
    </div>
  );
}

export function ChristmasSparkles() {
  return (
    <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden" aria-hidden="true">
      {SPARKLES.map((s) => (
        <span
          key={s.id}
          className="christmas-sparkle absolute"
          style={{ left: s.left, top: s.top, animationDelay: `${s.delay}s` }}
        >
          <Sparkle size={s.size} color={s.color} />
        </span>
      ))}
    </div>
  );
}

// Soft frosted edges, like cold glass around the page.
export function ChristmasFrostFrame() {
  return (
    <div
      className="pointer-events-none fixed inset-0 z-30"
      aria-hidden="true"
      style={{
        background:
          "radial-gradient(ellipse 115% 90% at 50% 50%, transparent 55%, color-mix(in oklab, var(--christmas-frost) 12%, transparent) 100%)",
      }}
    />
  );
}

// Snowdrift at the end of the page with gifts, candy canes and a snowman.
// Rendered inside the page flow (absolute) so it never sits over mid-page content.
export function ChristmasSnowdrift() {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-40 h-28 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-x-0 bottom-0 h-full"
        style={{
          background:
            "linear-gradient(to top, color-mix(in oklab, var(--christmas-frost) 16%, transparent), transparent 85%)",
        }}
      />
      <span className="absolute -bottom-10 left-[6%] h-20 w-56 rounded-full bg-christmas-frost-drift" />
      <span className="absolute -bottom-12 left-[38%] h-24 w-72 rounded-full bg-christmas-frost-drift" />
      <span className="absolute -bottom-10 right-[4%] h-20 w-64 rounded-full bg-christmas-frost-drift" />

      <span className="absolute bottom-1 left-[3%]"><Snowman size={40} /></span>
      <span className="absolute bottom-1 left-[12%]"><GiftBox size={30} body={RED} ribbon={GOLD} /></span>
      <span className="absolute bottom-1 left-[19%]"><GiftBox size={22} body={BERRY} ribbon={GOLD} /></span>
      <span className="absolute bottom-1 left-[26%]"><CandyCane size={18} /></span>

      <span className="absolute bottom-1 right-[26%]"><CandyCane size={18} /></span>
      <span className="absolute bottom-1 right-[18%]"><GiftBox size={24} body={GOLD} ribbon={RED} /></span>
      <span className="absolute bottom-1 right-[10%]"><GiftBox size={32} body={BERRY} ribbon={GOLD} /></span>
      <span className="absolute bottom-2 right-[3%]"><SnowflakeGlyph size={26} color={FROST} /></span>
    </div>
  );
}

// Everything except the snowfall, the header's own lights and the in-flow snowdrift.
export function ChristmasScene() {
  return (
    <>
      <ChristmasFrostFrame />
      <ChristmasIcicles />
      <ChristmasOrnaments />
      <ChristmasSparkles />
    </>
  );
}
