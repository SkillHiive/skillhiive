// OpenAPI generation from Zod schemas
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import yaml from "js-yaml";
import { z } from "zod";
import {
  RoomSchema,
  ParticipantSchema,
  PhaseSchema,
  UserSchema,
  PublicProfileSchema,
  TeamSchema,
  TeamMemberSchema,
  TeamRhythmSchema,
  CuePushBodySchema,
  CueModelSchema,
  OrchestrateResultSchema,
  OrchestrationTaskSchema,
} from "./api";

function zodToJsonSchema(schema: z.ZodTypeAny): any {
  // Basic Zod to JSON Schema conversion
  // This is a simplified version - in production use zod-to-json-schema
  const def = schema._def;
  
  switch (def.typeName) {
    case "ZodString": {
      const checks = (def.checks ?? []) as Array<{ kind: string }>;
      const emailCheck = checks.find((c) => c.kind === "email");
      const urlCheck = checks.find((c) => c.kind === "url");
      const uuidCheck = checks.find((c) => c.kind === "uuid");
      return { 
        type: "string", 
        format: emailCheck ? "email" : urlCheck ? "uri" : uuidCheck ? "uuid" : undefined 
      };
    }
    case "ZodNumber":
      return { type: "number" };
    case "ZodBoolean":
      return { type: "boolean" };
    case "ZodNull":
      return { type: "null" };
    case "ZodOptional":
      return zodToJsonSchema(def.innerType);
    case "ZodNullable":
      return { ...zodToJsonSchema(def.innerType), nullable: true };
    case "ZodArray":
      return { type: "array", items: zodToJsonSchema(def.type) };
    case "ZodObject": {
      const properties: Record<string, any> = {};
      const required: string[] = [];
      const shape = def.shape() as Record<string, z.ZodTypeAny>;
      for (const [key, value] of Object.entries(shape)) {
        properties[key] = zodToJsonSchema(value);
        if (!value.isOptional()) {
          required.push(key);
        }
      }
      return { type: "object", properties, required };
    }
    case "ZodEnum":
      return { type: "string", enum: def.values };
    case "ZodUnion":
      return { anyOf: def.options.map(zodToJsonSchema) };
    case "ZodDefault":
      return zodToJsonSchema(def.innerType);
    case "ZodBranded":
      return zodToJsonSchema(def.type);
    default:
      return { type: "object" };
  }
}

const schemas = {
  Room: RoomSchema,
  Participant: ParticipantSchema,
  Phase: PhaseSchema,
  User: UserSchema,
  PublicProfile: PublicProfileSchema,
  Team: TeamSchema,
  TeamMember: TeamMemberSchema,
  TeamRhythm: TeamRhythmSchema,
  CuePushBody: CuePushBodySchema,
  CueModel: CueModelSchema,
  OrchestrateResult: OrchestrateResultSchema,
  OrchestrationTask: OrchestrationTaskSchema,
};

const openApiSpec = {
  openapi: "3.1.0",
  info: {
    title: "SkillHive API",
    version: "1.0.0",
    description: "SkillHive API contracts generated from Zod schemas",
  },
  servers: [
    { url: "https://api.skillhivelabs.com", description: "Production server" },
    { url: "http://localhost:3000", description: "Development server" },
  ],
  components: {
    schemas: {} as Record<string, any>,
  },
  paths: {},
};

// Generate schemas
for (const [name, schema] of Object.entries(schemas)) {
  openApiSpec.components.schemas[name] = zodToJsonSchema(schema);
}

// Write to file.
// Three levels up from packages/contracts/src is the repository root. It used to be four, which
// is the folder *above* the checkout: the spec landed outside the repository, so the workflow's
// "check for changes" could never see it, and on a fresh runner there was no such folder to
// write into at all. The spec is generated from this repository's own schemas, so it belongs in
// this repository.
const here = path.dirname(fileURLToPath(import.meta.url));
const outputPath = path.resolve(here, "../../../docs/openapi.yaml");
fs.mkdirSync(path.dirname(outputPath), { recursive: true });

fs.writeFileSync(outputPath, yaml.dump(openApiSpec, { lineWidth: -1 }));

console.log(`OpenAPI spec generated at ${outputPath}`);