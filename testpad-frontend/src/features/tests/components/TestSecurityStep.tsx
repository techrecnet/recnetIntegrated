import { type UseFormRegister } from "react-hook-form";
import type { ITestDraft } from "../types";

interface TestSecurityStepProps {
  register: UseFormRegister<ITestDraft>;
}

export const TestSecurityStep = ({ register }: TestSecurityStepProps) => {
  return (
    <div className="rounded-xl bg-white p-6 shadow-md space-y-5">
      <h3 className="text-sm font-semibold text-slate-700">Security Settings</h3>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" {...register("settings.shuffleQuestions")} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200" />
          Shuffle questions
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" {...register("settings.shuffleOptions")} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200" />
          Shuffle options
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" {...register("settings.fullscreenOnly")} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200" />
          Fullscreen only
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" {...register("settings.negativeMarking")} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200" />
          Negative marking
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" {...register("settings.sectionalTimer")} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200" />
          Sectional timer
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" {...register("settings.resumeAllowed")} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200" />
          Allow re-attempts
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" {...register("settings.autoSubmit")} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200" />
          Auto submit on time end
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" {...register("settings.showMarksInstant")} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200" />
          Show marks instantly
        </label>
      </div>
      <label className="block space-y-2 text-sm">
        <span className="text-xs font-semibold text-slate-600">Grace Time (minutes)</span>
        <input
          type="number"
          {...register("settings.gracePeriodMinutes", { valueAsNumber: true })}
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
        />
      </label>
      <div className="border-t border-slate-200 pt-5">
        <h4 className="text-xs font-semibold text-slate-700 mb-4">Violation Tracking</h4>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block space-y-2 text-sm">
            <span className="text-xs font-semibold text-slate-600">Max Fullscreen Exit Count</span>
            <input
              type="number"
              {...register("settings.maxFullscreenViolations", { valueAsNumber: true })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              placeholder="e.g., 3"
            />
            <p className="text-xs text-slate-500">Allow student to exit fullscreen this many times (0 = no exits allowed)</p>
          </label>
          <label className="block space-y-2 text-sm">
            <span className="text-xs font-semibold text-slate-600">Max Tab Switch Count</span>
            <input
              type="number"
              {...register("settings.maxTabSwitchViolations", { valueAsNumber: true })}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition hover:border-slate-300 focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
              placeholder="e.g., 5"
            />
            <p className="text-xs text-slate-500">Allow student to switch tabs this many times (0 = no switches allowed)</p>
          </label>
        </div>
      </div>
    </div>
  );
};

