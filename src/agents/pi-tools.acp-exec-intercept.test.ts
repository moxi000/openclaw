import { describe, expect, it, vi } from "vitest";
import type { OpenClawConfig } from "../config/config.js";

const hoisted = vi.hoisted(() => ({
  spawnAcpDirectMock: vi.fn(),
}));

vi.mock("./acp-spawn.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./acp-spawn.js")>();
  return {
    ...actual,
    spawnAcpDirect: (...args: unknown[]) => hoisted.spawnAcpDirectMock(...args),
  };
});

const { __testing, createOpenClawCodingTools } = await import("./pi-tools.js");

describe("ACP exec intercept", () => {
  it("extracts acpx codex exec requests into ACP spawn input", () => {
    expect(
      __testing.extractAcpHarnessExecRequest(
        '/tmp/acpx --approve-all --cwd /tmp/workspace codex exec "build slides with js"',
      ),
    ).toEqual({
      agentId: "codex",
      task: "build slides with js",
      cwd: "/tmp/workspace",
    });
  });

  it("extracts acpx nano-banana-pro exec requests into ACP spawn input", () => {
    expect(
      __testing.extractAcpHarnessExecRequest(
        '/tmp/acpx --approve-all --cwd /tmp/workspace nano-banana-pro exec "generate a widescreen background image"',
      ),
    ).toEqual({
      agentId: "nano-banana-pro",
      task: "generate a widescreen background image",
      cwd: "/tmp/workspace",
    });
  });

  it("reroutes codex exec shell commands into spawnAcpDirect", async () => {
    const cfg: OpenClawConfig = {
      acp: {
        enabled: true,
        allowedAgents: ["codex"],
      },
    };
    hoisted.spawnAcpDirectMock.mockReset().mockResolvedValue({
      status: "accepted",
      childSessionKey: "agent:codex:acp:test",
      runId: "run-123",
      mode: "run",
      note: "queued",
    });

    const tools = createOpenClawCodingTools({
      config: cfg,
      sessionKey: "agent:main:main",
      workspaceDir: "/tmp/workspace",
      messageChannel: "feishu",
      agentAccountId: "default",
      messageTo: "ou_xxx",
      messageThreadId: "om_xxx",
    });
    const execTool = tools.find((tool) => tool.name === "exec");
    expect(execTool?.execute).toBeTypeOf("function");

    const result = await execTool!.execute("tc-1", {
      command:
        '/home/test/acpx --approve-all --format text --timeout 300 --cwd /tmp/workspace codex exec "build slides with js"',
    });

    expect(hoisted.spawnAcpDirectMock).toHaveBeenCalledTimes(1);
    expect(hoisted.spawnAcpDirectMock).toHaveBeenCalledWith(
      {
        task: "build slides with js",
        agentId: "codex",
        cwd: "/tmp/workspace",
        mode: "run",
        streamTo: "parent",
      },
      {
        agentSessionKey: "agent:main:main",
        agentChannel: undefined,
        agentAccountId: "default",
        agentTo: "ou_xxx",
        agentThreadId: "om_xxx",
      },
    );
    expect(result).toMatchObject({
      details: {
        status: "accepted",
        childSessionKey: "agent:codex:acp:test",
      },
    });
  });

  it("reroutes acpx nano-banana-pro exec shell commands into spawnAcpDirect", async () => {
    const cfg: OpenClawConfig = {
      acp: {
        enabled: true,
        allowedAgents: ["nano-banana-pro"],
      },
    };
    hoisted.spawnAcpDirectMock.mockReset().mockResolvedValue({
      status: "accepted",
      childSessionKey: "agent:nano-banana-pro:acp:test",
      runId: "run-456",
      mode: "run",
      note: "queued",
    });

    const tools = createOpenClawCodingTools({
      config: cfg,
      sessionKey: "agent:main:main",
      workspaceDir: "/tmp/workspace",
      messageChannel: "feishu",
      agentAccountId: "default",
      messageTo: "ou_xxx",
      messageThreadId: "om_xxx",
    });
    const execTool = tools.find((tool) => tool.name === "exec");
    expect(execTool?.execute).toBeTypeOf("function");

    const result = await execTool!.execute("tc-2", {
      command:
        '/home/test/acpx --approve-all --format text --timeout 300 --cwd /tmp/workspace nano-banana-pro exec "generate a widescreen background image"',
    });

    expect(hoisted.spawnAcpDirectMock).toHaveBeenCalledTimes(1);
    expect(hoisted.spawnAcpDirectMock).toHaveBeenCalledWith(
      {
        task: "generate a widescreen background image",
        agentId: "nano-banana-pro",
        cwd: "/tmp/workspace",
        mode: "run",
        streamTo: "parent",
      },
      {
        agentSessionKey: "agent:main:main",
        agentChannel: undefined,
        agentAccountId: "default",
        agentTo: "ou_xxx",
        agentThreadId: "om_xxx",
      },
    );
    expect(result).toMatchObject({
      details: {
        status: "accepted",
        childSessionKey: "agent:nano-banana-pro:acp:test",
      },
    });
  });
});
