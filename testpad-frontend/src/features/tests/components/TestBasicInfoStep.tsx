import { useEffect, useMemo, useState } from "react";
import { Controller, useWatch, type Control, type FieldErrors, type UseFormRegister, type UseFormSetValue } from "react-hook-form";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import type { BatchOption } from "../services/tests.service";
import type { ITestDraft } from "../types";

interface TestBasicInfoStepProps {
  register: UseFormRegister<ITestDraft>;
  control: Control<ITestDraft>;
  setValue: UseFormSetValue<ITestDraft>;
  errors: FieldErrors<ITestDraft>;
  batches: BatchOption[];
  onGenerateLink: () => Promise<void>;
  lockTitle?: boolean;
  lockStartDate?: boolean;
  lockShortLink?: boolean;
}

export const TestBasicInfoStep = ({
  register,
  control,
  setValue,
  errors,
  batches,
  onGenerateLink,
  lockTitle = false,
  lockStartDate = false,
  lockShortLink = false
}: TestBasicInfoStepProps) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [batchSearch, setBatchSearch] = useState("");
  const [isBatchOpen, setIsBatchOpen] = useState(false);
  const visibilityType = useWatch({ control, name: "visibilityType" });

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      await onGenerateLink();
    } finally {
      setIsGenerating(false);
    }
  };

  const filteredBatches = useMemo(() => {
    if (!batchSearch) return batches;
    return batches.filter((batch) => batch.name.toLowerCase().includes(batchSearch.toLowerCase()));
  }, [batches, batchSearch]);

  useEffect(() => {
    if (visibilityType === "all") {
      setValue("allowedBatchIds", [], { shouldValidate: true });
      setIsBatchOpen(false);
    }
  }, [setValue, visibilityType]);

  const openDateTimePicker = (input: HTMLInputElement) => {
    const pickerInput = input as HTMLInputElement & { showPicker?: () => void };
    pickerInput.showPicker?.();
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow-md space-y-5">
      <h3 className="text-sm font-semibold text-slate-700">Basic Info</h3>
      <Input label="Title" {...register("title")} error={errors.title?.message as string} disabled={lockTitle} />
      <label className="block space-y-2 text-sm">
        <span className="text-xs font-semibold text-slate-600">Description</span>
        <textarea
          {...register("description")}
          rows={4}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
          placeholder="Provide a short overview for candidates"
        />
      </label>

      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label="Start Date & Time"
          type="datetime-local"
          {...register("startDateTime")}
          error={errors.startDateTime?.message as string}
          disabled={lockStartDate}
          onFocus={(event) => openDateTimePicker(event.currentTarget)}
          onClick={(event) => openDateTimePicker(event.currentTarget)}
        />
        <Input
          label="End Date & Time"
          type="datetime-local"
          {...register("endDateTime")}
          error={errors.endDateTime?.message as string}
          onFocus={(event) => openDateTimePicker(event.currentTarget)}
          onClick={(event) => openDateTimePicker(event.currentTarget)}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Input
          label="Duration (minutes)"
          type="number"
          {...register("duration", { valueAsNumber: true })}
          error={errors.duration?.message as string}
        />
        <div className="space-y-2">
          <span className="text-xs font-semibold text-slate-600">Unique Link</span>
          <div className="flex gap-2">
            <input
              {...register("shortLink")}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              placeholder="AUTO-GENERATED"
              disabled={lockShortLink}
            />
            <Button type="button" variant="secondary" onClick={handleGenerate} isLoading={isGenerating} disabled={lockShortLink}>
              Generate
            </Button>
          </div>
          {errors.shortLink?.message ? (
            <p className="text-xs text-rose-600">{errors.shortLink.message as string}</p>
          ) : null}
        </div>
      </div>

      <div className="space-y-3">
        <span className="text-xs font-semibold text-slate-600">Visibility</span>
        <Controller
          name="visibilityType"
          control={control}
          render={({ field }) => (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => field.onChange("all")}
                className={`rounded-full border px-4 py-2 text-sm transition ${
                  field.value === "all"
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-slate-200 text-slate-600 hover:border-slate-300"
                }`}
              >
                All batches
              </button>
              <button
                type="button"
                onClick={() => field.onChange("specific")}
                className={`rounded-full border px-4 py-2 text-sm transition ${
                  field.value === "specific"
                    ? "border-blue-500 bg-blue-50 text-blue-700"
                    : "border-slate-200 text-slate-600 hover:border-slate-300"
                }`}
              >
                Specific batches
              </button>
            </div>
          )}
        />
        {visibilityType === "specific" ? (
          <div className="space-y-2">
            <span className="text-xs font-semibold text-slate-600">Allowed Batches</span>
            <Controller
              name="allowedBatchIds"
              control={control}
              render={({ field }) => (
                <div className="space-y-2">
                  <div
                    className="flex min-h-[46px] flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-sm focus-within:border-blue-500 focus-within:ring-4 focus-within:ring-blue-100"
                    onClick={() => setIsBatchOpen(true)}
                    role="presentation"
                  >
                    {(field.value || []).map((id) => {
                      const label = batches.find((batch) => batch.id === id)?.name || "Unknown";
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1 rounded-md bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700"
                        >
                          {label}
                          <button
                            type="button"
                            onClick={() => field.onChange((field.value || []).filter((item) => item !== id))}
                            className="text-blue-700/70 transition hover:text-blue-900"
                            aria-label={`Remove ${label}`}
                          >
                            ×
                          </button>
                        </span>
                      );
                    })}
                    <input
                      value={batchSearch}
                      onChange={(event) => {
                        setBatchSearch(event.target.value);
                        setIsBatchOpen(true);
                      }}
                      onFocus={() => setIsBatchOpen(true)}
                      placeholder="Search batches"
                      className="min-w-[140px] flex-1 bg-transparent text-sm text-slate-900 outline-none"
                    />
                  </div>

                  {isBatchOpen ? (
                    <div className="max-h-56 space-y-1 overflow-y-auto rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
                      {filteredBatches.length === 0 ? (
                        <div className="px-2 py-2 text-xs text-slate-500">No batches found.</div>
                      ) : (
                        filteredBatches.map((batch) => {
                          const selected = field.value?.includes(batch.id) || false;
                          return (
                            <button
                              key={batch.id}
                              type="button"
                              onClick={() => {
                                const next = selected
                                  ? (field.value || []).filter((id) => id !== batch.id)
                                  : [...(field.value || []), batch.id];
                                field.onChange(next);
                              }}
                              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                                selected
                                  ? "bg-blue-50 text-blue-700"
                                  : "text-slate-700 hover:bg-slate-50"
                              }`}
                            >
                              <span>{batch.name}</span>
                              {selected ? <span className="text-xs">Selected</span> : null}
                            </button>
                          );
                        })
                      )}
                    </div>
                  ) : null}
                </div>
              )}
            />
            {errors.allowedBatchIds?.message ? (
              <p className="text-xs text-rose-600">{errors.allowedBatchIds.message as string}</p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
};
