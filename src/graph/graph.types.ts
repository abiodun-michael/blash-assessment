export interface VulnerabilityMetadata {
    cwe: string;
}

export interface Vulnerability {
    file: string;
    severity: string;
    message: string;
    metadata: VulnerabilityMetadata;
}

export interface ServiceNode {
    name: string;
    kind: string;
    language?: string;
    path?: string;
    publicExposed?: boolean;
    vulnerabilities?: Vulnerability[];
    metadata?: Record<string, unknown>;
}

export interface RawEdge {
    from: string;
    to: string | string[];
}

export interface GraphPayload {
    nodes: ServiceNode[];
    edges: RawEdge[];
}

export interface GraphEdge {
    from: string;
    to: string;
}

export interface GraphStructure {
    nodes: ServiceNode[];
    edges: GraphEdge[];
}

export interface RouteFilters {
    startFromPublic?: boolean;
    endInSink?: boolean;
    hasVulnerability?: boolean;
}
