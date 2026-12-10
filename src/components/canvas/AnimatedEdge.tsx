import React from 'react';
import type { EdgeSpec } from '../../lib/sceneTypes';
import type { CubicBezier } from '../../lib/geometry';

interface AnimatedEdgeProps {
  edge: EdgeSpec;
  bezier: CubicBezier;
  totalMeshEdges: number;
  isSelected: boolean;
  onSelect: (edge: EdgeSpec) => void;
}

export const AnimatedEdge: React.FC<AnimatedEdgeProps> = ({
  edge,
  bezier,
  totalMeshEdges,
  isSelected,
  onSelect,
}) => {
  const status = edge.status ?? 'idle';

  // Scale background mesh opacity/width smoothly so 20x20=400 wires remain clean
  const meshDensityScale =
    totalMeshEdges > 200
      ? { width: 0.7, opacity: 0.16 }
      : totalMeshEdges > 80
        ? { width: 0.9, opacity: 0.22 }
        : totalMeshEdges > 25
          ? { width: 1.15, opacity: 0.3 }
          : { width: 1.45, opacity: 0.42 };

  let stroke = 'var(--edge-idle)';
  let strokeWidth = 1.6;
  let strokeOpacity = 0.65;
  let markerEnd = 'url(#arrow-idle)';

  if (status === 'mesh-bg') {
    stroke = 'var(--text-muted)';
    strokeWidth = meshDensityScale.width;
    strokeOpacity = meshDensityScale.opacity;
    markerEnd = totalMeshEdges > 64 ? '' : 'url(#arrow-idle)';
  } else if (status === 'active') {
    stroke = 'var(--role-client)';
    strokeWidth = 2.2;
    strokeOpacity = 0.92;
    markerEnd = 'url(#arrow-active)';
  } else if (status === 'verified') {
    stroke = 'var(--role-resource)';
    strokeWidth = 2.2;
    strokeOpacity = 0.92;
    markerEnd = 'url(#arrow-verified)';
  } else if (status === 'compromised') {
    stroke = 'var(--role-attacker)';
    strokeWidth = totalMeshEdges > 100 ? 1.8 : 2.4;
    strokeOpacity = 0.92;
    markerEnd = 'url(#arrow-compromised)';
  } else if (status === 'blocked') {
    stroke = 'var(--role-attacker)';
    strokeWidth = 2.1;
    strokeOpacity = 0.8;
    markerEnd = 'url(#arrow-compromised)';
  }

  if (edge.hideArrow) {
    markerEnd = '';
  }

  if (isSelected) {
    strokeWidth += 0.8;
    strokeOpacity = 1;
  }

  const dashArray = edge.dashed
    ? '5 5'
    : status === 'blocked'
      ? '4 4'
      : undefined;

  return (
    <g>
      {/* Subtle glow behind active / compromised / selected paths */}
      {(status === 'active' ||
        status === 'verified' ||
        status === 'compromised' ||
        isSelected) && (
        <path
          d={bezier.pathD}
          fill="none"
          stroke={stroke}
          strokeWidth={strokeWidth + 4}
          strokeOpacity={isSelected ? 0.26 : 0.14}
          strokeLinecap="round"
        />
      )}

      {/* Main Bezier curve */}
      <path
        d={bezier.pathD}
        fill="none"
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeOpacity={strokeOpacity}
        strokeDasharray={dashArray}
        strokeLinecap="round"
        markerEnd={markerEnd || undefined}
      />

      {/* Clickable hit target when inspector metadata exists */}
      {edge.inspector && (
        <path
          d={bezier.pathD}
          fill="none"
          stroke="transparent"
          strokeWidth={14}
          style={{ cursor: 'pointer' }}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(edge);
          }}
        />
      )}

      {/* Optional inline protocol pill offset cleanly clear of the 24px moving packet lane */}
      {edge.label && status !== 'mesh-bg' && (
        <g
          transform={`translate(${bezier.midPoint.x.toFixed(1)}, ${(
            bezier.midPoint.y + ((edge.curveOffset ?? 0) > 25 ? 23 : -23)
          ).toFixed(1)})`}
          onClick={(e) => {
            if (edge.inspector) {
              e.stopPropagation();
              onSelect(edge);
            }
          }}
          style={{ cursor: edge.inspector ? 'pointer' : 'default' }}
        >
          <rect
            x={-(edge.label.length * 3.25 + 9)}
            y={-8.5}
            width={edge.label.length * 6.5 + 18}
            height={17}
            rx={5.5}
            fill="var(--bg-panel)"
            fillOpacity={0.94}
            stroke="var(--border-subtle)"
            strokeWidth={1}
          />
          <text
            x={0}
            y={3}
            textAnchor="middle"
            fill="var(--text-secondary)"
            fontSize="9.2"
            fontWeight={500}
            className="font-mono-tabular select-none"
          >
            {edge.label}
          </text>
        </g>
      )}
    </g>
  );
};
