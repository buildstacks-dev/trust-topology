import React, { useMemo } from 'react';
import type {
  ActorNodeSpec,
  EdgeSpec,
  InspectorTargetData,
  PacketSpec,
  ResolvedScene,
} from '../../lib/sceneTypes';
import { computeEdgeBezier, type CubicBezier } from '../../lib/geometry';
import { ActorNode } from './ActorNode';
import { AnimatedEdge } from './AnimatedEdge';
import { PacketEnvelope } from './PacketEnvelope';

interface TopologyCanvasProps {
  scene: ResolvedScene;
  isPlaying: boolean;
  playbackSpeed: number;
  selectedInspectorId: string | null;
  onSelectInspector: (target: InspectorTargetData | null) => void;
}

export const TopologyCanvas: React.FC<TopologyCanvasProps> = ({
  scene,
  isPlaying,
  playbackSpeed,
  selectedInspectorId,
  onSelectInspector,
}) => {
  const nodeMap = useMemo(() => {
    const map = new Map<string, ActorNodeSpec>();
    for (const n of scene.nodes) {
      map.set(n.id, n);
    }
    return map;
  }, [scene.nodes]);

  const edgeBeziers = useMemo(() => {
    const map = new Map<string, CubicBezier>();
    for (const edge of scene.edges) {
      const fromNode = nodeMap.get(edge.from);
      const toNode = nodeMap.get(edge.to);
      if (fromNode && toNode) {
        map.set(edge.id, computeEdgeBezier(fromNode, toNode, edge));
      }
    }
    return map;
  }, [scene.edges, nodeMap]);

  // Separate background mesh edges from foreground active/compromised edges for z-order clarity
  const { bgEdges, fgEdges } = useMemo(() => {
    const bg: EdgeSpec[] = [];
    const fg: EdgeSpec[] = [];
    for (const edge of scene.edges) {
      if (edge.status === 'mesh-bg' || edge.status === 'idle') {
        bg.push(edge);
      } else {
        fg.push(edge);
      }
    }
    return { bgEdges: bg, fgEdges: fg };
  }, [scene.edges]);

  const totalEdges = scene.edges.length;

  const handleNodeSelect = (node: ActorNodeSpec) => {
    if (node.inspector) {
      onSelectInspector(node.inspector);
    }
  };

  const handleEdgeSelect = (edge: EdgeSpec) => {
    if (edge.inspector) {
      onSelectInspector(edge.inspector);
    }
  };

  const handlePacketSelect = (packet: PacketSpec) => {
    onSelectInspector(packet.inspector);
  };

  return (
    <div
      className="relative flex h-full w-full flex-col overflow-hidden select-none"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      {/* Top Floating Live Telemetry / Complexity Bar */}
      <div className="pointer-events-none absolute top-3.5 right-4 left-4 z-10 flex flex-wrap items-center justify-between gap-2">
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {scene.metrics.map((metric) => {
            const toneClasses =
              metric.tone === 'danger'
                ? 'border-rose-500/45 bg-rose-500/10 text-rose-400'
                : metric.tone === 'good'
                  ? 'border-emerald-500/45 bg-emerald-500/10 text-emerald-400'
                  : metric.tone === 'warn'
                    ? 'border-amber-500/45 bg-amber-500/10 text-amber-400'
                    : metric.tone === 'accent'
                      ? 'border-cyan-500/45 bg-cyan-500/10 text-cyan-400'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-panel)]/90 text-[var(--text-primary)]';

            return (
              <div
                key={metric.label}
                className={`flex items-baseline gap-2 rounded-lg border px-3 py-1.5 backdrop-blur-md transition-colors ${toneClasses}`}
              >
                <span className="text-[11px] font-medium tracking-wide uppercase opacity-75">
                  {metric.label}
                </span>
                <span className="font-mono-tabular text-sm font-semibold">
                  {metric.value}
                </span>
                {metric.subvalue && (
                  <span className="font-mono-tabular text-[11px] opacity-75">
                    {metric.subvalue}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {scene.canvasBanner && (
          <div
            className={`pointer-events-auto rounded-full border px-3.5 py-1 text-xs font-semibold tracking-wide backdrop-blur-md ${
              scene.canvasBanner.tone === 'danger'
                ? 'border-rose-500/50 bg-rose-500/15 text-rose-300'
                : scene.canvasBanner.tone === 'good'
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : scene.canvasBanner.tone === 'warn'
                    ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
                    : 'border-[var(--border-strong)] bg-[var(--bg-panel)]/90 text-[var(--text-secondary)]'
            }`}
          >
            {scene.canvasBanner.text}
          </div>
        )}
      </div>

      {/* Main Normalized 1000 x 640 SVG Stage */}
      <svg
        viewBox="0 0 1000 640"
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full flex-1"
        onClick={() => onSelectInspector(null)}
      >
        <defs>
          {/* Architectural 24px dot-grid */}
          <pattern
            id="topology-dot-grid"
            x="0"
            y="0"
            width="24"
            height="24"
            patternUnits="userSpaceOnUse"
          >
            <circle cx="2" cy="2" r="1.15" fill="var(--grid-dot)" />
          </pattern>

          {/* Subtle center radial spotlight */}
          <radialGradient id="stage-vignette" cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.045" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>

          {/* Directional Arrow Markers */}
          <marker
            id="arrow-idle"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--text-muted)" fillOpacity="0.65" />
          </marker>
          <marker
            id="arrow-active"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--role-client)" />
          </marker>
          <marker
            id="arrow-verified"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--role-resource)" />
          </marker>
          <marker
            id="arrow-compromised"
            viewBox="0 0 10 10"
            refX="8.5"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="var(--role-attacker)" />
          </marker>
        </defs>

        {/* Background Grid + Ambient Glow */}
        <rect x="0" y="0" width="1000" height="640" fill="url(#topology-dot-grid)" />
        <rect x="0" y="0" width="1000" height="640" fill="url(#stage-vignette)" />

        {/* Layer 1: Background / Idle Mesh Edges */}
        <g>
          {bgEdges.map((edge) => {
            const bezier = edgeBeziers.get(edge.id);
            if (!bezier) return null;
            return (
              <AnimatedEdge
                key={edge.id}
                edge={edge}
                bezier={bezier}
                totalMeshEdges={totalEdges}
                isSelected={
                  Boolean(edge.inspector) &&
                  selectedInspectorId === edge.inspector?.id
                }
                onSelect={handleEdgeSelect}
              />
            );
          })}
        </g>

        {/* Layer 2: Foreground Highlighted / Active / Compromised Edges */}
        <g>
          {fgEdges.map((edge) => {
            const bezier = edgeBeziers.get(edge.id);
            if (!bezier) return null;
            return (
              <AnimatedEdge
                key={edge.id}
                edge={edge}
                bezier={bezier}
                totalMeshEdges={totalEdges}
                isSelected={
                  Boolean(edge.inspector) &&
                  selectedInspectorId === edge.inspector?.id
                }
                onSelect={handleEdgeSelect}
              />
            );
          })}
        </g>

        {/* Layer 3: Actor Nodes */}
        <g>
          {scene.nodes.map((node) => (
            <ActorNode
              key={node.id}
              node={node}
              isSelected={
                Boolean(node.inspector) &&
                selectedInspectorId === node.inspector?.id
              }
              onSelect={handleNodeSelect}
            />
          ))}
        </g>

        {/* Layer 4: Animated Clickable Packet Envelopes */}
        <g>
          {scene.packets.map((packet) => {
            const bezier = edgeBeziers.get(packet.edgeId);
            if (!bezier) return null;
            return (
              <PacketEnvelope
                key={packet.id}
                packet={packet}
                bezier={bezier}
                isPlaying={isPlaying}
                playbackSpeed={playbackSpeed}
                isSelected={selectedInspectorId === packet.inspector.id}
                onSelect={handlePacketSelect}
              />
            );
          })}
        </g>
      </svg>

      {/* Bottom Interactive Legend & X-Ray Hint */}
      <div className="pointer-events-none absolute right-4 bottom-3 left-4 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)]/85 px-3 py-1.5 backdrop-blur-md">
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: 'var(--role-client)' }}
            />
            Client / Agent
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: 'var(--role-authority)' }}
            />
            Central Authority
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: 'var(--role-resource)' }}
            />
            Resource API
          </span>
          <span className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: 'var(--role-attacker)' }}
            />
            Compromised
          </span>
        </div>

        <div className="pointer-events-auto rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-panel)]/85 px-3 py-1.5 backdrop-blur-md">
          Click any <strong className="text-[var(--text-primary)]">moving packet</strong>,{' '}
          <strong className="text-[var(--text-primary)]">node</strong>, or{' '}
          <strong className="text-[var(--text-primary)]">arrow</strong> for live Token X-Ray
        </div>
      </div>
    </div>
  );
};
