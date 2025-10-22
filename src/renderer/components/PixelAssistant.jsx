import React from 'react';

/**
 * PixelAssistant - Simple pixel art mascot matching Claude Code's design
 * @param {number} size - Width of the mascot in pixels (default: 80)
 */
export default function PixelAssistant({ size = 80 }) {
  const height = size * 1.25; // Maintain aspect ratio

  return (
    <svg
      width={size}
      height={height}
      viewBox="0 0 48 60"
      style={{ imageRendering: 'pixelated' }}
    >
      {/* Arms */}
      <rect x="6" y="20" width="6" height="8" fill="#B8857A"/>
      <rect x="36" y="20" width="6" height="8" fill="#B8857A"/>

      {/* Head */}
      <rect x="12" y="8" width="24" height="24" fill="#B8857A"/>

      {/* Eyes */}
      <rect x="17" y="16" width="4" height="4" fill="#000000"/>
      <rect x="27" y="16" width="4" height="4" fill="#000000"/>

      {/* Legs */}
      <rect x="17" y="40" width="5" height="8" fill="#B8857A"/>
      <rect x="26" y="40" width="5" height="8" fill="#B8857A"/>
    </svg>
  );
}
