# Backlash — Backend Exercise

## Solution Overview

The goal is to load a static microservice dependency graph (Train Ticket) and expose a query engine over it as a RESTful API.

### Stack

- **NestJS + TypeScript** — chosen for its decorator-based structure, built-in dependency injection, and first-class Swagger support, all of which make the API easy to extend.
- **@nestjs/swagger** — provides the OpenAPI UI at `/api/docs` with zero boilerplate.

### Graph Representation

The graph is loaded once at startup (`OnModuleInit`) from the bundled JSON file and held in memory as two adjacency maps:

- `adj` — forward edges (dependencies)
- `radj` — reverse edges (dependents)

This bidirectional structure makes both forward and reverse BFS O(V + E) without rebuilding the graph per query.

### API Design

A single endpoint handles all route queries:

```
GET /graph/routes
```

It accepts three optional boolean query parameters:

| Parameter | Description |
|---|---|
| `startFromPublic` | Only include routes that originate from a `publicExposed: true` node |
| `endInSink` | Only include routes that terminate at a data sink (`rds` or `sqs`) |
| `hasVulnerability` | Only include routes that pass through at least one vulnerable node |

Filters compose — any combination can be applied simultaneously. Adding new filters requires only extending the `RouteFilters` interface and adding a single conditional block in `getRoutes`.

### Filter Algorithm

For each active filter a candidate set is derived, then the three sets are intersected:

1. **Source set** — BFS forward from all qualifying source nodes
2. **Sink set** — BFS reverse from all qualifying sink nodes
3. The intersection gives every node that lies on at least one path from source to sink

For `hasVulnerability`, a further pass retains only nodes reachable from (or reaching) a vulnerable node within the already-filtered set.

### Response Shape

Every response returns `{ nodes, edges }` — a minimal graph structure that a client can render directly as a graph without additional processing. Edges reference only nodes present in the same response.

### Assumptions

- The JSON file is treated as the authoritative, pre-loaded dataset. No persistence layer is needed.
- `assurance-service` appears in edges but not in the nodes array; it is silently skipped to avoid `undefined` in responses.
- The spec describes sinks as "rds/sql". The dataset has no `"sql"` kind node; the two non-service nodes are `prod-postgresdb` (`kind: "rds"`) and `prod-sqs` (`kind: "sqs"`). Both are data sinks in the architectural sense (a relational database and a message queue), so both are included. The `SINK_KINDS` set can be extended without touching business logic.
- Filters default to **off** (no filter applied) when the query parameter is absent, so `GET /graph/routes` with no params returns the full graph.

## Running the Project

```bash
# install dependencies
yarn install

# development (watch mode)
yarn start:dev

# production
yarn build && yarn start:prod
```

Swagger UI: `http://localhost:3000/api/docs`

# test coverage
$ yarn run test:cov
```

## Deployment

When you're ready to deploy your NestJS application to production, there are some key steps you can take to ensure it runs as efficiently as possible. Check out the [deployment documentation](https://docs.nestjs.com/deployment) for more information.

If you are looking for a cloud-based platform to deploy your NestJS application, check out [Mau](https://mau.nestjs.com), our official platform for deploying NestJS applications on AWS. Mau makes deployment straightforward and fast, requiring just a few simple steps:

```bash
$ yarn install -g @nestjs/mau
$ mau deploy
```

With Mau, you can deploy your application in just a few clicks, allowing you to focus on building features rather than managing infrastructure.

## Resources

Check out a few resources that may come in handy when working with NestJS:

- Visit the [NestJS Documentation](https://docs.nestjs.com) to learn more about the framework.
- For questions and support, please visit our [Discord channel](https://discord.gg/G7Qnnhy).
- To dive deeper and get more hands-on experience, check out our official video [courses](https://courses.nestjs.com/).
- Deploy your application to AWS with the help of [NestJS Mau](https://mau.nestjs.com) in just a few clicks.
- Visualize your application graph and interact with the NestJS application in real-time using [NestJS Devtools](https://devtools.nestjs.com).
- Need help with your project (part-time to full-time)? Check out our official [enterprise support](https://enterprise.nestjs.com).
- To stay in the loop and get updates, follow us on [X](https://x.com/nestframework) and [LinkedIn](https://linkedin.com/company/nestjs).
- Looking for a job, or have a job to offer? Check out our official [Jobs board](https://jobs.nestjs.com).

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## Stay in touch

- Author - [Kamil Myśliwiec](https://twitter.com/kammysliwiec)
- Website - [https://nestjs.com](https://nestjs.com/)
- Twitter - [@nestframework](https://twitter.com/nestframework)

## License

Nest is [MIT licensed](https://github.com/nestjs/nest/blob/master/LICENSE).
