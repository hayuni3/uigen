"use client";

import { Loader2 } from "lucide-react";
import type { ToolInvocation } from "ai";

export function getToolCallLabel(toolName: string, args: Record<string, any>): string {
  const basename = (p: string) => (p ?? "").split("/").filter(Boolean).pop() ?? p;

  if (toolName === "str_replace_editor") {
    const file = basename(args?.path);
    switch (args?.command) {
      case "create":      return `Creating ${file}`;
      case "str_replace": return `Editing ${file}`;
      case "insert":      return `Editing ${file}`;
      case "view":        return `Reading ${file}`;
      case "undo_edit":   return `Undoing edit on ${file}`;
    }
  }

  if (toolName === "file_manager") {
    const file = basename(args?.path);
    switch (args?.command) {
      case "rename": return `Renaming ${file} → ${basename(args?.new_path)}`;
      case "delete": return `Deleting ${file}`;
    }
  }

  return toolName;
}

interface ToolCallBadgeProps {
  toolInvocation: ToolInvocation;
}

export function ToolCallBadge({ toolInvocation }: ToolCallBadgeProps) {
  const label = getToolCallLabel(toolInvocation.toolName, (toolInvocation as any).args ?? {});
  const isDone = toolInvocation.state === "result" && (toolInvocation as any).result;

  return (
    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1.5 bg-neutral-50 rounded-lg text-xs font-mono border border-neutral-200">
      {isDone ? (
        <>
          <div className="w-2 h-2 rounded-full bg-emerald-500" />
          <span className="text-neutral-700">{label}</span>
        </>
      ) : (
        <>
          <Loader2 className="w-3 h-3 animate-spin text-blue-600" />
          <span className="text-neutral-700">{label}</span>
        </>
      )}
    </div>
  );
}
