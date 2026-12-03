/**
 * Ilustraciones SVG originales y locales (sin logotipos, marcas ni personajes).
 * Paleta: crema, rosa pastel, salvia, rosa viejo, ciruela, dorado.
 * Para usar una fotografía en su lugar, define `imageUrl` en src/config/*.
 */
import type { ReactNode } from 'react'
import type { IllustrationKey } from './keys'

const C = {
  cream: '#FAF4EC',
  blush: '#EBCBD2',
  blushSoft: '#F5E3E7',
  sage: '#B8C4AD',
  sageDeep: '#8A9A7B',
  rose: '#B97D8A',
  plum: '#69474E',
  paper: '#FFFBF7',
  gold: '#D6B77C',
  terracotta: '#D99A7E',
  red: '#C8665E',
  green: '#7E9A6A',
}

const Flower = ({ x, y, r = 7, petal = C.blush, center = C.gold }: { x: number; y: number; r?: number; petal?: string; center?: string }) => (
  <g>
    {[0, 72, 144, 216, 288].map((a) => (
      <circle key={a} cx={x + Math.cos((a * Math.PI) / 180) * r * 0.75} cy={y + Math.sin((a * Math.PI) / 180) * r * 0.75} r={r * 0.6} fill={petal} />
    ))}
    <circle cx={x} cy={y} r={r * 0.4} fill={center} />
  </g>
)

const Star = ({ x, y, s = 5, fill = C.gold }: { x: number; y: number; s?: number; fill?: string }) => (
  <path d={`M${x} ${y - s}L${x + s * 0.3} ${y - s * 0.3}L${x + s} ${y}L${x + s * 0.3} ${y + s * 0.3}L${x} ${y + s}L${x - s * 0.3} ${y + s * 0.3}L${x - s} ${y}L${x - s * 0.3} ${y - s * 0.3}Z`} fill={fill} />
)

const Heart = ({ x, y, s = 1, fill = C.rose }: { x: number; y: number; s?: number; fill?: string }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0 3C-2-1-8-1-8 4c0 4 8 9 8 9s8-5 8-9c0-5-6-5-8-1z" fill={fill} />
)

