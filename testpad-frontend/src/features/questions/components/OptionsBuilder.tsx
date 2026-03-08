import type { IQuestionOption } from "../types";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { QuestionRichEditor } from "./QuestionRichEditor";

interface OptionsBuilderProps {
  options: IQuestionOption[];
  onChange: (options: IQuestionOption[]) => void;
  allowMultiple: boolean;
  errors?: Array<{ value?: { message?: string } }>;
}

export const OptionsBuilder = ({ options, onChange, allowMultiple, errors }: OptionsBuilderProps) => {
  const handleUpdate = (index: number, key: keyof IQuestionOption, value: any) => {
    const updated = [...options];
    updated[index] = { ...updated[index], [key]: value };
    onChange(updated);
  };

  const toggleCorrect = (index: number) => {
    const updated = options.map((opt, idx) => {
      if (allowMultiple) {
        return idx === index ? { ...opt, isCorrect: !opt.isCorrect } : opt;
      }
      return { ...opt, isCorrect: idx === index };
    });
    onChange(updated);
  };

  const addOption = () => {
    onChange([
      ...options,
      {
        label: `Option ${String.fromCharCode(65 + options.length)}`,
        value: "",
        isCorrect: false
      }
    ]);
  };

  const removeOption = (index: number) => {
    onChange(options.filter((_, idx) => idx !== index));
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        {options.map((option, index) => (
          <div key={index} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 space-y-3">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">{option.label}</label>
                  <QuestionRichEditor
                    value={option.value}
                    onChange={(value) => handleUpdate(index, "value", value)}
                    placeholder="Enter option text (supports formatting and images)"
                    height="h-40"
                  />
                  {errors?.[index]?.value?.message && (
                    <p className="text-xs text-rose-600 mt-1">{errors[index]?.value?.message}</p>
                  )}
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type={allowMultiple ? "checkbox" : "radio"}
                    checked={option.isCorrect}
                    onChange={() => toggleCorrect(index)}
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200"
                  />
                  Mark as correct
                </label>
              </div>
              <Button
                variant="danger"
                onClick={() => removeOption(index)}
                type="button"
                className="h-9"
              >
                Remove
              </Button>
            </div>
          </div>
        ))}
      </div>
            <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-700">Options</h3>
        <Button variant="secondary" onClick={addOption} type="button">
          + Add Option
        </Button>
      </div>
    </div>
  );
};
