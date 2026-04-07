import { test, expect, afterEach, describe } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { ToolCallBadge, getToolCallLabel } from "../ToolCallBadge";

afterEach(() => {
  cleanup();
});

// ─── Pure utility tests ───────────────────────────────────────────────────────

describe("getToolCallLabel", () => {
  describe("str_replace_editor", () => {
    test("create → Creating <file>", () => {
      expect(getToolCallLabel("str_replace_editor", { command: "create", path: "/App.jsx" }))
        .toBe("Creating App.jsx");
    });

    test("str_replace → Editing <file>", () => {
      expect(getToolCallLabel("str_replace_editor", { command: "str_replace", path: "/components/Card.jsx" }))
        .toBe("Editing Card.jsx");
    });

    test("insert → Editing <file>", () => {
      expect(getToolCallLabel("str_replace_editor", { command: "insert", path: "/components/Button.tsx" }))
        .toBe("Editing Button.tsx");
    });

    test("view → Reading <file>", () => {
      expect(getToolCallLabel("str_replace_editor", { command: "view", path: "/index.ts" }))
        .toBe("Reading index.ts");
    });

    test("undo_edit → Undoing edit on <file>", () => {
      expect(getToolCallLabel("str_replace_editor", { command: "undo_edit", path: "/App.jsx" }))
        .toBe("Undoing edit on App.jsx");
    });

    test("uses basename of a nested path", () => {
      expect(getToolCallLabel("str_replace_editor", { command: "create", path: "/src/components/deep/Nested.tsx" }))
        .toBe("Creating Nested.tsx");
    });

    test("strips leading slash from root-level file", () => {
      expect(getToolCallLabel("str_replace_editor", { command: "create", path: "/App.jsx" }))
        .toBe("Creating App.jsx");
    });
  });

  describe("file_manager", () => {
    test("rename → Renaming <old> → <new>", () => {
      expect(getToolCallLabel("file_manager", { command: "rename", path: "/old.jsx", new_path: "/new.jsx" }))
        .toBe("Renaming old.jsx → new.jsx");
    });

    test("rename uses basenames for nested paths", () => {
      expect(getToolCallLabel("file_manager", { command: "rename", path: "/src/Foo.tsx", new_path: "/src/Bar.tsx" }))
        .toBe("Renaming Foo.tsx → Bar.tsx");
    });

    test("delete → Deleting <file>", () => {
      expect(getToolCallLabel("file_manager", { command: "delete", path: "/App.jsx" }))
        .toBe("Deleting App.jsx");
    });
  });

  describe("fallback", () => {
    test("returns raw toolName for unknown tool", () => {
      expect(getToolCallLabel("some_unknown_tool", {})).toBe("some_unknown_tool");
    });

    test("returns raw toolName for known tool with unknown command", () => {
      expect(getToolCallLabel("str_replace_editor", { command: "unknown_cmd", path: "/App.jsx" }))
        .toBe("str_replace_editor");
    });

    test("returns raw toolName when args is empty", () => {
      expect(getToolCallLabel("str_replace_editor", {})).toBe("str_replace_editor");
    });
  });
});

// ─── Render tests ─────────────────────────────────────────────────────────────

const makeInvocation = (overrides: object) => ({
  toolCallId: "test-id",
  toolName: "str_replace_editor",
  args: { command: "create", path: "/App.jsx" },
  state: "call" as const,
  ...overrides,
});

test("ToolCallBadge shows human label and spinner when state is 'call'", () => {
  render(<ToolCallBadge toolInvocation={makeInvocation({ state: "call" }) as any} />);
  expect(screen.getByText("Creating App.jsx")).toBeDefined();
  const container = screen.getByText("Creating App.jsx").closest("div")!;
  expect(container.querySelector(".bg-emerald-500")).toBeNull();
});

test("ToolCallBadge shows spinner when state is 'partial-call'", () => {
  render(<ToolCallBadge toolInvocation={makeInvocation({ state: "partial-call" }) as any} />);
  expect(screen.getByText("Creating App.jsx")).toBeDefined();
  const container = screen.getByText("Creating App.jsx").closest("div")!;
  expect(container.querySelector(".bg-emerald-500")).toBeNull();
});

test("ToolCallBadge shows green dot when state is 'result' with truthy result", () => {
  render(
    <ToolCallBadge
      toolInvocation={makeInvocation({ state: "result", result: "Success" }) as any}
    />
  );
  expect(screen.getByText("Creating App.jsx")).toBeDefined();
  const container = screen.getByText("Creating App.jsx").closest("div")!;
  expect(container.querySelector(".bg-emerald-500")).toBeDefined();
});

test("ToolCallBadge shows spinner when state is 'result' with falsy result", () => {
  render(
    <ToolCallBadge
      toolInvocation={makeInvocation({ state: "result", result: null }) as any}
    />
  );
  const container = screen.getByText("Creating App.jsx").closest("div")!;
  expect(container.querySelector(".bg-emerald-500")).toBeNull();
});

test("ToolCallBadge renders Editing label for str_replace command", () => {
  render(
    <ToolCallBadge
      toolInvocation={makeInvocation({ args: { command: "str_replace", path: "/Card.jsx" }, state: "result", result: "ok" }) as any}
    />
  );
  expect(screen.getByText("Editing Card.jsx")).toBeDefined();
});

test("ToolCallBadge renders Reading label for view command", () => {
  render(
    <ToolCallBadge
      toolInvocation={makeInvocation({ args: { command: "view", path: "/index.ts" }, state: "call" }) as any}
    />
  );
  expect(screen.getByText("Reading index.ts")).toBeDefined();
});

test("ToolCallBadge renders Renaming label for file_manager rename", () => {
  render(
    <ToolCallBadge
      toolInvocation={{
        toolCallId: "x",
        toolName: "file_manager",
        args: { command: "rename", path: "/old.jsx", new_path: "/new.jsx" },
        state: "result",
        result: "ok",
      } as any}
    />
  );
  expect(screen.getByText("Renaming old.jsx → new.jsx")).toBeDefined();
});

test("ToolCallBadge renders Deleting label for file_manager delete", () => {
  render(
    <ToolCallBadge
      toolInvocation={{
        toolCallId: "x",
        toolName: "file_manager",
        args: { command: "delete", path: "/App.jsx" },
        state: "call",
      } as any}
    />
  );
  expect(screen.getByText("Deleting App.jsx")).toBeDefined();
});

test("ToolCallBadge falls back to raw toolName for unknown tools", () => {
  render(
    <ToolCallBadge
      toolInvocation={{
        toolCallId: "x",
        toolName: "mystery_tool",
        args: {},
        state: "call",
      } as any}
    />
  );
  expect(screen.getByText("mystery_tool")).toBeDefined();
});

test("ToolCallBadge applies correct wrapper classes", () => {
  const { container } = render(
    <ToolCallBadge toolInvocation={makeInvocation({}) as any} />
  );
  const wrapper = container.firstChild as HTMLElement;
  expect(wrapper.className).toContain("inline-flex");
  expect(wrapper.className).toContain("bg-neutral-50");
  expect(wrapper.className).toContain("rounded-lg");
  expect(wrapper.className).toContain("font-mono");
  expect(wrapper.className).toContain("border-neutral-200");
});
