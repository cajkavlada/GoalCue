import { useState } from "react";
import { convexQuery, useConvexMutation } from "@convex-dev/react-query";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown, Plus } from "lucide-react";

import { api } from "@gc/convex/api";
import { Id } from "@gc/convex/types";
import { m } from "@gc/i18n/messages";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  Dialog,
  Input,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Switch,
  useModal,
} from "@gc/ui";

import { PlanningDatePicker } from "./tasks/schedule-constraints";

export function WorkCalendars() {
  const { openDialog } = useModal();
  const { data: sources } = useSuspenseQuery(
    convexQuery(api.workCalendars.list, {})
  );
  const saveSource = useConvexMutation(api.workCalendars.saveSource);
  const preview = useConvexMutation(api.workCalendars.preview);
  const applyImport = useConvexMutation(api.workCalendars.applyImport);
  const [sourceId, setSourceId] = useState<string>(sources[0]?._id ?? "new");
  const [text, setText] = useState("");
  const [from, setFrom] = useState(new Date().toISOString().slice(0, 10));
  const [to, setTo] = useState(
    new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  );
  const [timezone, setTimezone] = useState(
    Intl.DateTimeFormat().resolvedOptions().timeZone
  );
  const [fullRefresh, setFullRefresh] = useState(true);
  const [result, setResult] = useState<Awaited<ReturnType<typeof preview>>>();
  const [range, setRange] =
    useState<Awaited<ReturnType<typeof preview>>["range"]>();
  const [summary, setSummary] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [calendarName, setCalendarName] = useState("");
  const name = calendarName.trim();
  const matchingSources = sources.filter((s) =>
    s.name.toLocaleLowerCase().includes(name.toLocaleLowerCase())
  );
  const canCreate =
    name.length > 0 &&
    !sources.some(
      (s) => s.name.toLocaleLowerCase() === name.toLocaleLowerCase()
    );
  const args = { text, from, to, timezone };
  const source = sources.find((s) => s._id === sourceId);
  return (
    <Card className="w-full shrink-0">
      <CardHeader>
        <CardTitle>{m.work_calendar_title()}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <fieldset
          disabled={busy}
          className="space-y-4"
        >
          <p className="text-muted-foreground text-sm">
            {m.work_calendar_help()}
          </p>
          <div className="space-y-1">
            <label htmlFor="work-calendar-picker">
              {m.work_calendar_calendar()}
            </label>
            <Popover
              open={pickerOpen}
              onOpenChange={(open) => {
                setPickerOpen(open);
                if (!open) setCalendarName("");
              }}
            >
              <PopoverTrigger asChild>
                <Button
                  id="work-calendar-picker"
                  variant="outline"
                  role="combobox"
                  aria-expanded={pickerOpen}
                  disabled={busy}
                  className="w-full justify-between"
                >
                  <span className="truncate">
                    {source?.name ?? m.work_calendar_picker_placeholder()}
                  </span>
                  <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent
                className="w-[var(--radix-popover-trigger-width)] p-0"
                align="start"
              >
                <Command shouldFilter={false}>
                  <CommandInput
                    value={calendarName}
                    onValueChange={setCalendarName}
                    placeholder={m.work_calendar_picker_placeholder()}
                    aria-label={m.work_calendar_calendar()}
                    disabled={busy}
                  />
                  <CommandList>
                    <CommandEmpty>
                      {m.work_calendar_picker_empty()}
                    </CommandEmpty>
                    <CommandGroup>
                      {matchingSources.map((s) => (
                        <CommandItem
                          key={s._id}
                          value={s._id}
                          disabled={busy}
                          onSelect={() => {
                            setSourceId(s._id);
                            setResult(undefined);
                            setRange(undefined);
                            setText("");
                            setSummary("");
                            setError("");
                            setPickerOpen(false);
                            setCalendarName("");
                          }}
                        >
                          <Check
                            className={
                              sourceId === s._id ? "opacity-100" : "opacity-0"
                            }
                          />
                          {s.name}
                        </CommandItem>
                      ))}
                      {canCreate && (
                        <CommandItem
                          value="create-calendar"
                          disabled={busy}
                          onSelect={async () => {
                            setBusy(true);
                            setError("");
                            try {
                              const id = await saveSource({
                                name,
                                aiEnabled: false,
                              });
                              setSourceId(id);
                              setResult(undefined);
                              setRange(undefined);
                              setText("");
                              setSummary("");
                              setPickerOpen(false);
                              setCalendarName("");
                            } catch (e) {
                              setError(String(e));
                            } finally {
                              setBusy(false);
                            }
                          }}
                        >
                          <Plus />
                          {m.work_calendar_create_named({ name })}
                        </CommandItem>
                      )}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>
          <p className="text-muted-foreground text-sm">
            {m.work_calendar_source_help()}
          </p>
          {source && (
            <>
              <div className="flex flex-wrap gap-2">
                {[false, true].map((deleteSource) => (
                  <Button
                    key={String(deleteSource)}
                    variant={deleteSource ? "destructive" : "outline"}
                    disabled={
                      busy || (!deleteSource && source.eventCount === 0)
                    }
                    onClick={() =>
                      openDialog(
                        <WorkCalendarRemoveDialog
                          sourceId={source._id}
                          name={source.name}
                          count={source.eventCount}
                          deleteSource={deleteSource}
                          onRemoved={(removed) => {
                            setText("");
                            setResult(undefined);
                            setRange(undefined);
                            setError("");
                            setSummary(
                              m.work_calendar_removed({ count: removed })
                            );
                            if (deleteSource) setSourceId("new");
                          }}
                        />
                      )
                    }
                  >
                    {deleteSource
                      ? m.work_calendar_delete_source()
                      : m.work_calendar_clear_events()}
                  </Button>
                ))}
              </div>
              {source.lastSuccessAt && (
                <p className="text-sm">
                  {m.work_calendar_last()}{" "}
                  {new Date(source.lastSuccessAt).toLocaleString()}
                </p>
              )}
              <label className="block space-y-1">
                <span>{m.work_calendar_file()}</span>
                <Input
                  type="file"
                  accept=".ics,text/calendar"
                  disabled={busy}
                  onChange={async (e) => {
                    setResult(undefined);
                    setRange(undefined);
                    setSummary("");
                    setText("");
                    setError("");
                    const file = e.target.files?.[0];
                    if (!file) return;
                    if (file.size > 500000) {
                      setError(m.work_calendar_size());
                      return;
                    }
                    setBusy(true);
                    try {
                      const content = await file.text();
                      setText(content);
                      const parsed = await preview({
                        ...args,
                        text: content,
                      });
                      setResult(parsed);
                      setRange(parsed.range);
                    } catch (e) {
                      setError(String(e));
                    } finally {
                      setBusy(false);
                    }
                  }}
                />
              </label>
              {text &&
                (range?.fromFile ? (
                  <p className="text-sm">
                    {m.work_calendar_detected_range({
                      from: range.from,
                      to: range.to,
                    })}
                  </p>
                ) : (
                  <>
                    <p className="text-muted-foreground text-sm">
                      {m.work_calendar_manual_range()}
                    </p>
                    <PlanningDatePicker
                      label={m.work_calendar_from()}
                      value={from}
                      onChange={(value) => {
                        setFrom(value);
                        setResult(undefined);
                      }}
                    />
                    <PlanningDatePicker
                      label={m.work_calendar_to()}
                      value={to}
                      onChange={(value) => {
                        setTo(value);
                        setResult(undefined);
                      }}
                    />
                  </>
                ))}
              <label className="block space-y-1">
                <span>{m.constraints_timezone()}</span>
                <Input
                  value={timezone}
                  onChange={(e) => {
                    setTimezone(e.target.value);
                    setResult(undefined);
                    setRange(undefined);
                  }}
                />
              </label>
              <label className="flex items-center gap-2">
                <Switch
                  checked={fullRefresh}
                  onCheckedChange={setFullRefresh}
                />
                {m.work_calendar_full()}
              </label>
              <p className="text-muted-foreground text-sm">
                {m.work_calendar_scope()}
              </p>
              <div className="flex gap-2">
                <Button
                  disabled={busy || !text}
                  onClick={async () => {
                    setBusy(true);
                    setError("");
                    setSummary("");
                    try {
                      const parsed = await preview(args);
                      setResult(parsed);
                      setRange(parsed.range);
                    } catch (e) {
                      setError(String(e));
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {m.work_calendar_preview()}
                </Button>
                <Button
                  disabled={
                    busy || !text || !result || result.errors.length > 0
                  }
                  onClick={async () => {
                    setBusy(true);
                    setError("");
                    try {
                      const imported = await applyImport({
                        ...args,
                        sourceId: sourceId as Id<"workCalendarSources">,
                        fullRefresh,
                      });
                      setResult(imported);
                      setSummary(
                        m.work_calendar_result({
                          imported: imported.imported,
                          changed: imported.changed,
                          removed: imported.removed,
                          rejected: imported.errors.length,
                        })
                      );
                      setText("");
                    } catch (e) {
                      setError(String(e));
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {m.work_calendar_apply()}
                </Button>
              </div>
              <label className="flex items-center gap-2">
                <Switch
                  checked={source.aiEnabled}
                  onCheckedChange={async (aiEnabled) => {
                    try {
                      await saveSource({
                        sourceId: source._id,
                        name: source.name,
                        aiEnabled,
                      });
                    } catch (e) {
                      setError(String(e));
                    }
                  }}
                />
                {m.work_calendar_ai()}
              </label>
              <p className="text-muted-foreground text-sm">
                {m.work_calendar_ai_help()}
              </p>
            </>
          )}
          {error && (
            <p
              role="alert"
              className="text-destructive"
            >
              {error}
            </p>
          )}
          {summary && <p role="status">{summary}</p>}
          {result && (
            <div
              className="max-h-80 space-y-2 overflow-auto"
              aria-live="polite"
            >
              {result.errors.length > 0 && (
                <p role="alert">
                  {m.work_calendar_rejected({ count: result.errors.length })}
                </p>
              )}
              {result.errors.map((message, index) => (
                <p
                  key={index}
                  className="text-destructive text-sm"
                >
                  {message}
                </p>
              ))}
              {result.cancellations.map((item, index) => (
                <p key={index}>
                  {m.work_calendar_cancelled()}: {item.uid} {item.recurrenceId}
                </p>
              ))}
              <p>{m.work_calendar_parsed({ count: result.events.length })}</p>
              {result.events.map((event) => (
                <div
                  key={event.key}
                  className="rounded border p-2 text-sm"
                >
                  <p className="font-medium">
                    {event.title}
                    {event.cancelled ? ` (${m.work_calendar_cancelled()})` : ""}
                  </p>
                  <p>
                    {event.allDayStart
                      ? `${event.allDayStart} – ${event.allDayEnd} (${m.work_calendar_all_day()})`
                      : `${new Date(event.startAt).toLocaleString(undefined, { timeZone: timezone })} – ${new Date(event.endAt).toLocaleString(undefined, { timeZone: timezone })}`}
                  </p>
                  {event.location && <p>{event.location}</p>}
                  {event.meetingLink && (
                    <p className="break-all">{event.meetingLink}</p>
                  )}
                  {event.recurrence && <p>{event.recurrence.join("; ")}</p>}
                </div>
              ))}
            </div>
          )}
        </fieldset>
      </CardContent>
    </Card>
  );
}

function WorkCalendarRemoveDialog({
  sourceId,
  name,
  count,
  deleteSource,
  onRemoved,
}: {
  sourceId: Id<"workCalendarSources">;
  name: string;
  count: number;
  deleteSource: boolean;
  onRemoved: (removed: number) => void;
}) {
  const { closeDialog } = useModal();
  const removeEvents = useConvexMutation(api.workCalendars.removeEvents);
  const mutation = useMutation({
    mutationFn: () =>
      removeEvents({ sourceId, deleteSource, expectedCount: count }),
    onSuccess: ({ removed }) => {
      onRemoved(removed);
      closeDialog();
    },
  });
  return (
    <Dialog
      title={
        deleteSource
          ? m.work_calendar_delete_source()
          : m.work_calendar_clear_events()
      }
      description={
        deleteSource
          ? m.work_calendar_delete_confirm({ name, count })
          : m.work_calendar_clear_confirm({ name, count })
      }
      showDescription
      submitLabel={
        deleteSource
          ? m.work_calendar_delete_source()
          : m.work_calendar_clear_events()
      }
      submitStatus={mutation.status}
      onSubmit={() => {
        if (!mutation.isPending) mutation.mutate();
      }}
    >
      {mutation.error && (
        <p
          role="alert"
          className="text-destructive"
        >
          {String(mutation.error)}
        </p>
      )}
    </Dialog>
  );
}
