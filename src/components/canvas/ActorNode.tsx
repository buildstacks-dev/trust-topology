import React from 'react';
import type { ActorNodeSpec, ActorRole } from '../../lib/sceneTypes';
import { getNodeDimensions } from '../../lib/geometry';

interface ActorNodeProps {
  node: ActorNodeSpec;
  isSelected: boolean;
  onSelect: (node: ActorNodeSpec) => void;
}

const ROLE_COLORS: Record<
  ActorRole,
  { stroke: string; tint: string; badgeText: string }
> = {
  human: {
    stroke: 'var(--role-human)',
    tint: 'var(--role-human-tint)',
    badgeText: 'HUMAN',
  },
  client: {
    stroke: 'var(--role-client)',
    tint: 'var(--role-client-tint)',
    badgeText: 'CLIENT',
  },
  agent: {
    stroke: 'var(--role-agent)',
    tint: 'var(--role-agent-tint)',
    badgeText: 'AGENT',
  },
  authority: {
    stroke: 'var(--role-authority)',
    tint: 'var(--role-authority-tint)',
    badgeText: 'ROOT OF TRUST',
  },
  resource: {
    stroke: 'var(--role-resource)',
    tint: 'var(--role-resource-tint)',
    badgeText: 'RESOURCE',
  },
  broker: {
    stroke: 'var(--role-broker)',
    tint: 'var(--role-broker-tint)',
    badgeText: 'BROKER',
  },
  attacker: {
    stroke: 'var(--role-attacker)',
    tint: 'var(--role-attacker-tint)',
    badgeText: 'THREAT',
  },
};

function RoleGlyph({ role, color }: { role: ActorRole; color: string }) {
  switch (role) {
    case 'human':
      return (
        <g stroke={color} strokeWidth="1.7" fill="none" strokeLinecap="round">
          <circle cx="0" cy="-3.5" r="3.5" />
          <path d="M -6.5 6.5 C -6.5 2.5, 6.5 2.5, 6.5 6.5" />
        </g>
      );
    case 'authority':
      return (
        <g stroke={color} strokeWidth="1.7" fill="none" strokeLinejoin="round">
          <path d="M 0 -7.5 L 7 -4 V 1.5 C 7 5.5, 3.8 8, 0 9.2 C -3.8 8, -7 5.5, -7 1.5 V -4 Z" />
          <circle cx="0" cy="0.5" r="2.1" fill={color} stroke="none" />
        </g>
      );
    case 'resource':
      return (
        <g stroke={color} strokeWidth="1.6" fill="none">
          <ellipse cx="0" cy="-4.5" rx="6.5" ry="2.6" />
          <path d="M -6.5 -4.5 V 4.5 C -6.5 6, 6.5 6, 6.5 4.5 V -4.5" />
          <path d="M -6.5 0 C -6.5 1.5, 6.5 1.5, 6.5 0" />
        </g>
      );
    case 'broker':
      return (
        <g stroke={color} strokeWidth="1.7" fill="none" strokeLinejoin="round">
          <polygon points="0,-7.5 6.8,-3.8 6.8,3.8 0,7.5 -6.8,3.8 -6.8,-3.8" />
          <circle cx="0" cy="0" r="2.3" />
        </g>
      );
    case 'attacker':
      return (
        <g stroke={color} strokeWidth="1.7" fill="none" strokeLinejoin="round">
          <path d="M 0 -7.5 L 7.5 6.5 H -7.5 Z" />
          <line x1="0" y1="-2" x2="0" y2="2" />
          <circle cx="0" cy="4.4" r="0.9" fill={color} stroke="none" />
        </g>
      );
    case 'agent':
    case 'client':
    default:
      return (
        <g stroke={color} strokeWidth="1.6" fill="none" strokeLinejoin="round">
          <rect x="-6.5" y="-5.5" width="13" height="11" rx="2.5" />
          <path d="M -3 -1.5 L -0.8 0.5 L -3 2.5" strokeLinecap="round" />
          <line x1="1" y1="2.5" x2="3.8" y2="2.5" strokeLinecap="round" />
        </g>
      );
  }
}

