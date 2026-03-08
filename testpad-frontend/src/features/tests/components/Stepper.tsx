interface StepperProps {
  steps: string[];
  currentStep: number;
  onStepClick?: (step: number) => void;
}

export const Stepper = ({ steps, currentStep, onStepClick }: StepperProps) => {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 shadow-md">
      {steps.map((step, index) => {
        const stepNumber = index + 1;
        const isActive = stepNumber === currentStep;
        const isCompleted = stepNumber < currentStep;

        return (
          <button
            key={step}
            type="button"
            onClick={() => onStepClick?.(stepNumber)}
            className={`flex items-center gap-3 ${onStepClick ? "cursor-pointer" : "cursor-default"}`}
            aria-current={isActive ? "step" : undefined}
          >
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold ${
                isActive
                  ? "bg-blue-600 text-white"
                  : isCompleted
                    ? "bg-green-100 text-green-700"
                    : "bg-slate-100 text-slate-500"
              }`}
            >
              {stepNumber}
            </div>
            <div className={`text-sm font-semibold ${isActive ? "text-slate-900" : "text-slate-500"}`}>
              {step}
            </div>
            {index < steps.length - 1 ? <span className="text-slate-300">→</span> : null}
          </button>
        );
      })}
    </div>
  );
};
