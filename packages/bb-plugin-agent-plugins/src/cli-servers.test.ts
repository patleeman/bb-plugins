import { describe, expect, it } from "vitest";
import {
  formatMcpServerRowsHuman,
  listMcpServerRows,
  mcpServerListRow,
} from "./cli-servers.js";
import type { McpServerRecord, PluginRecord } from "./types.js";

const plugin = (overrides: Partial<PluginRecord> = {}): PluginRecord =>
  ({
    id: "pa-composio",
    name: "composio-personal",
    version: null,
    description: null,
    specVersion: "1.0.0",
    sourceType: "git",
    sourceIntent: "git:https://example.test/plugin",
    sourceResolved: null,
    sourceRef: null,
    tagPrefix: null,
    pluginRoot: "/tmp/plugin",
    pluginData: "/tmp/data",
    activeGen: 1,
    status: "active",
    approval: "approved",
    lastError: null,
    contentHash: null,
    installedAt: 1,
    updatedAt: 1,
    ...overrides,
  }) as PluginRecord;

const mcp = (overrides: Partial<McpServerRecord> = {}): McpServerRecord => ({
  pluginId: "pa-composio",
  serverId: "personal",
  type: "stdio",
  configJson: "{}",
  status: "ready",
  lastError: null,
  approved: 1,
  enabled: 1,
  ...overrides,
});

describe("listMcpServerRows", () => {
  it("marks enabled, approved live servers as active", () => {
    const row = mcpServerListRow(mcp({ status: "idle" }), "composio-personal");
    expect(row.active).toBe(true);
    expect(formatMcpServerRowsHuman([row], true)).toBe(
      "composio-personal/personal\tidle\tstdio\tactive, enabled, approved\n",
    );
  });

  it("filters --active rows like the snapshot RPC acceptance check", () => {
    const snap = {
      plugins: [plugin()],
      mcpServers: [
        mcp({ status: "ready" }),
        mcp({ serverId: "off", enabled: 0 }),
        mcp({ serverId: "pending", approved: 0 }),
        mcp({ serverId: "error", status: "error" }),
        mcp({ serverId: "starting", status: "starting" as McpServerRecord["status"] }),
      ],
    };
    const active = listMcpServerRows(snap, { activeOnly: true });
    expect(active.map((r) => r.serverId)).toEqual(["personal", "starting"]);
    const lines = formatMcpServerRowsHuman(active, true).trim().split("\n");
    expect(lines[0]).toBe("composio-personal/personal\tready\tstdio\tactive, enabled, approved");
  });

  it("reports empty active list", () => {
    const snap = { plugins: [plugin()], mcpServers: [mcp({ enabled: 0 })] };
    expect(formatMcpServerRowsHuman(listMcpServerRows(snap, { activeOnly: true }), true)).toBe(
      "No active MCP servers.\n",
    );
  });
});