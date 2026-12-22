import type { AgentPluginSnapshot, McpServerRecord } from "./types.js";

/** Statuses treated as live for `active` and `bb agent-plugins servers --active`. */
export const LIVE_MCP_STATUSES = new Set(["ready", "idle", "starting"]);

export interface McpServerListRow {
  pluginId: string;
  pluginName: string;
  serverId: string;
  type: McpServerRecord["type"];
  status: string;
  enabled: boolean;
  approved: boolean;
  active: boolean;
  lastError: string | null;
}

export function mcpServerListRow(
  m: McpServerRecord,
  pluginName: string,
): McpServerListRow {
  const enabled = m.enabled === 1;
  const approved = m.approved === 1;
  const active = enabled && approved && LIVE_MCP_STATUSES.has(m.status);
  return {
    pluginId: m.pluginId,
    pluginName,
    serverId: m.serverId,
    type: m.type,
    status: m.status,
    enabled,
    approved,
    active,
    lastError: m.lastError,
  };
}

export function listMcpServerRows(
  snap: Pick<AgentPluginSnapshot, "plugins" | "mcpServers">,
  options?: { activeOnly?: boolean },
): McpServerListRow[] {
  const pluginsById = new Map(snap.plugins.map((p) => [p.id, p]));
  const rows = snap.mcpServers.map((m) => {
    const plugin = pluginsById.get(m.pluginId);
    return mcpServerListRow(m, plugin?.name ?? m.pluginId);
  });
  return options?.activeOnly ? rows.filter((row) => row.active) : rows;
}

export function formatMcpServerRowsHuman(rows: McpServerListRow[], activeOnly: boolean): string {
  if (rows.length === 0) {
    return (activeOnly ? "No active MCP servers.\n" : "No MCP servers configured.\n");
  }
  return rows.map((row) => {
    const flags = [
      row.active ? "active" : "inactive",
      row.enabled ? "enabled" : "disabled",
      row.approved ? "approved" : "pending-approval",
    ].join(", ");
    return `${row.pluginName}/${row.serverId}\t${row.status}\t${row.type}\t${flags}`;
  }).join("\n") + "\n";
}

export function formatMcpServerRowsJson(rows: McpServerListRow[]): string {
  return JSON.stringify({ servers: rows }, null, 2) + "\n";
}