const drawings: Record<IllustrationKey, ReactNode> = {
  bouquet: (
    <>
      <path d="M44 62 L60 108 L76 62 Z" fill={C.paper} stroke={C.rose} strokeWidth="2" />
      <path d="M50 66 L60 100 L70 66" fill={C.blushSoft} />
      <path d="M53 86 q7 -4 14 0" stroke={C.gold} strokeWidth="3" fill="none" />
      <path d="M48 58 q-14 -8 -14 -22" stroke={C.sageDeep} strokeWidth="2.5" fill="none" />
      <ellipse cx="38" cy="46" rx="7" ry="3.5" fill={C.sage} transform="rotate(-40 38 46)" />
      <ellipse cx="82" cy="46" rx="7" ry="3.5" fill={C.sage} transform="rotate(40 82 46)" />
      <Flower x={60} y={38} r={11} petal={C.rose} />
      <Flower x={44} y={50} r={9} />
      <Flower x={76} y={50} r={9} />
      <Flower x={60} y={58} r={8} petal={C.paper} />
      <Star x={24} y={28} s={4} />
      <Star x={96} y={24} s={5} />
    </>
  ),
  sunrise: (
    <>
      <circle cx="60" cy="72" r="24" fill={C.gold} opacity="0.9" />
      {[...Array(9)].map((_, i) => {
        const a = Math.PI + (i * Math.PI) / 8
        return <line key={i} x1={60 + Math.cos(a) * 30} y1={72 + Math.sin(a) * 30} x2={60 + Math.cos(a) * 40} y2={72 + Math.sin(a) * 40} stroke={C.gold} strokeWidth="3" strokeLinecap="round" />
      })}
      <rect x="10" y="72" width="100" height="30" rx="6" fill={C.sage} />
      <path d="M10 80 q25 -8 50 0 t50 0 v22 h-100 z" fill={C.sageDeep} opacity="0.5" />
      <path d="M44 84 h28 v10 a10 10 0 0 1 -10 10 h-8 a10 10 0 0 1 -10 -10z" fill={C.paper} stroke={C.plum} strokeWidth="2" />
      <path d="M72 88 a5 5 0 0 1 0 10" stroke={C.plum} strokeWidth="2" fill="none" />
      <path d="M52 78 q3 -5 0 -9 M60 78 q3 -5 0 -9" stroke={C.rose} strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
  house: (
    <>
      <path d="M24 58 L60 28 L96 58" fill="none" stroke={C.plum} strokeWidth="3" strokeLinejoin="round" />
      <path d="M30 56 L60 32 L90 56 V96 H30 Z" fill={C.paper} />
      <path d="M26 58 L60 30 L94 58" fill={C.rose} opacity="0.9" />
      <rect x="52" y="72" width="16" height="24" rx="8" fill={C.sage} />
      <rect x="36" y="64" width="12" height="12" rx="2" fill={C.blush} />
      <rect x="72" y="64" width="12" height="12" rx="2" fill={C.blush} />
      <Heart x={60} y={50} s={0.7} fill={C.gold} />
      <rect x="18" y="96" width="84" height="4" rx="2" fill={C.sageDeep} />
      <Flower x={24} y={92} r={5} />
      <Flower x={96} y={92} r={5} petal={C.rose} />
    </>
  ),
  cards: (
    <>
      <g transform="rotate(-16 60 70)">
        <rect x="34" y="36" width="40" height="58" rx="7" fill={C.sage} stroke={C.paper} strokeWidth="2" />
      </g>
      <g transform="rotate(14 60 70)">
        <rect x="46" y="36" width="40" height="58" rx="7" fill={C.blush} stroke={C.paper} strokeWidth="2" />
      </g>
      <rect x="40" y="30" width="40" height="60" rx="7" fill={C.rose} stroke={C.paper} strokeWidth="2.5" />
      <rect x="45" y="35" width="30" height="50" rx="4" fill="none" stroke={C.gold} strokeWidth="1.5" strokeDasharray="3 3" />
      <text x="60" y="68" textAnchor="middle" fontSize="26" fontFamily="Georgia, serif" fill={C.paper}>?</text>
      <Star x={22} y={30} s={5} />
      <Star x={98} y={38} s={4} />
      <Star x={92} y={98} s={3} />
    </>
  ),
  plate: (
    <>
      <circle cx="60" cy="64" r="34" fill={C.paper} stroke={C.blush} strokeWidth="4" />
      <circle cx="60" cy="64" r="22" fill="none" stroke={C.blush} strokeWidth="1.5" />
      <rect x="16" y="36" width="4" height="56" rx="2" fill={C.plum} />
      <path d="M13 36 v14 a5 5 0 0 0 10 0 v-14" stroke={C.plum} strokeWidth="2" fill="none" />
      <path d="M100 36 q8 14 0 28 v28" stroke={C.plum} strokeWidth="4" strokeLinecap="round" fill="none" />
      <Heart x={60} y={58} s={1} fill={C.rose} />
    </>
  ),
  sparkles: (
    <>
      <Star x={60} y={58} s={22} />
      <Star x={30} y={34} s={9} fill={C.rose} />
      <Star x={92} y={36} s={7} fill={C.sage} />
      <Star x={88} y={88} s={10} fill={C.blush} />
      <Star x={28} y={86} s={6} />
    </>
  ),
  envelope: (
    <>
      <rect x="20" y="38" width="80" height="54" rx="6" fill={C.paper} stroke={C.rose} strokeWidth="2" />
      <path d="M20 42 L60 70 L100 42" fill="none" stroke={C.rose} strokeWidth="2" />
      <path d="M20 92 L50 66 M100 92 L70 66" stroke={C.blush} strokeWidth="2" />
      <circle cx="60" cy="70" r="10" fill={C.rose} />
      <Heart x={60} y={65} s={0.6} fill={C.paper} />
      <Flower x={26} y={34} r={6} />
      <Star x={98} y={28} s={4} />
    </>
  ),
  chilaquiles: (
    <>
      <ellipse cx="60" cy="74" rx="44" ry="24" fill={C.paper} stroke={C.blush} strokeWidth="3" />
      <ellipse cx="60" cy="70" rx="34" ry="16" fill={C.red} />
      {[[40, 66, -20], [52, 60, 10], [66, 62, -8], [78, 68, 22], [56, 74, 30], [70, 76, -25], [44, 76, 5]].map(([x, y, r], i) => (
        <path key={i} d="M-8 5 L0 -7 L8 5 Z" transform={`translate(${x} ${y}) rotate(${r})`} fill={C.gold} stroke="#C79A52" strokeWidth="1" />
      ))}
      <path d="M38 64 q10 -6 20 0 t22 2" stroke={C.paper} strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="62" cy="68" r="7" fill={C.paper} />
      <circle cx="62" cy="68" r="3.2" fill={C.gold} />
      <circle cx="46" cy="70" r="2" fill={C.green} />
      <circle cx="74" cy="64" r="2" fill={C.green} />
      <circle cx="54" cy="78" r="1.8" fill={C.green} />
      <path d="M52 40 q4 -6 0 -12 M62 40 q4 -6 0 -12 M72 40 q4 -6 0 -12" stroke={C.rose} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7" />
    </>
  ),
  'ice-cream': (
    <>
      <path d="M44 62 L60 108 L76 62 Z" fill={C.gold} />
      <path d="M48 66 L72 66 M50 74 L70 74 M53 82 L67 82 M46 64 L66 98 M74 64 L54 98" stroke="#C79A52" strokeWidth="1.2" />
      <circle cx="50" cy="56" r="14" fill={C.blush} />
      <circle cx="70" cy="56" r="14" fill={C.sage} />
      <circle cx="60" cy="40" r="15" fill={C.paper} stroke={C.blushSoft} strokeWidth="2" />
      <circle cx="60" cy="26" r="5" fill={C.red} />
      <path d="M60 22 q2 -6 6 -8" stroke={C.green} strokeWidth="1.5" fill="none" />
      {[[54, 38], [64, 44], [58, 48], [48, 58], [72, 52]].map(([x, y], i) => (
        <rect key={i} x={x} y={y} width="4" height="1.6" rx="0.8" fill={i % 2 ? C.rose : C.gold} transform={`rotate(${i * 40} ${x} ${y})`} />
      ))}
      <Star x={94} y={30} s={5} />
    </>
  ),
  'letter-painting': (
    <>
      <path d="M68 100 L80 32 M100 100 L88 32 M74 80 H94" stroke={C.plum} strokeWidth="3" strokeLinecap="round" />
      <rect x="62" y="26" width="44" height="38" rx="3" fill={C.paper} stroke={C.gold} strokeWidth="3" />
      <circle cx="96" cy="36" r="5" fill={C.gold} />
      <path d="M66 58 q8 -14 16 -6 t20 -4 v14 h-36z" fill={C.sage} />
      <Flower x={76} y={44} r={5} petal={C.rose} />
      <g transform="rotate(-8 36 70)">
        <rect x="14" y="52" width="44" height="36" rx="3" fill={C.paper} stroke={C.rose} strokeWidth="2" />
        <path d="M14 54 L36 72 L58 54" fill="none" stroke={C.rose} strokeWidth="2" />
        <Heart x={36} y={70} s={0.6} fill={C.rose} />
      </g>
      <Star x={26} y={30} s={5} />
    </>
  ),
  'ping-pong': (
    <>
      <ellipse cx="60" cy="98" rx="42" ry="6" fill={C.sage} opacity="0.5" />
      <g transform="rotate(-30 42 56)">
        <circle cx="42" cy="50" r="20" fill={C.rose} />
        <rect x="38" y="68" width="8" height="24" rx="3" fill={C.gold} />
      </g>
      <g transform="rotate(30 80 60)">
        <circle cx="80" cy="54" r="20" fill={C.sageDeep} />
        <rect x="76" y="72" width="8" height="24" rx="3" fill={C.gold} />
      </g>
      <circle cx="62" cy="26" r="7" fill={C.paper} stroke={C.blush} strokeWidth="2" />
      <path d="M40 22 q10 -8 16 0" stroke={C.blush} strokeWidth="2" fill="none" strokeDasharray="2 3" />
    </>
  ),
  massage: (
    <>
      <ellipse cx="60" cy="96" rx="44" ry="7" fill={C.sage} opacity="0.5" />
      <ellipse cx="36" cy="88" rx="14" ry="7" fill={C.plum} opacity="0.75" />
      <ellipse cx="38" cy="78" rx="11" ry="5.5" fill={C.sageDeep} />
      <ellipse cx="39" cy="70" rx="8" ry="4" fill={C.paper} stroke={C.blush} />
      <rect x="70" y="62" width="12" height="28" rx="3" fill={C.paper} stroke={C.blush} strokeWidth="2" />
      <rect x="86" y="70" width="10" height="20" rx="3" fill={C.paper} stroke={C.blush} strokeWidth="2" />
      <path d="M76 62 q-4 -8 0 -12 q4 4 0 12" fill={C.gold} />
      <path d="M91 70 q-3 -6 0 -9 q3 3 0 9" fill={C.gold} />
      <g transform="translate(56 40)">
        {[-50, -25, 0, 25, 50].map((r) => (
          <ellipse key={r} cx="0" cy="-10" rx="6" ry="14" fill={r === 0 ? C.rose : C.blush} transform={`rotate(${r})`} />
        ))}
      </g>
    </>
  ),
  race: (
    <>
      <rect x="22" y="48" width="76" height="38" rx="19" fill={C.rose} />
      <circle cx="42" cy="67" r="9" fill={C.paper} opacity="0.85" />
      <rect x="39" y="59" width="6" height="16" rx="2" fill={C.plum} />
      <rect x="34" y="64" width="16" height="6" rx="2" fill={C.plum} />
      <circle cx="78" cy="61" r="4" fill={C.gold} />
      <circle cx="86" cy="69" r="4" fill={C.sage} />
      <circle cx="70" cy="69" r="4" fill={C.paper} />
      <circle cx="78" cy="77" r="4" fill={C.blush} />
      <g transform="translate(78 18)">
        <path d="M0 0 v28" stroke={C.plum} strokeWidth="2.5" />
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={2 + c * 6} y={r * 5} width="6" height="5" fill={(r + c) % 2 ? C.plum : C.paper} />),
        )}
      </g>
      <Star x={30} y={30} s={6} />
      <Star x={50} y={22} s={3.5} fill={C.rose} />
    </>
  ),
  bowling: (
    <>
      <ellipse cx="60" cy="100" rx="40" ry="6" fill={C.sage} opacity="0.5" />
      <path d="M74 98 c-8 0 -10 -16 -6 -26 c3 -7 3 -11 0 -18 c-3 -8 2 -16 8 -16 s11 8 8 16 c-3 7 -3 11 0 18 c4 10 2 26 -6 26z" fill={C.paper} stroke={C.blush} strokeWidth="2" />
      <path d="M69 54 h14 M68 59 h16" stroke={C.rose} strokeWidth="2.5" />
      <circle cx="42" cy="80" r="18" fill={C.plum} />
      <circle cx="37" cy="72" r="2.6" fill={C.cream} />
      <circle cx="45" cy="71" r="2.6" fill={C.cream} />
      <circle cx="41" cy="79" r="2.6" fill={C.cream} />
      <Star x={96} y={34} s={6} />
    </>
  ),
  'go-kart': (
    <>
      <ellipse cx="60" cy="98" rx="46" ry="5" fill={C.sage} opacity="0.5" />
      <path d="M22 80 h60 l12 -10 h6 v10 l-6 8 h-72 z" fill={C.rose} />
      <path d="M44 80 q4 -18 18 -18 h8 l4 18" fill={C.plum} />
      <circle cx="58" cy="52" r="11" fill={C.gold} />
      <rect x="52" y="48" width="14" height="6" rx="3" fill={C.plum} opacity="0.6" />
      <circle cx="34" cy="90" r="9" fill={C.plum} />
      <circle cx="34" cy="90" r="3.5" fill={C.cream} />
      <circle cx="86" cy="90" r="9" fill={C.plum} />
      <circle cx="86" cy="90" r="3.5" fill={C.cream} />
      <path d="M8 66 h14 M4 74 h16 M10 82 h8" stroke={C.blush} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  bike: (
    <>
      <ellipse cx="60" cy="100" rx="48" ry="5" fill={C.sage} opacity="0.5" />
      <circle cx="32" cy="80" r="17" fill="none" stroke={C.plum} strokeWidth="3.5" />
      <circle cx="88" cy="80" r="17" fill="none" stroke={C.plum} strokeWidth="3.5" />
      <path d="M32 80 L50 56 L76 56 L88 80 M50 56 L60 80 L76 56 M60 80 L32 80" stroke={C.rose} strokeWidth="3.5" fill="none" strokeLinejoin="round" />
      <path d="M46 50 h10 M76 56 L72 44 h10" stroke={C.plum} strokeWidth="3" strokeLinecap="round" fill="none" />
      <rect x="80" y="44" width="14" height="10" rx="3" fill={C.gold} />
      <Flower x={87} y={42} r={4} petal={C.blush} />
      <circle cx="98" cy="22" r="8" fill={C.gold} opacity="0.85" />
      <path d="M14 32 q8 -6 16 0 q8 -6 16 0" stroke={C.sageDeep} strokeWidth="2" fill="none" />
    </>
  ),
  'mini-golf': (
    <>
      <ellipse cx="60" cy="88" rx="48" ry="16" fill={C.sage} />
      <ellipse cx="72" cy="86" rx="7" ry="2.8" fill={C.plum} />
      <path d="M72 86 V30" stroke={C.plum} strokeWidth="2.5" />
      <path d="M72 30 L94 38 L72 46 Z" fill={C.rose} />
      <circle cx="36" cy="84" r="5.5" fill={C.paper} stroke={C.blush} />
      <path d="M18 54 L34 80" stroke={C.gold} strokeWidth="3.5" strokeLinecap="round" />
      <path d="M34 80 l6 2" stroke={C.gold} strokeWidth="5" strokeLinecap="round" />
      <path d="M44 84 q12 -6 22 0" stroke={C.paper} strokeWidth="1.8" strokeDasharray="2 3" fill="none" />
      <Star x={30} y={28} s={5} />
    </>
  ),
  'board-games': (
    <>
      <rect x="18" y="56" width="84" height="40" rx="6" fill={C.sage} />
      <path d="M18 70 h84 M46 56 v40 M74 56 v40" stroke={C.paper} strokeWidth="1.5" opacity="0.7" />
      <g transform="rotate(-12 44 46)">
        <rect x="30" y="32" width="28" height="28" rx="6" fill={C.paper} stroke={C.rose} strokeWidth="2" />
        <circle cx="38" cy="40" r="2.6" fill={C.plum} />
        <circle cx="44" cy="46" r="2.6" fill={C.plum} />
        <circle cx="50" cy="52" r="2.6" fill={C.plum} />
      </g>
      <path d="M78 60 c-6 0 -6 -6 -2 -10 c-3 -4 -1 -9 4 -9 s7 5 4 9 c4 4 4 10 -2 10 z" fill={C.rose} />
      <path d="M74 38 c-2 -10 0 -16 3 -16 s3 8 1 16 M84 38 c2 -10 0 -16 -3 -16 s-3 8 -1 16" fill={C.gold} />
      <Star x={98} y={30} s={4} />
    </>
  ),
  pizza: (
    <>
      <path d="M22 34 Q60 18 98 34 L60 104 Z" fill={C.gold} />
      <path d="M22 34 Q60 18 98 34 L94 42 Q60 28 26 42 Z" fill="#C79A52" />
      <path d="M28 44 Q60 32 92 44 L60 98 Z" fill="#F4D58D" />
      {[[48, 52], [70, 52], [60, 68], [54, 82], [66, 60]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={i === 2 ? 6 : 5} fill={C.red} />
      ))}
      <circle cx="44" cy="62" r="1.8" fill={C.green} />
      <circle cx="74" cy="66" r="1.8" fill={C.green} />
      <path d="M60 98 q-2 6 2 10" stroke="#F4D58D" strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  sushi: (
    <>
      <ellipse cx="60" cy="96" rx="44" ry="6" fill={C.sage} opacity="0.5" />
      {[38, 76].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="80" rx="18" ry="8" fill={C.plum} />
          <rect x={x - 18} y="64" width="36" height="16" fill={C.plum} />
          <ellipse cx={x} cy="64" rx="18" ry="8" fill={C.paper} />
          <ellipse cx={x} cy="64" rx="8" ry="3.6" fill={C.terracotta} />
          <circle cx={x - 2} cy="63" r="1.6" fill={C.green} />
        </g>
      ))}
      <path d="M16 30 L104 50 M18 38 L104 56" stroke={C.gold} strokeWidth="3.5" strokeLinecap="round" />
      <Star x={96} y={26} s={4} fill={C.rose} />
    </>
  ),
  'fried-chicken': (
    <>
      <ellipse cx="60" cy="98" rx="40" ry="6" fill={C.sage} opacity="0.5" />
      <path d="M40 30 c22 -10 46 6 40 30 c-3 12 -14 18 -24 20 l-14 14" fill="#D9A45B" />
      <path d="M46 36 c10 -4 22 0 26 8 M44 48 c10 -4 22 -2 30 6 M52 62 c6 -2 14 0 18 4" stroke="#B47F3D" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M42 94 l14 -14" stroke={C.paper} strokeWidth="8" strokeLinecap="round" />
      <circle cx="38" cy="98" r="5" fill={C.paper} />
      <circle cx="44" cy="101" r="5" fill={C.paper} />
      <Star x={94} y={28} s={5} />
    </>
  ),
  burger: (
    <>
      <path d="M26 56 q34 -36 68 0 z" fill={C.gold} />
      {[[44, 44], [58, 38], [72, 44], [52, 50], [66, 50]].map(([x, y], i) => (
        <ellipse key={i} cx={x} cy={y} rx="2.4" ry="1.2" fill={C.paper} />
      ))}
      <path d="M22 60 q8 6 14 0 t14 0 t14 0 t14 0 t14 0 v-4 h-70z" fill={C.green} />
      <rect x="24" y="62" width="72" height="9" rx="4" fill={C.red} />
      <path d="M24 72 h72 l-6 6 h-60 z" fill="#F4D58D" />
      <rect x="22" y="76" width="76" height="12" rx="6" fill={C.plum} opacity="0.85" />
      <path d="M26 88 h68 q0 12 -12 12 h-44 q-12 0 -12 -12z" fill={C.gold} />
    </>
  ),
  wings: (
    <>
      <ellipse cx="60" cy="98" rx="44" ry="6" fill={C.sage} opacity="0.5" />
      <path d="M24 64 c0 -18 24 -22 34 -8 c6 8 0 22 -12 24 c-12 2 -22 -4 -22 -16z" fill={C.red} />
      <path d="M58 52 c4 -16 28 -16 32 0 c4 14 -10 22 -20 20 c-10 -2 -14 -10 -12 -20z" fill="#D9774F" />
      <path d="M32 62 q8 -6 16 0 M66 52 q8 -4 16 2" stroke={C.paper} strokeWidth="1.8" fill="none" opacity="0.6" />
      <path d="M78 80 h20 l-2 14 h-16z" fill={C.paper} stroke={C.blush} strokeWidth="1.5" />
      <ellipse cx="88" cy="80" rx="10" ry="3" fill={C.gold} />
      <path d="M22 86 q4 -8 10 -4" stroke={C.green} strokeWidth="3" fill="none" strokeLinecap="round" />
    </>
  ),
  'gift-board-game': (
    <>
      <rect x="22" y="46" width="76" height="50" rx="6" fill={C.sage} />
      <rect x="22" y="40" width="76" height="12" rx="4" fill={C.sageDeep} />
      <rect x="56" y="40" width="8" height="56" fill={C.rose} />
      <g transform="rotate(-10 40 72)">
        <rect x="30" y="62" width="20" height="20" rx="4" fill={C.paper} />
        <circle cx="36" cy="68" r="2" fill={C.plum} />
        <circle cx="44" cy="76" r="2" fill={C.plum} />
      </g>
      <path d="M78 64 c-5 0 -5 -5 -2 -8 c-2 -3 0 -7 3 -7 s5 4 3 7 c3 3 3 8 -2 8z" fill={C.gold} />
      <path d="M60 40 c-14 -14 -24 -2 -10 2 M60 40 c14 -14 24 -2 10 2" stroke={C.rose} strokeWidth="4" fill="none" strokeLinecap="round" />
    </>
  ),
  'gift-clogs': (
    <>
      <ellipse cx="60" cy="96" rx="46" ry="6" fill={C.sage} opacity="0.5" />
      <path d="M18 86 c0 -18 14 -30 34 -30 h14 c18 0 30 10 34 22 c2 6 -2 12 -8 12 h-66 c-6 0 -8 -2 -8 -4z" fill={C.rose} />
      <path d="M18 88 h84 v6 h-84z" fill={C.plum} opacity="0.75" />
      {[[40, 66], [52, 62], [64, 64], [46, 76], [58, 74], [70, 72], [80, 78]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="2.6" fill={C.cream} opacity="0.85" />
      ))}
      <path d="M86 70 c8 -2 12 6 4 10" stroke={C.gold} strokeWidth="3" fill="none" />
      <Flower x={30} y={70} r={6} petal={C.paper} />
      <Star x={98} y={36} s={5} />
    </>
  ),
  'gift-keychain': (
    <>
      <circle cx="44" cy="36" r="14" fill="none" stroke={C.gold} strokeWidth="4" />
      <path d="M52 46 L64 62" stroke={C.gold} strokeWidth="3" />
      <circle cx="68" cy="66" r="5" fill="none" stroke={C.gold} strokeWidth="3" />
      <Star x={74} y={84} s={18} fill={C.gold} />
      <circle cx="69" cy="82" r="2" fill={C.plum} />
      <circle cx="79" cy="82" r="2" fill={C.plum} />
      <path d="M68 89 q6 4 12 0" stroke={C.plum} strokeWidth="2" fill="none" strokeLinecap="round" />
      <Star x={24} y={84} s={5} fill={C.rose} />
    </>
  ),
  'gift-box': (
    <>
      <rect x="24" y="52" width="72" height="48" rx="6" fill={C.rose} />
      <rect x="20" y="40" width="80" height="16" rx="5" fill={C.blush} />
      <rect x="55" y="40" width="10" height="60" fill={C.gold} />
      <path d="M60 40 c-18 -20 -32 -2 -12 2 M60 40 c18 -20 32 -2 12 2" stroke={C.gold} strokeWidth="5" fill="none" strokeLinecap="round" />
      <Star x={28} y={28} s={4} />
      <Star x={98} y={30} s={5} />
    </>
  ),
  mystery: (
    <>
      <rect x="30" y="20" width="60" height="84" rx="10" fill={C.rose} />
      <rect x="37" y="27" width="46" height="70" rx="6" fill="none" stroke={C.gold} strokeWidth="1.6" strokeDasharray="3 3" />
      <text x="60" y="74" textAnchor="middle" fontSize="40" fontFamily="Georgia, serif" fill={C.paper}>?</text>
      <Star x={46} y={38} s={4} />
      <Star x={76} y={88} s={4} />
    </>
  ),
}

