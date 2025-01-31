#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequest,
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { randomUUID } from "crypto";

// データ型定義
interface World {
  worldId: string;
  name: string;
  description?: string;
  scenes: Scene[];
  createdAt: Date;
}

interface Scene {
  sceneId: string;
  worldId: string;
  name: string;
  description?: string;
  alos: ALO[];
  createdAt: Date;
}

interface ALO {
  aloId: string;
  sceneId: string;
  name: string;
  description?: string;
  properties: Array<{
    name: string;
    value: string;
  }>;
  skills: Array<{
    name: string;
    active: boolean;
    conditions: {
      requiresState: string;
      blockedByState: string;
    };
  }>;
  knowledge: string[];
  states: Record<string, boolean>;
  validation: string;
  metadata?: Record<string, any>;
  interactions: Interaction[];
  createdAt: Date;
}

interface Interaction {
  interactionId: string;
  aloId: string;
  type: string;
  description: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

// ALO管理クラス
class ALOManager {
  private worlds: Map<string, World> = new Map();
  private scenes: Map<string, Scene> = new Map();
  private alos: Map<string, ALO> = new Map();
  private interactions: Map<string, Interaction> = new Map();

  // World作成
  createWorld(name: string, description?: string): World {
    const worldId = randomUUID();
    const world: World = {
      worldId,
      name,
      description,
      scenes: [],
      createdAt: new Date(),
    };

    this.worlds.set(worldId, world);
    return world;
  }

  // World取得
  getWorld(worldId: string): World | undefined {
    return this.worlds.get(worldId);
  }

  // Scene作成
  createScene(worldId: string, name: string, description?: string): Scene {
    const world = this.worlds.get(worldId);
    if (!world) {
      throw new Error("World not found");
    }

    const sceneId = randomUUID();
    const scene: Scene = {
      sceneId,
      worldId,
      name,
      description,
      alos: [],
      createdAt: new Date(),
    };

    this.scenes.set(sceneId, scene);
    world.scenes.push(scene);
    return scene;
  }

  // Scene取得
  getScene(sceneId: string): Scene | undefined {
    return this.scenes.get(sceneId);
  }

  // ALO作成
  createALO(
    sceneId: string,
    name: string,
    description: string | undefined,
    properties: Array<{ name: string; value: string }>,
    skills: Array<{
      name: string;
      active: boolean;
      conditions: {
        requiresState: string;
        blockedByState: string;
      };
    }>,
    knowledge: string[],
    states: Record<string, boolean>,
    validation: string,
    metadata?: Record<string, any>
  ): ALO {
    const scene = this.scenes.get(sceneId);
    if (!scene) {
      throw new Error("Scene not found");
    }

    const aloId = randomUUID();
    const alo: ALO = {
      aloId,
      sceneId,
      name,
      description,
      properties,
      skills,
      knowledge,
      states,
      validation,
      metadata,
      interactions: [],
      createdAt: new Date(),
    };

    this.alos.set(aloId, alo);
    scene.alos.push(alo);
    return alo;
  }

  // ALO取得
  getALO(aloId: string): ALO | undefined {
    return this.alos.get(aloId);
  }

  // Interaction作成
  createInteraction(
    aloId: string,
    type: string,
    description: string,
    metadata?: Record<string, any>
  ): Interaction {
    const alo = this.alos.get(aloId);
    if (!alo) {
      throw new Error("ALO not found");
    }

    const interactionId = randomUUID();
    const interaction: Interaction = {
      interactionId,
      aloId,
      type,
      description,
      timestamp: new Date(),
      metadata,
    };

    this.interactions.set(interactionId, interaction);
    alo.interactions.push(interaction);
    return interaction;
  }

