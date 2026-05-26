'use client';

import React from 'react';

export function LiquidBackground({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen w-full bg-background text-foreground overflow-hidden noise-overlay transition-colors duration-300">
      {/* Glow Blobs Container */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        {/* Blob 1: Violet */}
        <div className="absolute top-[-10%] left-[-10%] w-[50vw] h-[50vw] min-w-[350px] min-h-[350px] rounded-full bg-neon-violet/20 blur-[120px] animate-drift-slow" />
        
        {/* Blob 2: Magenta */}
        <div className="absolute top-[30%] right-[-10%] w-[45vw] h-[45vw] min-w-[300px] min-h-[300px] rounded-full bg-neon-magenta/15 blur-[130px] animate-drift-medium" />
        
        {/* Blob 3: Cyan */}
        <div className="absolute bottom-[-10%] left-[20%] w-[50vw] h-[50vw] min-w-[350px] min-h-[350px] rounded-full bg-neon-cyan/15 blur-[120px] animate-drift-alternate" />
      </div>

      {/* Content wrapper */}
      <div className="relative z-10 min-h-screen w-full flex flex-col">
        {children}
      </div>

      {/* Styled animation drift rules */}
      <style jsx global>{`
        @keyframes drift {
          0% {
            transform: translate(0, 0) scale(1);
          }
          33% {
            transform: translate(5vw, 5vh) scale(1.1);
          }
          66% {
            transform: translate(-3vw, 8vh) scale(0.95);
          }
          100% {
            transform: translate(0, 0) scale(1);
          }
        }
        
        @keyframes drift-medium {
          0% {
            transform: translate(0, 0) scale(1);
          }
          50% {
            transform: translate(-6vw, -8vh) scale(1.05);
          }
          100% {
            transform: translate(0, 0) scale(1);
          }
        }

        @keyframes drift-alternate {
          0% {
            transform: translate(0, 0) scale(0.95);
          }
          40% {
            transform: translate(8vw, -4vh) scale(1.1);
          }
          70% {
            transform: translate(-4vw, 3vh) scale(1.0);
          }
          100% {
            transform: translate(0, 0) scale(0.95);
          }
        }

        .animate-drift-slow {
          animation: drift 25s infinite ease-in-out;
        }

        .animate-drift-medium {
          animation: drift-medium 20s infinite ease-in-out;
        }

        .animate-drift-alternate {
          animation: drift-alternate 28s infinite ease-in-out;
        }
      `}</style>
    </div>
  );
}
