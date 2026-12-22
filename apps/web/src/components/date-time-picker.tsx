import { Calendar } from "@garage-comics/ui/components/calendar";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@garage-comics/ui/components/field";
import { Input } from "@garage-comics/ui/components/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@garage-comics/ui/components/popover";
import { CalendarDays } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const pad = (value: number) => String(value).padStart(2, "0");

/** The calendar day as `YYYY-MM-DD`, the date half of a `datetime-local` value. */
const toDay = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** A 24-hour wall-clock time, `HH:mm`. */
const TIME_PATTERN = "([01][0-9]|2[0-3]):[0-5][0-9]";

const isTime = (text: string) =>
  new RegExp(`^${TIME_PATTERN}$`, "u").test(text);

interface PickerValue {
  day?: Date;
  time: string;
}

/** Splits a `YYYY-MM-DDTHH:mm` value into the calendar day and the time the picker holds. */
const parseValue = (
  value: string | undefined,
  fallbackTime: string
): PickerValue => {
  if (value === undefined) {
    return { time: fallbackTime };
  }

  const [year, month, dayOfMonth, hour, minute] = value
    .split(/[-T:]/u)
    .map(Number);

  return {
    day: new Date(year, month - 1, dayOfMonth),
    time: `${pad(hour)}:${pad(minute)}`,
  };
};

const dayLabel = new Intl.DateTimeFormat("es-MX", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/**
 * A date and time field that submits the same `YYYY-MM-DDTHH:mm` value as `<input type="datetime-local">`
 * under `name`, so a form reading `FormData` does not change. The value is a wall-clock time with no time zone.
 */
export const DateTimePicker = ({
  id,
  name,
  defaultTime,
  defaultValue,
  disabled = false,
}: {
  id: string;
  name: string;
  /** The time a newly picked day starts with, as `HH:mm`. */
  defaultTime: string;
  /** The value the field starts with and returns to on form.reset(), as `YYYY-MM-DDTHH:mm`. Empty when omitted. */
  defaultValue?: string;
  /** Cannot be opened, but still submits its value. */
  disabled?: boolean;
}) => {
  const [day, setDay] = useState(
    () => parseValue(defaultValue, defaultTime).day
  );

  const [time, setTime] = useState(
    () => parseValue(defaultValue, defaultTime).time
  );

  const [showError, setShowError] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // The parent form clears its fields with form.reset(); this state is not a field, so clear it too.
  // oxlint-disable-next-line garage-comics/no-unreasoned-state-sync -- listens for the parent form's DOM reset event.
  useEffect(() => {
    const form = wrapperRef.current?.closest("form");

    const clear = () => {
      const initial = parseValue(defaultValue, defaultTime);

      setDay(initial.day);
      setTime(initial.time);
      setShowError(false);
    };

    form?.addEventListener("reset", clear);

    return () => {
      form?.removeEventListener("reset", clear);
    };
  }, [defaultTime, defaultValue]);

  // An unfinished time leaves the field empty, so the form's required check stops the submit.
  const value =
    day === undefined || !isTime(time) ? "" : `${toDay(day)}T${time}`;

  const shownTime = isTime(time) ? time : "--:--";
  const invalid = showError && value === "";

  return (
    <div ref={wrapperRef} className="relative">
      <Popover>
        {/* Looks like the text fields beside it, not like a button. */}
        <PopoverTrigger
          render={
            <button
              type="button"
              id={id}
              ref={triggerRef}
              disabled={disabled}
              data-invalid={invalid || undefined}
              aria-describedby={invalid ? `${id}-error` : undefined}
              className="border-input bg-card focus-visible:border-ring focus-visible:ring-ring/50 data-invalid:border-destructive flex h-11 w-full items-center gap-2.5 rounded-lg border px-3.5 text-left text-base transition-colors outline-none focus-visible:ring-3 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarDays
                aria-hidden
                className="text-print size-4 shrink-0"
              />
              {day === undefined ? (
                <span className="text-muted-foreground">
                  Elige fecha y hora
                </span>
              ) : (
                `${dayLabel.format(day)}, ${shownTime}`
              )}
            </button>
          }
        />
        <PopoverContent align="start" className="w-auto">
          <Calendar
            mode="single"
            selected={day}
            defaultMonth={day}
            onSelect={setDay}
          />
          {/* The padding lives on a wrapper: a margin on the full-width Field pushed it past the popover's edge. */}
          <div className="border-t px-2 pt-3 pb-2">
            <Field data-invalid={!isTime(time) || undefined}>
              <FieldLabel htmlFor={`${id}-time`}>Hora</FieldLabel>
              <Input
                id={`${id}-time`}
                inputMode="numeric"
                placeholder="HH:mm"
                pattern={TIME_PATTERN}
                maxLength={5}
                value={time}
                aria-invalid={!isTime(time)}
                onChange={(event) => {
                  setTime(event.target.value);
                }}
              />
              <FieldDescription>En formato de 24 horas.</FieldDescription>
            </Field>
          </div>
        </PopoverContent>
      </Popover>
      {invalid && (
        <p id={`${id}-error`} className="text-destructive mt-1 text-sm">
          {day === undefined
            ? "Elige una fecha."
            : "Escribe una hora válida (HH:mm)."}
        </p>
      )}
      {/* Carries the value into FormData and the browser's required check; remounted per value since it is not editable. */}
      <input
        key={value}
        name={name}
        defaultValue={value}
        required
        tabIndex={-1}
        aria-hidden
        onInvalid={(event) => {
          event.preventDefault();
          setShowError(true);
          const input = event.currentTarget;

          if (input.form?.querySelector(":invalid") === input) {
            triggerRef.current?.focus();
          }
        }}
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-0"
      />
    </div>
  );
};
