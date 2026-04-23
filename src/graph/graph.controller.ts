import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { GraphService } from './graph.service.js';

@ApiTags('graph')
@Controller('graph')
export class GraphController {
    constructor(private readonly graphService: GraphService) { }

    @ApiOperation({ summary: 'Get routes as a graph structure, with optional filters' })
    @ApiQuery({ name: 'startFromPublic', required: false, type: Boolean, description: 'Only routes starting from a publicly exposed service' })
    @ApiQuery({ name: 'endInSink', required: false, type: Boolean, description: 'Only routes ending in a data sink (rds/sqs)' })
    @ApiQuery({ name: 'hasVulnerability', required: false, type: Boolean, description: 'Only routes that pass through a vulnerable node' })
    @Get('routes')
    getRoutes(
        @Query('startFromPublic') startFromPublic?: string,
        @Query('endInSink') endInSink?: string,
        @Query('hasVulnerability') hasVulnerability?: string,
    ) {
        return this.graphService.getRoutes({
            startFromPublic: startFromPublic === undefined ? undefined : startFromPublic === 'true',
            endInSink: endInSink === undefined ? undefined : endInSink === 'true',
            hasVulnerability: hasVulnerability === undefined ? undefined : hasVulnerability === 'true',
        });
    }
}
