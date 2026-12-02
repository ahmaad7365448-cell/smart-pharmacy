"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Bike, Pill, Sparkles } from "lucide-react";

export type FlipDirection = "to-courier" | "to-patient";

interface Auth3DStageProps {
  pageRole: "patient" | "courier";
  children: (trigger3DSwitch: (href: string, direction: FlipDirection) => void) => React.ReactNode;
}

export function Auth3DStage({ pageRole, children }: Auth3DStageProps) {
  const router = useRouter();
  const [enterMode, setEnterMode] = useState<"from-left" | "from-right" | "default" | "settled">("default");
  const [exitMode, setExitMode] = useState<FlipDirection | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedDir = sessionStorage.getItem("sp_auth_3d_dir") as FlipDirection | null;
    if (savedDir) {
      sessionStorage.removeItem("sp_auth_3d_dir");
      setEnterMode(savedDir === "to-courier" ? "from-right" : "from-left");
    } else {
      setEnterMode("default");
    }

    const timer = window.setTimeout(() => {
      setEnterMode("settled");
    }, 680);

    return () => window.clearTimeout(timer);
  }, []);

  function trigger3DSwitch(href: string, direction: FlipDirection) {
    if (exitMode) return;
    setExitMode(direction);
    if (typeof window !== "undefined") {
      sessionStorage.setItem("sp_auth_3d_dir", direction);
    }
    window.setTimeout(() => {
      router.push(href);
    }, 430);
  }

  let animClass = "";
  if (exitMode === "to-courier") {
    animClass = "sp-3d-exit-left";
  } else if (exitMode === "to-patient") {
    animClass = "sp-3d-exit-right";
  } else if (enterMode === "from-right") {
    animClass = "sp-3d-enter-right";
  } else if (enterMode === "from-left") {
    animClass = "sp-3d-enter-left";
  } else if (enterMode === "default") {
    animClass = "sp-3d-enter-pop";
  }

  return (
    <div className="sp-3d-viewport relative min-h-screen overflow-hidden">
      <style>{`
        .sp-3d-viewport {
          perspective: 1800px;
          perspective-origin: 50% 45%;
        }
        .sp-3d-plane {
          transform-style: preserve-3d;
          will-change: transform, opacity;
        }
        @keyframes sp3dExitLeft {
          0% {
            transform: translateZ(0px) rotateY(0deg) scale(1);
            opacity: 1;
            filter: brightness(1);
          }
          35% {
            transform: translateZ(-130px) rotateY(-24deg) scale(0.93);
            opacity: 0.92;
            filter: brightness(1.15);
          }
          100% {
            transform: translateZ(-280px) rotateY(-88deg) scale(0.84);
            opacity: 0;
            filter: brightness(1.4);
          }
        }
        @keyframes sp3dExitRight {
          0% {
            transform: translateZ(0px) rotateY(0deg) scale(1);
            opacity: 1;
            filter: brightness(1);
          }
          35% {
            transform: translateZ(-130px) rotateY(24deg) scale(0.93);
            opacity: 0.92;
            filter: brightness(1.15);
          }
          100% {
            transform: translateZ(-280px) rotateY(88deg) scale(0.84);
            opacity: 0;
            filter: brightness(1.4);
          }
        }
        @keyframes sp3dEnterRight {
          0% {
            transform: translateZ(-280px) rotateY(88deg) scale(0.84);
            opacity: 0;
          }
          72% {
            transform: translateZ(22px) rotateY(-3deg) scale(1.01);
            opacity: 1;
          }
          100% {
            transform: translateZ(0px) rotateY(0deg) scale(1);
            opacity: 1;
          }
        }
        @keyframes sp3dEnterLeft {
          0% {
            transform: translateZ(-280px) rotateY(-88deg) scale(0.84);
            opacity: 0;
          }
          72% {
            transform: translateZ(22px) rotateY(3deg) scale(1.01);
            opacity: 1;
          }
          100% {
            transform: translateZ(0px) rotateY(0deg) scale(1);
            opacity: 1;
          }
        }
        @keyframes sp3dEnterPop {
          0% {
            transform: translateZ(-90px) rotateX(4deg) scale(0.96);
            opacity: 0;
          }
          100% {
            transform: translateZ(0px) rotateX(0deg) scale(1);
            opacity: 1;
          }
        }
        .sp-3d-exit-left {
          animation: sp3dExitLeft 0.45s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }
        .sp-3d-exit-right {
          animation: sp3dExitRight 0.45s cubic-bezier(0.4, 0, 0.2, 1) forwards;
        }
        .sp-3d-enter-right {
          animation: sp3dEnterRight 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .sp-3d-enter-left {
          animation: sp3dEnterLeft 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .sp-3d-enter-pop {
          animation: sp3dEnterPop 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>

      {/* وميض البوابة ثلاثية الأبعاد أثناء الدوران */}
      {exitMode && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 pointer-events-none flex items-center justify-center bg-[#050911]/55 backdrop-blur-md transition-opacity duration-300"
        >
          <div
            className={`flex items-center gap-3 px-6 py-4 rounded-2xl border shadow-2xl scale-105 ${
              exitMode === "to-courier"
                ? "bg-[#0B1222]/95 border-emerald-400/50 text-emerald-200 shadow-emerald-500/30"
                : "bg-[#0C1324]/95 border-cyan-400/50 text-cyan-200 shadow-cyan-500/30"
            }`}
          >
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center animate-spin ${
                exitMode === "to-courier"
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-cyan-500/20 text-cyan-300"
              }`}
              style={{ animationDuration: "1.4s" }}
            >
              {exitMode === "to-courier" ? (
                <Bike className="w-5 h-5" />
              ) : (
                <Pill className="w-5 h-5" />
              )}
            </div>
            <div className="text-right">
              <p className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>
                  {exitMode === "to-courier"
                    ? "جاري تدوير البوابة إلى مندوب الدليفري..."
                    : "جاري العودة إلى بوابة طالب الدواء..."}
                </span>
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">
                {pageRole === "patient"
                  ? "7 أيام تجربة مجانية • توثيق الهوية"
                  : "خدمة مجانية 100% للمرضى"}
              </p>
            </div>
          </div>
        </div>
      )}

      <div className={`sp-3d-plane ${animClass}`}>{children(trigger3DSwitch)}</div>
    </div>
  );
}

interface Tilt3DCardProps {
  children: React.ReactNode;
  glowColor?: "cyan" | "emerald";
  className?: string;
}

export function Tilt3DCard({
  children,
  glowColor = "cyan",
  className = "",
}: Tilt3DCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;

    const ry = (x - 0.5) * 7; // دوران أفقي ناعم
    const rx = (0.5 - y) * 7; // دوران عمودي ناعم
    setTilt({ rx, ry, gx: x * 100, gy: y * 100, active: true });
  }

  function handleMouseLeave() {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, active: false });
  }

  const radialTint =
    glowColor === "emerald"
      ? "rgba(16, 185, 129, 0.14)"
      : "rgba(34, 211, 238, 0.14)";

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: tilt.active ? "transform 90ms ease-out" : "transform 450ms ease-out",
      }}
      className={`relative ${className}`}
    >
      {/* انعكاس ضوئي زجاجي يتحرك مع الفأرة */}
      <div
        className="pointer-events-none absolute inset-0 rounded-3xl z-10 transition-opacity duration-300"
        style={{
          opacity: tilt.active ? 1 : 0,
          background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, ${radialTint}, transparent 60%)`,
        }}
      />
      {children}
    </div>
  );
}