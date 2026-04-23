import { Injectable, OnModuleInit } from '@nestjs/common';
import { readFileSync } from 'fs';
import { join } from 'path';
import type { GraphPayload, GraphStructure, RouteFilters, ServiceNode } from './graph.types.js';

const SINK_KINDS = new Set(['rds', 'sqs']);

@Injectable()
export class GraphService implements OnModuleInit {
    private nodes = new Map<string, ServiceNode>();
    private adj = new Map<string, Set<string>>();
    private radj = new Map<string, Set<string>>();

    onModuleInit() {
        const raw = readFileSync(join(__dirname, 'train-ticket-be.json'), 'utf-8');
        this.load(JSON.parse(raw) as GraphPayload);
    }

    private load(payload: GraphPayload): void {
        this.nodes.clear();
        this.adj.clear();
        this.radj.clear();

        for (const node of payload.nodes) {
            this.nodes.set(node.name, node);
            this.adj.set(node.name, new Set());
            this.radj.set(node.name, new Set());
        }

        for (const edge of payload.edges) {
            const targets = Array.isArray(edge.to) ? edge.to : [edge.to];
            for (const target of targets) {
                if (!this.adj.has(edge.from)) this.adj.set(edge.from, new Set());
                if (!this.radj.has(target)) this.radj.set(target, new Set());
                this.adj.get(edge.from)!.add(target);
                this.radj.get(target)!.add(edge.from);
            }
        }
    }

    getRoutes(filters: RouteFilters): GraphStructure {
        const sourceNames: string[] = filters.startFromPublic
            ? [...this.nodes.values()].filter(n => n.publicExposed).map(n => n.name)
            : [...this.nodes.keys()];

        const sinkNames: string[] = filters.endInSink
            ? [...this.nodes.values()].filter(n => SINK_KINDS.has(n.kind)).map(n => n.name)
            : [...this.nodes.keys()];

        if (sourceNames.length === 0 || sinkNames.length === 0) {
            return { nodes: [], edges: [] };
        }

        const reachableFromSources = new Set<string>(sourceNames);
        for (const src of sourceNames) {
            for (const n of this.bfs(src, this.adj)) reachableFromSources.add(n);
        }

        const canReachSink = new Set<string>(sinkNames);
        for (const sink of sinkNames) {
            for (const n of this.bfs(sink, this.radj)) canReachSink.add(n);
        }

        let relevantNodes = new Set<string>(
            [...reachableFromSources].filter(n => canReachSink.has(n)),
        );

        if (filters.hasVulnerability) {
            const vulnerableNodes = [...this.nodes.values()]
                .filter(n => n.vulnerabilities?.length)
                .map(n => n.name);

            const validNodes = new Set<string>();

            for (const vuln of vulnerableNodes) {
                if (!relevantNodes.has(vuln)) continue;

                for (const n of [vuln, ...this.bfs(vuln, this.radj)]) {
                    if (relevantNodes.has(n)) validNodes.add(n);
                }

                for (const n of [vuln, ...this.bfs(vuln, this.adj)]) {
                    if (relevantNodes.has(n)) validNodes.add(n);
                }
            }

            relevantNodes = validNodes;
        }

        return this.buildGraphStructure(relevantNodes);
    }

    private buildGraphStructure(nodeNames: Set<string>): GraphStructure {
        const nodes = [...nodeNames]
            .filter(n => this.nodes.has(n))
            .map(n => this.nodes.get(n)!);

        const edges: Array<{ from: string; to: string; }> = [];
        for (const from of nodeNames) {
            if (!this.nodes.has(from)) continue;
            for (const to of (this.adj.get(from) ?? [])) {
                if (nodeNames.has(to) && this.nodes.has(to)) {
                    edges.push({ from, to });
                }
            }
        }

        return { nodes, edges };
    }

    private bfs(start: string, graph: Map<string, Set<string>>): string[] {
        const visited = new Set<string>([start]);
        const queue = [start];
        while (queue.length) {
            const current = queue.shift()!;
            for (const neighbor of graph.get(current) ?? []) {
                if (!visited.has(neighbor)) {
                    visited.add(neighbor);
                    queue.push(neighbor);
                }
            }
        }
        visited.delete(start);
        return [...visited];
    }
}
