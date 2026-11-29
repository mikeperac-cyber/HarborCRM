"use client";

import { useActionState, useEffect, useRef } from "react";
import { Loader2, Send } from "lucide-react";
import type { MessageAuthorType } from "@prisma/client";
import { sendClientMessageAction } from "@/actions/messages";
import type { ActionState } from "@/actions/workspace";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export type PortalMessageItem = {
  id: string;
  authorType: MessageAuthorType;
  body: string;
  createdAt: Date;
};

const initialState: ActionState = {};

export function PortalMessageBox({
  portalToken,
  projectId,
  workspaceName,
  brandColor = "#0f172a",
  messages,
}: {
  portalToken: string;
  projectId: string;
  workspaceName: string;
  brandColor?: string;
  messages: PortalMessageItem[];
}) {
  const [state, formAction, isPending] = useActionState(
    sendClientMessageAction,
    initialState
  );
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state.success]);

  return (
    <div className="space-y-4">
      {messages.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-200 py-5 text-center text-sm text-muted-foreground">
          No messages yet. Leave a note or question for {workspaceName} below.
        </p>
      ) : (
        <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
          {messages.map((msg) => {
            const isClient = msg.authorType === "client";
            return (
              <div
                key={msg.id}
                className={`rounded-lg border p-3.5 text-sm ${
                  isClient
                    ? "ml-6 border-slate-900/10 bg-slate-900 text-white"
                    : "mr-6 border-slate-200 bg-slate-50 text-slate-900"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-medium ${
                      isClient ? "text-slate-200" : "text-slate-700"
                    }`}
                  >
                    {isClient ? "You" : workspaceName}
                  </span>
                  <span
                    className={
                      isClient ? "text-slate-400" : "text-muted-foreground"
                    }
                  >
                    {new Date(msg.createdAt).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "numeric",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
                <p className="mt-1.5 whitespace-pre-wrap leading-relaxed">
                  {msg.body}
                </p>
              </div>
            );
          })}
        </div>
      )}

      <form ref={formRef} action={formAction} className="space-y-2.5">
        <input type="hidden" name="portalToken" value={portalToken} />
        <input type="hidden" name="projectId" value={projectId} />
        <Textarea
          name="body"
          placeholder={`Send a message to ${workspaceName}...`}
          rows={3}
          required
          disabled={isPending}
          className="bg-white"
        />
        {state.error && (
          <p className="text-xs text-destructive">{state.error}</p>
        )}
        <div className="flex justify-end">
          <Button
            type="submit"
            size="sm"
            disabled={isPending}
            style={{ backgroundColor: brandColor }}
          >
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            Send message
          </Button>
        </div>
      </form>
    </div>
  );
}
