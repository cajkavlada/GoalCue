import { createFileRoute, Outlet } from "@tanstack/react-router";
import z from "zod";

import { m } from "@gc/i18n/messages";
import { ErrorSuspense } from "@gc/react-kit";

import { PlanningChat } from "@/features/planning-chat";

export const Route = createFileRoute("/{-$locale}/_protected/dashboard")({
  validateSearch: (search: Record<string, unknown>): { date?: string } => ({
    date: z
      .union([z.iso.date(), z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/)])
      .optional()
      .catch(undefined)
      .parse(search.date),
  }),
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <ErrorSuspense>
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex min-h-0 flex-1 flex-col overflow-auto">
          <Outlet />
        </div>
        <div className="relative shrink-0 border-t">
          <details>
            <summary className="cursor-pointer py-2 pl-4 pr-16">
              {m.chat_title()}
            </summary>
            <ErrorSuspense>
              <PlanningChat />
            </ErrorSuspense>
          </details>
          <div
            id="planning-notifications-slot"
            className="pointer-events-none absolute inset-x-0 top-0 h-10"
          />
        </div>
      </div>
    </ErrorSuspense>
  );
}
