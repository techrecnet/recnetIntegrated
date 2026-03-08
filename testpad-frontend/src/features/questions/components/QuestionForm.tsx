import { useEffect, useMemo, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import type { Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import { questionValidationSchema, type QuestionFormValues } from "../validation";
import { OptionsBuilder } from "./OptionsBuilder";
import { QuestionRichEditor } from "./QuestionRichEditor";
import { TagsInput } from "./TagsInput";
import { testsService, type CourseOption } from "../../tests/services/tests.service";
import type { IQuestion, IQuestionOption } from "../types";

interface QuestionFormProps {
  question?: IQuestion | null;
  onSubmit: (data: QuestionFormValues & { correctAnswers: string[] }) => Promise<void>;
  onCancel: () => void;
}

const defaultOptions: IQuestionOption[] = [
  { label: "Option A", value: "", isCorrect: false },
  { label: "Option B", value: "", isCorrect: false }
];

export const QuestionForm = ({ question, onSubmit, onCancel }: QuestionFormProps) => {
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    reset,
    watch,
    setValue,
    trigger,
    control
  } = useForm<QuestionFormValues>({
    resolver: yupResolver(questionValidationSchema) as Resolver<QuestionFormValues>,
    mode: "onSubmit",
    reValidateMode: "onChange",
    shouldUnregister: false,
    defaultValues: {
      title: "",
      course: "",
      difficulty: "EASY",
      type: "mcq",
      marks: 1,
      content: "",
      options: defaultOptions,
      correctAnswers: [],
      tags: [],
      keywords: [],
      isPublic: true,
      imageUrl: ""
    }
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "correctAnswers" as any
  });

  useEffect(() => {
    testsService.listCourses().then(setCourses);
  }, []);

  useEffect(() => {
    if (!question) return;
    reset({
      title: question.title,
      course: question.course || "",
      difficulty: question.difficulty,
      type: (question.type as QuestionFormValues["type"]) || "mcq",
      marks: question.marks,
      content: question.content,
      options: question.options || defaultOptions,
      correctAnswers: question.correctAnswers && question.correctAnswers.length
        ? question.correctAnswers
        : [],
      tags: question.tags || [],
      keywords: question.keywords || [],
      isPublic: question.isPublic,
      imageUrl: question.imageUrl || ""
    });
    const correctCount = (question.options || []).filter((opt) => opt.isCorrect).length;
    if (question.type === "mcq") {
      setAllowMultiple(correctCount > 1);
    }
  }, [question, reset]);

  const questionType = watch("type");
  const options = watch("options") || defaultOptions;
  const correctCount = useMemo(() => options.filter((opt: IQuestionOption) => opt.isCorrect).length, [options]);
  const optionErrors = (errors.options as Array<{ value?: { message?: string } }>) || [];

  // Clear correctAnswers field when switching to MCQ to prevent validation errors
  useEffect(() => {
    if (questionType === "mcq" || questionType === "file_upload") {
      setValue("correctAnswers", [], { shouldValidate: false });
    } else if (questionType === "single_word") {
      const currentAnswers = watch("correctAnswers") || [];
      if (currentAnswers.length === 0) {
        setValue("correctAnswers", [""], { shouldValidate: false });
      }
    }
  }, [questionType, setValue, watch]);

  useEffect(() => {
    if (questionType !== "mcq") return;
    if (!allowMultiple && correctCount > 1) {
      const firstCorrectIndex = options.findIndex((opt: IQuestionOption) => opt.isCorrect);
      const normalized = options.map((opt: IQuestionOption, idx: number) => ({
        ...opt,
        isCorrect: idx === firstCorrectIndex
      }));
      setValue("options", normalized, { shouldValidate: true });
    }
  }, [allowMultiple, correctCount, options, questionType, setValue]);

  const handleFormSubmit = async (data: QuestionFormValues) => {
    console.log('✅ Validation passed! Form data:', data);
    let correctAnswers: string[] = [];
    let optionsPayload = data.options || [];

    if (data.type === "mcq") {
      correctAnswers = (data.options || [])
        .filter((option) => option.isCorrect)
        .map((option) => option.value)
        .filter(Boolean);
    } else if (data.type === "single_word") {
      correctAnswers = (data.correctAnswers || []).map((value) => value.trim()).filter(Boolean);
      optionsPayload = [];
    } else {
      optionsPayload = [];
      correctAnswers = [];
    }
    console.log(data)

    await onSubmit({ ...data, options: optionsPayload, correctAnswers });
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit, (errors) => {
      console.log('❌ Validation failed! Errors:', errors);
    })} className="space-y-6">
      <div className="rounded-xl bg-white p-6 shadow-md space-y-4">
        <h3 className="text-sm font-semibold text-slate-700">Basic Info</h3>
        <Input label="Title" {...register("title")} error={errors.title?.message} />
        <div className="grid gap-4 md:grid-cols-3">
          <Select
            label="Course"
            placeholder="Select a course"
            {...register("course")}
            error={errors.course?.message}
          >
            {courses.map((course) => (
              <option key={course.id} value={course.title}>
                {course.title}
              </option>
            ))}
          </Select>
          <Select
            label="Question Type"
            {...register("type")}
            error={errors.type?.message}
            options={[
              { value: "mcq", label: "MCQ" },
              { value: "single_word", label: "Single Word" },
              { value: "file_upload", label: "File Upload" }
            ]}
          />
          <Select
            label="Difficulty"
            {...register("difficulty")}
            options={[
              { value: "EASY", label: "Easy" },
              { value: "MEDIUM", label: "Medium" },
              { value: "HARD", label: "Hard" }
            ]}
          />
          <Input
            label="Marks"
            type="number"
            {...register("marks", { valueAsNumber: true })}
            error={errors.marks?.message}
          />
        </div>
      </div>

      <div className="rounded-xl bg-white p-6 shadow-md space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-700">Question Statement</h3>
        </div>
        <Controller
          name="content"
          control={control}
          render={({ field }: { field: any }) => (
            <QuestionRichEditor
              value={field.value || ""}
              onChange={(value) => field.onChange(value)}
              placeholder="Write the question here..."
            />
          )}
        />
        {errors.content?.message ? <p className="text-xs text-rose-600">{errors.content.message}</p> : null}
      </div>

      {questionType === "mcq" ? (
        <div className="rounded-xl bg-white p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700">Options</h3>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input
                type="checkbox"
                checked={allowMultiple}
                onChange={(e) => setAllowMultiple(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200"
              />
              Allow multiple correct answers
            </label>
          </div>
          <OptionsBuilder
            options={options}
            onChange={(updated) => setValue("options", updated, { shouldValidate: true })}
            allowMultiple={allowMultiple}
            errors={optionErrors}
          />
          {errors.options?.message ? (
            <p className="text-xs text-rose-600">{errors.options.message as string}</p>
          ) : null}
        </div>
      ) : null}

      {questionType === "single_word" ? (
        <div className="rounded-xl bg-white p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700">Correct Answers</h3>
            <Button
              type="button"
              variant="secondary"
              onClick={() => append("" as any)}
            >
              Add answer
            </Button>
          </div>
          <div className="space-y-3">
            {fields.map((field: any, index: number) => (
              <div key={field.id} className="flex items-center gap-3">
                <Input
                  label={`Answer ${index + 1}`}
                  {...register(`correctAnswers.${index}` as const)}
                  error={errors.correctAnswers?.[index]?.message as string | undefined}
                />
                <Button
                  type="button"
                  variant="danger"
                  onClick={async () => {
                    remove(index);
                    // Trigger validation after removing field to ensure form state is updated
                    setTimeout(() => trigger("correctAnswers"), 0);
                  }}
                  disabled={fields.length === 1}
                >
                  Remove
                </Button>
              </div>
            ))}
          </div>
          {errors.correctAnswers?.message ? (
            <p className="text-xs text-rose-600">{errors.correctAnswers.message as string}</p>
          ) : null}
        </div>
      ) : null}

      {questionType === "file_upload" ? (
        <div className="rounded-xl bg-white p-6 shadow-md space-y-2">
          <h3 className="text-sm font-semibold text-slate-700">File Upload</h3>
          <p className="text-sm text-slate-500">
            Students will upload a file as their answer. No options or correct answers are required.
          </p>
        </div>
      ) : null}

      <div className="rounded-xl bg-white p-6 shadow-md space-y-4">
        <h3 className="text-sm font-semibold text-slate-700">Extras</h3>
        <Controller
          name="tags"
          control={control}
          render={({ field }: { field: any }) => (
            <TagsInput
              label="Tags"
              placeholder="Type and press enter"
              value={field.value || []}
              onChange={(tags) => field.onChange(tags)}
              error={errors.tags?.message as string | undefined}
            />
          )}
        />
        <Controller
          name="keywords"
          control={control}
          render={({ field }: { field: any }) => (
            <TagsInput
              label="Keywords"
              placeholder="Add keywords"
              value={field.value || []}
              onChange={(keywords) => field.onChange(keywords)}
              error={errors.keywords?.message as string | undefined}
            />
          )}
        />
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" {...register("isPublic")} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200" />
          Make question public
        </label>
      </div>

      <div className="flex justify-end gap-3">
        <Button variant="secondary" type="button" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" isLoading={isSubmitting}>
          Save Question
        </Button>
      </div>
    </form>
  );
};