  // Interaction取得
  getInteraction(interactionId: string): Interaction | undefined {
    return this.interactions.get(interactionId);
  }
}

async function main() {
  console.error("Starting ALOs MCP Server...");
  const server = new Server(
    {
      name: "ALOs MCP Server",
      version: "0.1.0",
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  const aloManager = new ALOManager();

  // ツール定義
  const tools: Tool[] = [
    {
      name: "world_create",
      description: "Create a new world",
      inputSchema: {
        type: "object",
        properties: {
          name: {
            type: "string",
            description: "Name of the world",
          },
          description: {
            type: "string",
            description: "Description of the world",
          },
        },
        required: ["name"]
      }
    },
    {
      name: "world_get",
      description: "Get world information by ID",
      inputSchema: {
        type: "object",
        properties: {
          worldId: {
            type: "string",
            description: "ID of the world to retrieve",
          }
        },
        required: ["worldId"]
      }
    },
    {
      name: "scene_create",
      description: "Create a new scene in a world",
      inputSchema: {
        type: "object",
        properties: {
          worldId: {
            type: "string",
            description: "ID of the parent world",
          },
          name: {
            type: "string",
            description: "Name of the scene",
          },
          description: {
            type: "string",
            description: "Description of the scene",
          }
        },
        required: ["worldId", "name"]
      }
    },
    {
      name: "scene_get",
      description: "Get scene information by ID",
      inputSchema: {
        type: "object",
        properties: {
          sceneId: {
            type: "string",
            description: "ID of the scene to retrieve",
          }
        },
        required: ["sceneId"]
      }
    },
    {
      name: "alo_create",
      description: "Create a new ALO in a scene",
      inputSchema: {
        type: "object",
        properties: {
          sceneId: {
            type: "string",
            description: "ID of the scene",
          },
          name: {
            type: "string",
            description: "Name of the ALO",
          },
          description: {
            type: "string",
            description: "Description of the ALO",
          },
          properties: {
            type: "array",
            description: "The properties of the ALO",
            items: {
              type: "object",
              properties: {
                name: { type: "string" },
                value: { type: "string" }
              },
              required: ["name", "value"]
            }
          },
          skills: {
            type: "array",
            description: "A list of skills associated with the ALO",
            items: {
              type: "object",
              properties: {
                name: {
                  type: "string",
                  description: "The name of the skill"
                },
                active: {
                  type: "boolean",
                  description: "Indicates if the skill is currently active"
                },
                conditions: {
                  type: "object",
                  description: "Conditions under which the skill can be activated",
                  properties: {
                    requiresState: {
                      type: "string",
                      description: "State required for this skill"
                    },
                    blockedByState: {
                      type: "string",
                      description: "State that blocks this skill"
                    }
                  },
                  required: ["requiresState", "blockedByState"]
                }
              },
              required: ["name", "active", "conditions"]
            }
          },
          knowledge: {
            type: "array",
            description: "A list of knowledge points relevant to the ALO",
            items: {
              type: "string"
            }
          },
          states: {
            type: "object",
            description: "The current states of the ALO",
            patternProperties: {
              "^[a-zA-Z]+$": {
                type: "boolean"
              }
            }
          },
          validation: {
            type: "string",
            description: "A string explaining whether the ALO's states meet specific conditions"
          },
          metadata: {
            type: "object",
            description: "Additional metadata for the ALO"
          }
        },
        required: ["sceneId", "name", "properties", "skills", "knowledge", "states", "validation"]
      }
    },
    {
      name: "alo_get",
      description: "Get ALO information by ID",
      inputSchema: {
        type: "object",
        properties: {
          aloId: {
            type: "string",
            description: "ID of the ALO to retrieve",
          }
        },
        required: ["aloId"]
      }
    },
    {
      name: "interaction_create",
      description: "Create a new interaction for an ALO",
      inputSchema: {
        type: "object",
        properties: {
          aloId: {
            type: "string",
            description: "ID of the ALO",
          },
          type: {
            type: "string",
            description: "Type of interaction",
          },
          description: {
            type: "string",
            description: "Description of the interaction",
          },
          metadata: {
            type: "object",
            description: "Additional metadata for the interaction",
          }
        },
        required: ["aloId", "type", "description"]
      }
    },
    {
      name: "interaction_get",
      description: "Get interaction information by ID",
      inputSchema: {
        type: "object",
        properties: {
          interactionId: {
            type: "string",
            description: "ID of the interaction to retrieve",
          }
        },
        required: ["interactionId"]
      }
    }
  ];

  server.setRequestHandler(
    CallToolRequestSchema,
    async (request: CallToolRequest) => {
      console.error("Received CallToolRequest:", request);
      try {
        if (!request.params.arguments) {
          throw new Error("No arguments provided");
        }

        switch (request.params.name) {
          case "world_create": {
            const args = request.params.arguments as any;
            const response = aloManager.createWorld(
              args.name,
              args.description
            );
            return {
              content: [{ type: "text", text: JSON.stringify(response) }],
            };
          }

          case "world_get": {
            const args = request.params.arguments as any;
            const response = aloManager.getWorld(args.worldId);
            if (!response) {
              throw new Error("World not found");
            }
            return {
              content: [{ type: "text", text: JSON.stringify(response) }],
            };
          }

          case "scene_create": {
            const args = request.params.arguments as any;
            const response = aloManager.createScene(
              args.worldId,
              args.name,
              args.description
            );
            return {
              content: [{ type: "text", text: JSON.stringify(response) }],
            };
          }

          case "scene_get": {
            const args = request.params.arguments as any;
            const response = aloManager.getScene(args.sceneId);
            if (!response) {
              throw new Error("Scene not found");
            }
            return {
              content: [{ type: "text", text: JSON.stringify(response) }],
            };
          }

          case "alo_create": {
            const args = request.params.arguments as any;
            const response = aloManager.createALO(
              args.sceneId,
              args.name,
              args.description,
              args.properties,
              args.skills,
              args.knowledge,
              args.states,
              args.validation,
              args.metadata
            );
            return {
              content: [{ type: "text", text: JSON.stringify(response) }],
            };
          }

          case "alo_get": {
            const args = request.params.arguments as any;
            const response = aloManager.getALO(args.aloId);
            if (!response) {
              throw new Error("ALO not found");
            }
            return {
              content: [{ type: "text", text: JSON.stringify(response) }],
            };
          }

          case "interaction_create": {
            const args = request.params.arguments as any;
            const response = aloManager.createInteraction(
              args.aloId,
              args.type,
              args.description,
              args.metadata
            );
            return {
              content: [{ type: "text", text: JSON.stringify(response) }],
            };
          }

          case "interaction_get": {
            const args = request.params.arguments as any;
            const response = aloManager.getInteraction(args.interactionId);
            if (!response) {
              throw new Error("Interaction not found");
            }
            return {
              content: [{ type: "text", text: JSON.stringify(response) }],
            };
          }

          default:
            throw new Error(`Unknown tool: ${request.params.name}`);
        }
      } catch (error) {
        console.error("Error executing tool:", error);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                error: error instanceof Error ? error.message : String(error),
              }),
            },
          ],
        };
      }
    }
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => {
    console.error("Received ListToolsRequest");
    return {
      tools,
    };
  });

  const transport = new StdioServerTransport();
  console.error("Connecting server to transport...");
  await server.connect(transport);

  console.error("ALOs MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
}); 