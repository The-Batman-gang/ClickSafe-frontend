import React, { useMemo } from 'react';

interface Particle {
  id: number;
  size: number;
  left: string;
  top: string;
  opacity: string;
}

export const Sparkles: React.FC = () => {
  const particles = useMemo<Particle[]>(() => {
    return Array.from({ length: 24 }).map((_, i) => ({
      id: i,
      size: Math.random() * 2 + 0.6,
      left: (Math.random() * 100).toFixed(2) + '%',
      top: (Math.random() * 100).toFixed(2) + '%',
      opacity: (Math.random() * 0.35 + 0.12).toFixed(2)
    }));
  }, []);

  return (
    <div className="sparkles" id="sparkles">
      {particles.map((p) => (
        <div
          key={p.id}
          className="spk"
          style={{
            width: `${p.size}px`,
            height: `${p.size}px`,
            left: p.left,
            top: p.top,
            opacity: p.opacity
          }}
        />
      ))}
    </div>
  );
};