export function Illustration({
  name,
  className = 'h-28 w-28',
  title,
  backdrop = true,
}: {
  name: IllustrationKey
  className?: string
  title?: string
  backdrop?: boolean
}) {
  return (
    <svg viewBox="0 0 120 120" className={className} role={title ? 'img' : 'presentation'} aria-label={title} aria-hidden={title ? undefined : true}>
      {backdrop && <circle cx="60" cy="62" r="54" fill={C.blushSoft} opacity="0.7" />}
      {drawings[name]}
    </svg>
  )
}

/** Muestra una fotografía configurable o, si no existe o falla, la ilustración. */
export function ArtOrPhoto({
  imageUrl,
  illustration,
  alt,
  className = 'h-40 w-40',
}: {
  imageUrl: string | null
  illustration: IllustrationKey
  alt: string
  className?: string
}) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        className={`${className} rounded-3xl object-cover`}
        onError={(e) => {
          ;(e.currentTarget as HTMLImageElement).style.display = 'none'
        }}
      />
    )
  }
  return <Illustration name={illustration} className={className} title={alt} />
}

export function FloralCorner({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 160" className={className} aria-hidden="true">
      <path d="M0 40 q50 10 70 60 q10 30 0 60" stroke={C.sageDeep} strokeWidth="2" fill="none" opacity="0.6" />
      <path d="M0 90 q30 -10 50 20" stroke={C.sageDeep} strokeWidth="1.5" fill="none" opacity="0.5" />
      <ellipse cx="30" cy="52" rx="10" ry="4" fill={C.sage} transform="rotate(25 30 52)" />
      <ellipse cx="60" cy="80" rx="10" ry="4" fill={C.sage} transform="rotate(55 60 80)" />
      <ellipse cx="22" cy="96" rx="8" ry="3.5" fill={C.sage} transform="rotate(-20 22 96)" />
      <Flower x={70} y={104} r={11} petal={C.blush} />
      <Flower x={12} y={36} r={9} petal={C.rose} />
      <Flower x={48} y={124} r={7} petal={C.paper} />
      <Star x={100} y={40} s={4} />
    </svg>
  )
}

export { Heart as HeartShape, Star as StarShape }
