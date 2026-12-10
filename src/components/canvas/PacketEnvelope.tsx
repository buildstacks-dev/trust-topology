import React, { useEffect, useRef, useState } from 'react';
import type { CredentialKind, PacketSpec } from '../../lib/sceneTypes';
import { evalCubicBezier, type CubicBezier } from '../../lib/geometry';

interface PacketEnvelopeProps {
  packet: PacketSpec;
  bezier: CubicBezier;
  isPlaying: boolean;
  playbackSpeed: number;
  isSelected: boolean;
  onSelect: (packet: PacketSpec) => void;
}

function getPacketColors(
  kind: CredentialKind,
  status: PacketSpec['status']
): { accent: string; fill: string } {
  if (status === 'compromised' || status === 'blocked') {
    return {
      accent: 'var(--role-attacker)',
      fill: 'var(--node-surface)',
    };
  }
  switch (kind) {
    case 'static_key':
      return { accent: '#94a3b8', fill: 'var(--node-surface)' };
    case 'jwt_assertion':
      return { accent: 'var(--role-authority)', fill: 'var(--node-surface)' };
    case 'bearer_token':
      return { accent: 'var(--role-resource)', fill: 'var(--node-surface)' };
    case 'id_token':
      return { accent: 'var(--role-human)', fill: 'var(--node-surface)' };
    case 'dpop_token':
      return { accent: 'var(--role-broker)', fill: 'var(--node-surface)' };
    case 'auth_code':
    case 'http_request':
    default:
      return { accent: 'var(--role-client)', fill: 'var(--node-surface)' };
  }
}

function CredentialGlyph({
  kind,
  color,
}: {
  kind: CredentialKind;
  color: string;
}) {
  switch (kind) {
    case 'static_key':
      // Solid heavy key icon
      return (
        <g stroke={color} strokeWidth="1.6" fill="none" strokeLinecap="round">
          <circle cx="-3.5" cy="0" r="3" />
          <line x1="-0.5" y1="0" x2="6" y2="0" />
          <line x1="3.5" y1="0" x2="3.5" y2="2.6" />
          <line x1="5.8" y1="0" x2="5.8" y2="2.2" />
        </g>
      );
    case 'jwt_assertion':
      // Wax-sealed signed envelope
      return (
        <g stroke={color} strokeWidth="1.5" fill="none" strokeLinejoin="round">
          <rect x="-6" y="-4.5" width="12" height="9" rx="1.6" />
          <path d="M -5.5 -4 L 0 0.5 L 5.5 -4" />
          <circle cx="3.8" cy="2.8" r="2.1" fill={color} stroke="none" />
        </g>
      );
    case 'dpop_token':
      // Pass-card chained to cryptographic proof badge
      return (
        <g stroke={color} strokeWidth="1.5" fill="none">
          <rect x="-6.5" y="-4" width="8" height="8" rx="1.6" />
          <line x1="1.5" y1="0" x2="3.5" y2="0" />
          <circle cx="5.5" cy="0" r="2.3" />
        </g>
      );
    case 'bearer_token':
    case 'id_token':
      // Glowing pass-card
      return (
        <g stroke={color} strokeWidth="1.5" fill="none">
          <rect x="-6" y="-4.2" width="12" height="8.4" rx="1.8" />
          <circle cx="-2.6" cy="0" r="1.5" fill={color} stroke="none" />
          <line x1="0.5" y1="-1.4" x2="4.2" y2="-1.4" />
          <line x1="0.5" y1="1.4" x2="3.2" y2="1.4" />
        </g>
      );
    default:
      return (
        <g stroke={color} strokeWidth="1.5" fill="none">
          <polygon points="-5,-4 5,0 -5,4 -3,0" fill={color} fillOpacity="0.25" />
        </g>
      );
  }
}

