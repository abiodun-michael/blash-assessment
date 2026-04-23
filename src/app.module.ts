import { Module } from '@nestjs/common';
import { GraphModule } from './graph/graph.module.js';

@Module({
  imports: [GraphModule],
})
export class AppModule { }
