import { useId } from "react";

/** 橙色购物袋里探出一只虾 —— 皮皮虾的图形标识。 */
export function LogoMark({ className = "size-9" }: { className?: string }) {
  // The mark renders twice (sidebar and mobile header). Shared SVG ids would resolve to the
  // hidden copy's defs, so the visible bag and shrimp would paint nothing.
  const id = useId();
  const bagFill = `${id}-bag`;
  const bagGlow = `${id}-glow`;
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <defs>
        <linearGradient id={bagFill} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffa35f" />
          <stop offset="0.5" stopColor="#fa6a33" />
          <stop offset="1" stopColor="#d93b17" />
        </linearGradient>
        <linearGradient id={bagGlow} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* 圆角底 */}
      <rect width="40" height="40" rx="10" fill={`url(#${bagFill})`} />
      {/* 顶部高光 */}
      <rect width="40" height="20" rx="10" fill={`url(#${bagGlow})`} />
      {/* 白色购物袋 */}
      <path
        d="M10.6 15.4h18.8l-1.5 15.1a2.3 2.3 0 0 1-2.3 2.05H14.4a2.3 2.3 0 0 1-2.3-2.05L10.6 15.4z"
        fill="#fff8f2"
      />
      {/* 提手 */}
      <path
        d="M15.2 15.4v-1.7a4.8 4.8 0 0 1 9.6 0v1.7"
        fill="none"
        stroke="#fff8f2"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      {/* 袋面上的虾：弯曲的身体 */}
      <path
        d="M17.1 23.2c2.5-1.4 5.7-.7 7.1 1.5 1.1 1.7.9 3.8-.4 5.1-.9.9-2.3 1.1-3.3.5"
        fill="none"
        stroke="#ee4d2d"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* 尾扇 */}
      <path
        d="M15.9 21.9l-1.7-1.1 1.9-.6.7-1.8 1.4 1.5 2 .1-1 1.7"
        fill="#ee4d2d"
        stroke="#ee4d2d"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      {/* 眼睛 */}
      <circle cx="18.6" cy="24.5" r="1.05" fill="#ee4d2d" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="flex flex-col leading-none">
        <span className="text-gold text-lg font-bold tracking-tight">皮皮虾</span>
        <span className="mt-1 text-[10px] font-medium tracking-[0.22em] whitespace-nowrap text-subtle uppercase">
          AI 短视频工坊
        </span>
      </span>
    </span>
  );
}