function easeInOutCubic(x: number): number {
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export const PacketEnvelope: React.FC<PacketEnvelopeProps> = ({
  packet,
  bezier,
  isPlaying,
  playbackSpeed,
  isSelected,
  onSelect,
}) => {
  const initialPhase = 0.42 + ((packet.delay ?? 0) % 0.35);
  const progressRef = useRef<number>(initialPhase);
  const [tValue, setTValue] = useState<number>(initialPhase);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }
    let lastTime = performance.now();
    let rafId = 0;
    const baseDurationSec = 2.7 / (packet.speedMultiplier ?? 1);

    const tick = (now: number) => {
      const dt = Math.min(0.064, (now - lastTime) / 1000);
      lastTime = now;
      progressRef.current =
        (progressRef.current + (dt * playbackSpeed) / baseDurationSec) % 1;
      setTValue(progressRef.current);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, playbackSpeed, packet.speedMultiplier]);

  const { accent, fill } = getPacketColors(packet.kind, packet.status);
  const hasTtl = Boolean(packet.ttlLabel);
  const labelStartX = 27;
  const labelWidth = packet.label.length * 6.5;
  const ttlSectionWidth = packet.ttlLabel
    ? packet.ttlLabel.length * 6.2 + 26
    : 0;
  const totalWidth = Math.max(
    88,
    labelStartX + labelWidth + (hasTtl ? ttlSectionWidth + 12 : 12)
  );
  const halfW = totalWidth / 2;

  // Dynamically clamp t range on shorter spans so packet pills never overlap source/target cards
  const chordDist = Math.hypot(
    bezier.p3.x - bezier.p0.x,
    bezier.p3.y - bezier.p0.y
  );
  const padT = Math.min(
    0.38,
    Math.max(0.08, (halfW + 10) / Math.max(150, chordDist))
  );
  const spanT = Math.max(0.24, 1 - 2 * padT);
  const eased = padT + spanT * easeInOutCubic(tValue);
  const pos = evalCubicBezier(
    bezier.p0,
    bezier.p1,
    bezier.p2,
    bezier.p3,
    eased
  );

  const ringRadius = 5.2;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringFill = packet.ttlProgress ?? 0.78;
  const ttlLeftX = -halfW + labelStartX + labelWidth + 10;

  return (
    <g
      transform={`translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(packet);
      }}
      style={{ cursor: 'pointer' }}
    >
      {/* Selection or active outer glow */}
      <rect
        x={-halfW - 3}
        y={-15}
        width={totalWidth + 6}
        height={30}
        rx={15}
        fill={accent}
        fillOpacity={isSelected ? 0.28 : 0.14}
        stroke={isSelected ? accent : 'none'}
        strokeWidth={1.4}
      />

      {/* Envelope pill body */}
      <rect
        x={-halfW}
        y={-12}
        width={totalWidth}
        height={24}
        rx={12}
        fill={fill}
        stroke={accent}
        strokeWidth={isSelected ? 2 : 1.5}
      />

      {/* Left Credential Icon */}
      <g transform={`translate(${-halfW + 14}, 0)`}>
        <CredentialGlyph kind={packet.kind} color={accent} />
      </g>

      {/* Packet Label */}
      <text
        x={-halfW + labelStartX}
        y={3.5}
        fill="var(--text-primary)"
        fontSize="10"
        fontWeight={600}
        className="font-mono-tabular select-none"
      >
        {packet.label}
      </text>

      {/* TTL Countdown Ring + Badge */}
      {hasTtl && (
        <g transform={`translate(${ttlLeftX}, 0)`}>
          <line
            x1={0}
            y1={-7}
            x2={0}
            y2={7}
            stroke="var(--border-strong)"
            strokeWidth={1}
          />
          <circle
            cx={11}
            cy={0}
            r={ringRadius}
            fill="none"
            stroke="var(--border-strong)"
            strokeWidth="1.5"
          />
          {packet.ttlLabel !== '∞' && (
            <circle
              cx={11}
              cy={0}
              r={ringRadius}
              fill="none"
              stroke={accent}
              strokeWidth="1.6"
              strokeDasharray={`${ringCircumference * ringFill} ${ringCircumference}`}
              transform="rotate(-90 11 0)"
            />
          )}
          <text
            x={20}
            y={3.3}
            fill={
              packet.status === 'compromised'
                ? 'var(--role-attacker)'
                : 'var(--text-secondary)'
            }
            fontSize="9.2"
            fontWeight={600}
            className="font-mono-tabular select-none"
          >
            {packet.ttlLabel}
          </text>
        </g>
      )}
    </g>
  );
};