function truncateLabel(text: string, maxChars: number): string {
  if (text.length <= maxChars) return text;
  return `${text.slice(0, maxChars - 1)}…`;
}

export const ActorNode: React.FC<ActorNodeProps> = ({
  node,
  isSelected,
  onSelect,
}) => {
  const density = node.density ?? 'standard';
  const hasVault = Boolean(node.vault);
  const { width, height, rx } = getNodeDimensions(density, hasVault);
  const roleStyle = ROLE_COLORS[node.role];

  const isCompromised = node.status === 'compromised';
  const isBlocked = node.status === 'blocked';
  const isVerified = node.status === 'verified';
  const isActive = node.status === 'active';
  const isMuted = node.status === 'muted';

  const borderColor = isCompromised
    ? 'var(--role-attacker)'
    : isVerified
      ? 'var(--role-resource)'
      : isSelected || isActive
        ? roleStyle.stroke
        : 'var(--border-strong)';

  const accentColor = isCompromised ? 'var(--role-attacker)' : roleStyle.stroke;
  const halfW = width / 2;
  const halfH = height / 2;

  return (
    <g
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node);
      }}
      style={{
        transform: `translate(${node.x}px, ${node.y}px)`,
        opacity: isMuted ? 0.48 : 1,
        transition:
          'transform 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease',
        cursor: node.inspector ? 'pointer' : 'default',
      }}
    >
      {/* Active / Compromised / Selected outer aura */}
      {(isSelected || isActive || isCompromised || isVerified) && (
        <rect
          x={-halfW - 4}
          y={-halfH - 4}
          width={width + 8}
          height={height + 8}
          rx={rx + 3}
          fill="none"
          stroke={accentColor}
          strokeOpacity={isSelected ? 0.65 : 0.35}
          strokeWidth={isSelected ? 2 : 1.5}
        />
      )}

      {/* Main card surface */}
      <rect
        x={-halfW}
        y={-halfH}
        width={width}
        height={height}
        rx={rx}
        fill="var(--node-surface)"
        stroke={borderColor}
        strokeWidth={isSelected || isActive || isCompromised ? 1.8 : 1.2}
      />

      {/* Left semantic accent bar */}
      <rect
        x={-halfW + 3}
        y={-halfH + 4}
        width={3.5}
        height={height - 8}
        rx={1.75}
        fill={accentColor}
      />

      {density === 'micro' ? (
        <>
          <circle cx={-halfW + 13} cy={0} r={3.1} fill={accentColor} />
          <text
            x={-halfW + 21}
            y={3.5}
            fill="var(--text-primary)"
            fontSize="9.8"
            fontWeight={500}
            className="font-mono-tabular select-none"
          >
            {truncateLabel(
              node.label,
              node.badge ? Math.max(10, 18 - node.badge.length) : 20
            )}
          </text>
          {node.badge && (
            <text
              x={halfW - 8}
              y={3.3}
              textAnchor="end"
              fill={isCompromised ? 'var(--role-attacker)' : 'var(--text-muted)'}
              fontSize="8.8"
              fontWeight={600}
              className="font-mono-tabular select-none"
            >
              {node.badge}
            </text>
          )}
        </>
      ) : density === 'compact' ? (
        <>
          <g transform={`translate(${-halfW + 19}, 0) scale(0.8)`}>
            <RoleGlyph role={node.role} color={accentColor} />
          </g>
          <text
            x={-halfW + 32}
            y={3.8}
            fill="var(--text-primary)"
            fontSize="11"
            fontWeight={600}
            className="font-mono-tabular select-none"
          >
            {truncateLabel(
              node.label,
              node.badge ? Math.max(11, 19 - node.badge.length) : 20
            )}
          </text>
          {node.badge && (
            <g transform={`translate(${halfW - 9}, 0)`}>
              <text
                x={0}
                y={3.5}
                textAnchor="end"
                fill={
                  isCompromised
                    ? 'var(--role-attacker)'
                    : isVerified
                      ? 'var(--role-resource)'
                      : 'var(--text-secondary)'
                }
                fontSize="9.2"
                fontWeight={600}
                className="font-mono-tabular select-none"
              >
                {node.badge}
              </text>
            </g>
          )}
        </>
      ) : (
        /* Standard rich card (212 x 58 or 212 x 76 with vault) */
        <>
          <g
            transform={`translate(${-halfW + 24}, ${
              hasVault ? -12 : node.subtitle ? -3 : 0
            })`}
          >
            <circle cx="0" cy="0" r="13" fill={roleStyle.tint} />
            <RoleGlyph role={node.role} color={accentColor} />
          </g>

          <text
            x={-halfW + 44}
            y={hasVault ? -15 : node.subtitle ? -5 : 4}
            fill="var(--text-primary)"
            fontSize="12.2"
            fontWeight={600}
            className="select-none"
          >
            {truncateLabel(node.label, 21)}
          </text>

          {node.subtitle && (
            <text
              x={-halfW + 44}
              y={hasVault ? 0 : 11}
              fill="var(--text-secondary)"
              fontSize="9.8"
              className="font-mono-tabular select-none"
            >
              {truncateLabel(node.subtitle, 25)}
            </text>
          )}

          {/* Top-right status / count badge */}
          {node.badge && (
            <g transform={`translate(${halfW - 8}, ${-halfH - 1})`}>
              <rect
                x={-node.badge.length * 5.8 - 10}
                y={-9}
                width={node.badge.length * 5.8 + 12}
                height={17}
                rx={8.5}
                fill="var(--node-surface-elevated)"
                stroke={
                  isCompromised
                    ? 'var(--role-attacker)'
                    : isBlocked
                      ? 'var(--role-attacker)'
                      : isVerified
                        ? 'var(--role-resource)'
                        : accentColor
                }
                strokeWidth="1.1"
              />
              <text
                x={(-node.badge.length * 5.8 - 10) / 2 + 1}
                y={2.5}
                textAnchor="middle"
                fill={
                  isCompromised || isBlocked
                    ? 'var(--role-attacker)'
                    : isVerified
                      ? 'var(--role-resource)'
                      : 'var(--text-primary)'
                }
                fontSize="9.2"
                fontWeight={600}
                className="font-mono-tabular select-none"
              >
                {node.badge}
              </text>
            </g>
          )}

          {/* Pinned Private Key Vault (never leaves its node; glows when signing) */}
          {node.vault && (
            <g transform={`translate(${-halfW + 44}, ${halfH - 16})`}>
              <rect
                x={0}
                y={-8.5}
                width={node.vault.label.length * 6 + 24}
                height={17}
                rx={4.5}
                fill={
                  node.vault.signingActive
                    ? 'rgba(245, 158, 11, 0.22)'
                    : 'var(--bg-elevated)'
                }
                stroke={
                  node.vault.signingActive
                    ? 'var(--role-authority)'
                    : 'var(--border-strong)'
                }
                strokeWidth="1"
              />
              {/* Padlock mini glyph */}
              <g transform="translate(9, 0)" stroke="var(--role-authority)" strokeWidth="1.2" fill="none">
                <rect x="-3" y="-1" width="6" height="4.5" rx="1" />
                <path d="M -1.8 -1 V -2.5 C -1.8 -4, 1.8 -4, 1.8 -2.5 V -1" />
              </g>
              <text
                x={18}
                y={3}
                fill="var(--text-secondary)"
                fontSize="8.8"
                fontWeight={600}
                className="font-mono-tabular select-none"
              >
                {node.vault.label}
              </text>
            </g>
          )}
        </>
      )}
    </g>
  );
};
