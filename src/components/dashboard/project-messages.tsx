"use client";

import { useActionState, useEffect, useRef } from "react";
import { Loader2, Send } from "lucide-react";
import type { MessageAuthorType } from "@prisma/client";
import { sendMemberMessageAction } from "@/actions/messages";
import type { ActionState } from "@/actions/workspace";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

export type MessageItem = {
  id: string;
  authorType: MessageAuthorType;
  body: string;
  createdAt: Date;
};

const initialState: ActionState = {};

export function ProjectMessages({
  projectId,
  clientName,
  messages,
}: {
  projectId: string;
  clientName: string;
  messages: MessageItem[];
}) {
  const [state, formAction, isPending] = useActionState(
    sendMemberMessageAction,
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
        <p className="rounded-lg border border-dashed border-slate-200 py-6 text-center text-sm text-muted-foreground">
          No messages yet. Post an update below—your client will see it in their
          portal.
        </p>
      ) : (
        <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
          {messages.map((msg) => {
            const isClient = msg.authorType === "client";
            return (
              <div
                key={msg.id}
                className={`rounded-lg border p-3 text-sm ${
                  isClient
                    ? "border-slate-200 bg-white"
                    : "border-slate-900/10 bg-slate-900 text-white"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-medium ${
                      isClient ? "text-slate-700" : "text-slate-200"
                    }`}
                  >
                    {isClient ? clientName : "You"}
                  </span>
                  <span
                    className={
                      isClient ? "text-muted-foreground" : "text-slate-400"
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
        <input type="hidden" name="projectId" value={projectId} />
        <Textarea
          name="body"
          placeholder={`Write an update for ${clientName}...`}
          rows={3}
          required
          disabled={isPending}
        />
        {state.error && (
          <p className="text-xs text-destructive">{state.error}</p>
        )}
        <div className="flex justify-end">
          <Button type="submit" size="sm" disabled={isPending}>
            {isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Send className="h-3.5 w-3.5" />
            )}
            Send reply
          </Button>
        </div>
      </form>
    </div>
  );
}
