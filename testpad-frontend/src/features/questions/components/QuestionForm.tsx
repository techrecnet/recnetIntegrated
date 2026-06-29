import { useEffect, useMemo, useState } from "react";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import type { Resolver } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Button } from "../../../components/ui/Button";
import { Input } from "../../../components/ui/Input";
import { Select } from "../../../components/ui/Select";
import { MultiSelect } from "../../../components/ui/MultiSelect";
import { Modal } from "../../../components/ui/Modal";
import { CodeEditor } from "../../../components/ui/CodeEditor";
import { questionValidationSchema, type QuestionFormValues } from "../validation";
import { OptionsBuilder } from "./OptionsBuilder";
import { QuestionRichEditor } from "./QuestionRichEditor";
import { TagsInput } from "./TagsInput";
import { testsService, type CourseOption } from "../../tests/services/tests.service";
import type { IQuestion, IQuestionOption, ICodeTemplate, ProgrammingLanguage, IWebCodeTemplate, IEvaluator } from "../types";

export interface TestCaseValue {
  input: string;
  expectedOutput: string;
  marks: number;
  isHidden: boolean;
}

interface QuestionFormProps {
  question?: IQuestion | null;
  onSubmit: (data: QuestionFormValues & { correctAnswers: string[]; testCases?: TestCaseValue[]; evaluators?: IEvaluator[] }) => Promise<void>;
  onCancel: () => void;
}

const defaultOptions: IQuestionOption[] = [
  { label: "Option A", value: "", isCorrect: false },
  { label: "Option B", value: "", isCorrect: false }
];

const emptyTestCase = (): TestCaseValue => ({ input: "", expectedOutput: "", marks: 10, isHidden: false });

const areCodeTemplatesEqual = (a: ICodeTemplate[], b: ICodeTemplate[]) => {
  if (a.length !== b.length) return false;
  return a.every((template, index) => {
    const other = b[index];
    if (!other) return false;
    return (
      template.language === other.language
      && template.headCode === other.headCode
      && template.bodyCode === other.bodyCode
      && template.tailCode === other.tailCode
    );
  });
};

export const QuestionForm = ({ question, onSubmit, onCancel }: QuestionFormProps) => {
  const [allowMultiple, setAllowMultiple] = useState(false);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [testCases, setTestCases] = useState<TestCaseValue[]>([]);
  const [testCaseError, setTestCaseError] = useState("");
  const [tcModalOpen, setTcModalOpen] = useState(false);
  const [tcEditIndex, setTcEditIndex] = useState<number | null>(null);
  const [tcDraft, setTcDraft] = useState<TestCaseValue>(emptyTestCase());
  const [tcDraftError, setTcDraftError] = useState("");
  const [activeCodeTab, setActiveCodeTab] = useState<"head" | "body" | "tail">("head");
  const [activeWebTab, setActiveWebTab] = useState<"html" | "css" | "javascript">("html");
  const [selectedLanguage, setSelectedLanguage] = useState<ProgrammingLanguage | null>(null);
  const [evaluators, setEvaluators] = useState<IEvaluator[]>([]);
  const [evaluatorModalOpen, setEvaluatorModalOpen] = useState(false);
  const [evaluatorEditIndex, setEvaluatorEditIndex] = useState<number | null>(null);
  const [evaluatorDraft, setEvaluatorDraft] = useState<IEvaluator>({ description: "", evaluatorCode: "", marks: 10 });
  const [evaluatorDraftError, setEvaluatorDraftError] = useState("");

  const openAddModal = () => {
    setTcDraft(emptyTestCase());
    setTcEditIndex(null);
    setTcDraftError("");
    setTcModalOpen(true);
  };

  const openEditModal = (idx: number) => {
    setTcDraft({ ...testCases[idx] });
    setTcEditIndex(idx);
    setTcDraftError("");
    setTcModalOpen(true);
  };

  const saveTestCase = () => {
    if (!tcDraft.input.trim() || !tcDraft.expectedOutput.trim()) {
      setTcDraftError("Input and expected output are required.");
      return;
    }
    if (tcEditIndex !== null) {
      setTestCases((prev) => prev.map((t, i) => i === tcEditIndex ? tcDraft : t));
    } else {
      setTestCases((prev) => [...prev, tcDraft]);
    }
    setTcModalOpen(false);
    setTestCaseError("");
  };

  const openAddEvaluatorModal = () => {
    setEvaluatorDraft({ description: "", evaluatorCode: "", marks: 10 });
    setEvaluatorEditIndex(null);
    setEvaluatorDraftError("");
    setEvaluatorModalOpen(true);
  };

  const openEditEvaluatorModal = (idx: number) => {
    setEvaluatorDraft({ ...evaluators[idx] });
    setEvaluatorEditIndex(idx);
    setEvaluatorDraftError("");
    setEvaluatorModalOpen(true);
  };

  const saveEvaluator = () => {
    if (!evaluatorDraft.description.trim() || !evaluatorDraft.evaluatorCode.trim()) {
      setEvaluatorDraftError("Description and evaluator code are required.");
      return;
    }
    if (evaluatorEditIndex !== null) {
      setEvaluators((prev) => prev.map((e, i) => i === evaluatorEditIndex ? evaluatorDraft : e));
    } else {
      setEvaluators((prev) => [...prev, evaluatorDraft]);
    }
    setEvaluatorModalOpen(false);
    setEvaluatorDraftError("");
  };

  const deleteEvaluator = (idx: number) => {
    setEvaluators((prev) => prev.filter((_, i) => i !== idx));
  };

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
      imageUrl: "",
      supportedLanguages: [],
      codeTemplates: [],
      webCodeTemplate: { html: "", css: "", javascript: "" },
      evaluators: [],
      solution: { code: "", explanation: "" }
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
    const derivedSupportedLanguages =
      Array.isArray(question.supportedLanguages) && question.supportedLanguages.length > 0
        ? question.supportedLanguages
        : Array.isArray(question.codeTemplates)
          ? question.codeTemplates
              .map((template) => template.language)
              .filter((language): language is ProgrammingLanguage => Boolean(language))
          : [];

    console.log("[QuestionForm] incoming question for edit:", question);
    console.log("[QuestionForm] derivedSupportedLanguages:", derivedSupportedLanguages);
    console.log("[QuestionForm] incoming codeTemplates:", question.codeTemplates || []);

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
      imageUrl: question.imageUrl || "",
      supportedLanguages: derivedSupportedLanguages,
      codeTemplates: question.codeTemplates || [],
      webCodeTemplate: question.webCodeTemplate || { html: "", css: "", javascript: "" },
      evaluators: question.evaluators || [],
      solution: question.solution || { code: "", explanation: "" }
    });
    const correctCount = (question.options || []).filter((opt) => opt.isCorrect).length;
    if (question.type === "mcq") {
      setAllowMultiple(correctCount > 1);
    }
    if (question.type === "coding") {
      console.log("[QuestionForm] hydrating coding testCases:", question.testCases || []);
      setTestCases(
        (question.testCases || []).map((testCase) => ({
          input: testCase.input || "",
          expectedOutput: testCase.expectedOutput || "",
          marks: Number(testCase.marks || 0),
          isHidden: Boolean(testCase.isHidden)
        }))
      );
    } else {
      setTestCases([]);
    }
    // Load evaluators for web questions
    if (question.type === "web" && question.evaluators) {
      setEvaluators(question.evaluators);
    } else {
      setEvaluators([]);
    }
  }, [question, reset]);

  const questionType = watch("type");
  const supportedLanguages = (watch("supportedLanguages") || []) as ProgrammingLanguage[];
  const watchedCodeTemplates = (watch("codeTemplates") || []) as ICodeTemplate[];

  const effectiveSupportedLanguages = useMemo(() => {
    const merged = [...supportedLanguages];
    watchedCodeTemplates.forEach((template) => {
      if (template?.language && !merged.includes(template.language)) {
        merged.push(template.language);
      }
    });
    return merged;
  }, [supportedLanguages, watchedCodeTemplates]);

  useEffect(() => {
    setValue("evaluators", evaluators, { shouldValidate: true });
  }, [evaluators, setValue]);

  // Backfill supported languages from saved templates for older records.
  useEffect(() => {
    if (questionType !== "coding") return;
    if (supportedLanguages.length > 0) return;

    const templateLanguages = watchedCodeTemplates
      .map((template) => template?.language)
      .filter((language): language is ProgrammingLanguage => Boolean(language));

    if (templateLanguages.length > 0) {
      setValue("supportedLanguages", templateLanguages, { shouldValidate: false });
    }
  }, [questionType, supportedLanguages, watchedCodeTemplates, setValue]);

  // Auto calculate total marks for coding questions
  const totalMarks = useMemo(() => {
    return testCases.reduce((sum, tc) => sum + Number(tc.marks || 0), 0);
  }, [testCases]);

  useEffect(() => {
    if (questionType === "coding") {
      setValue("marks", totalMarks);
    }
  }, [questionType, totalMarks, setValue]);

  // Preview document for web questions
  const webCodeTemplate = watch("webCodeTemplate" as any) as IWebCodeTemplate;
  const previewDocument = useMemo(() => {
    const html = webCodeTemplate?.html || "";
    const css = webCodeTemplate?.css || "";
    const javascript = webCodeTemplate?.javascript || "";
    return `
<html>
<head>
<style>
${css}
</style>
</head>
<body>
${html}
<script>
${javascript}
</script>
</body>
</html>
`;
  }, [webCodeTemplate?.html, webCodeTemplate?.css, webCodeTemplate?.javascript]);

  // Initialize code templates when languages change
  useEffect(() => {
    if (questionType === "coding" && effectiveSupportedLanguages.length > 0) {
      const currentTemplates = watchedCodeTemplates;
      const newTemplates: ICodeTemplate[] = [];

      effectiveSupportedLanguages.forEach((lang: ProgrammingLanguage) => {
        const existingTemplate = currentTemplates.find(t => t.language === lang);
        if (existingTemplate) {
          newTemplates.push(existingTemplate);
        } else {
          newTemplates.push({
            language: lang,
            headCode: "",
            bodyCode: "",
            tailCode: ""
          });
        }
      });

      if (!areCodeTemplatesEqual(currentTemplates, newTemplates)) {
        setValue("codeTemplates", newTemplates, { shouldValidate: false });
      }
    }
  }, [effectiveSupportedLanguages, questionType, setValue, watchedCodeTemplates]);

  // Set default selected language
  useEffect(() => {
    if (effectiveSupportedLanguages.length > 0 && !selectedLanguage) {
      setSelectedLanguage(effectiveSupportedLanguages[0]);
    } else if (effectiveSupportedLanguages.length === 0) {
      setSelectedLanguage(null);
    } else if (selectedLanguage && !effectiveSupportedLanguages.includes(selectedLanguage)) {
      setSelectedLanguage(effectiveSupportedLanguages[0]);
    }
  }, [effectiveSupportedLanguages, selectedLanguage]);
  const options = watch("options") || defaultOptions;
  const correctCount = useMemo(() => options.filter((opt: IQuestionOption) => opt.isCorrect).length, [options]);
  const optionErrors = (errors.options as Array<{ value?: { message?: string } }>) || [];

  // Clear fields when switching question type to prevent cross-type validation errors
  useEffect(() => {
    if (questionType === "mcq" || questionType === "file_upload") {
      setValue("correctAnswers", [], { shouldValidate: false });
    } else if (questionType === "single_word") {
      const currentAnswers = watch("correctAnswers") || [];
      if (currentAnswers.length === 0) {
        setValue("correctAnswers", [""], { shouldValidate: false });
      }
    }
    // Clear options when switching away from MCQ so option validators don't fire
    if (questionType !== "mcq") {
      setValue("options", [], { shouldValidate: false });
    } else {
      // Restore default options when switching back to MCQ
      const current = watch("options") || [];
      if (current.length === 0) {
        setValue("options", defaultOptions, { shouldValidate: false });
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

    if (data.type === "coding") {
      const hasHidden = testCases.some((tc) => tc.isHidden && tc.input.trim() && tc.expectedOutput.trim());
      if (!hasHidden) {
        setTestCaseError("At least one hidden test case with input and expected output is required.");
        return;
      }
      setTestCaseError("");
    }

    if (data.type === "web") {
      if (evaluators.length === 0) {
        setEvaluatorDraftError("At least one evaluator is required for web questions.");
        return;
      }
      setEvaluatorDraftError("");
    }

    const submitPayload = {
      ...data,
      options: optionsPayload,
      correctAnswers,
      testCases,
      evaluators,
      ...(data.type === "coding"
        ? {
            supportedLanguages: effectiveSupportedLanguages,
            codeTemplates: watchedCodeTemplates
          }
        : {}),
      ...(data.type === "coding" ? { solution: data.solution } : {})
    };

    if (data.type === "coding") {
      console.log("[QuestionForm] submit coding payload:", {
        supportedLanguages: submitPayload.supportedLanguages,
        codeTemplates: submitPayload.codeTemplates,
        testCases: submitPayload.testCases
      });
    }

    await onSubmit(submitPayload);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit, (errors) => {
      console.log('❌ Validation failed! Errors:', errors);
    })} className="space-y-6">
      <div className="rounded-xl bg-white p-6 shadow-md space-y-4">
        <h3 className="text-sm font-semibold text-slate-700">Basic Info</h3>
        <Input label="Title" {...register("title")} error={errors.title?.message} />
        <div className="grid gap-4 md:grid-cols-4">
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
              { value: "file_upload", label: "File Upload" },
              { value: "coding", label: "Coding" },
              { value: "web", label: "Web" }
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
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Marks</label>
            {questionType === "web" ? (
              <div className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800">
                {evaluators.reduce((total, evaluator) => total + evaluator.marks, 0)}
              </div>
            ) : (
              <Input
                            
                type="number"
                {...register("marks", { valueAsNumber: true })}
                error={errors.marks?.message}
                disabled={questionType === "coding"}
              />
            )}
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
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
        </div>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input type="checkbox" {...register("isPublic")} className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-200" />
          Make question public
        </label>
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

      {questionType === "coding" ? (
        <div className="rounded-xl bg-white p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-700">Code Templates</h3>
            <div className="w-64">
              <Controller
                name="supportedLanguages"
                control={control}
                render={({ field }: { field: any }) => (
                  <MultiSelect
                    label="Supported Languages"
                    value={field.value || []}
                    onChange={(value) => field.onChange(value)}
                    options={[
                      { value: "c", label: "C" },
                      { value: "cpp", label: "C++" },
                      { value: "java", label: "Java" },
                      { value: "csharp", label: "C#" },
                      { value: "javascript", label: "JavaScript" },
                      { value: "python", label: "Python" },
                      { value: "sql", label: "SQL" }
                    ]}
                    placeholder="Select languages..."
                    error={errors.supportedLanguages?.message}
                  />
                )}
              />
            </div>
          </div>
          {effectiveSupportedLanguages.length > 0 && (
            <>
              <div className="flex gap-2 border-b border-slate-200">
                {effectiveSupportedLanguages.map((lang: ProgrammingLanguage) => (
                  <button
                    key={lang}
                    type="button"
                    onClick={() => setSelectedLanguage(lang)}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                      selectedLanguage === lang
                        ? "border-blue-600 text-blue-600"
                        : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {lang === "c" ? "C" :
                     lang === "cpp" ? "C++" :
                     lang === "csharp" ? "C#" :
                     lang.charAt(0).toUpperCase() + lang.slice(1)}
                  </button>
                ))}
              </div>

              {selectedLanguage && (
                <div className="flex gap-2 border-b border-slate-200">
                  <button
                    type="button"
                    onClick={() => setActiveCodeTab("head")}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                      activeCodeTab === "head"
                        ? "border-blue-600 text-blue-600"
                        : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Head Code
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCodeTab("body")}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                      activeCodeTab === "body"
                        ? "border-blue-600 text-blue-600"
                        : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Body Code
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveCodeTab("tail")}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                      activeCodeTab === "tail"
                        ? "border-blue-600 text-blue-600"
                        : "border-transparent text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Tail Code
                  </button>
                </div>
              )}
            </>
          )}

          <div className="space-y-2">
            {selectedLanguage && (
              <>
                {activeCodeTab === "head" && (
                  <div className="space-y-2 p-4 bg-green-50 rounded-lg border border-green-100">
                    <p className="text-xs text-slate-600">
                      <strong>Head Code:</strong> Supporting code that runs before the student's solution
                    </p>
                    <Controller
                      name={`codeTemplates.${effectiveSupportedLanguages.indexOf(selectedLanguage)}.headCode`}
                      control={control}
                      render={({ field }: { field: any }) => (
                        <CodeEditor
                          label={`Head Code (${selectedLanguage === "c" ? "C" :
                                           selectedLanguage === "cpp" ? "C++" :
                                           selectedLanguage === "csharp" ? "C#" :
                                           selectedLanguage.charAt(0).toUpperCase() + selectedLanguage.slice(1)})`}
                          value={field.value || ""}
                          onChange={field.onChange}
                          height="h-48"
                          language={selectedLanguage}
                        />
                      )}
                    />
                  </div>
                )}
                {activeCodeTab === "body" && (
                  <div className="space-y-2 p-4 bg-blue-50 rounded-lg border border-blue-100">
                    <p className="text-xs text-slate-600">
                      <strong>Body Code:</strong> This section is editable by student as starting template
                    </p>
                    <Controller
                      name={`codeTemplates.${effectiveSupportedLanguages.indexOf(selectedLanguage)}.bodyCode`}
                      control={control}
                      render={({ field }: { field: any }) => (
                        <CodeEditor
                          label={`Skeleton/Template Code (${selectedLanguage === "c" ? "C" :
                                                     selectedLanguage === "cpp" ? "C++" :
                                                     selectedLanguage === "csharp" ? "C#" :
                                                     selectedLanguage.charAt(0).toUpperCase() + selectedLanguage.slice(1)})`}
                          value={field.value || ""}
                          onChange={field.onChange}
                          height="h-48"
                          language={selectedLanguage}
                        />
                      )}
                    />
                  </div>
                )}
                {activeCodeTab === "tail" && (
                  <div className="space-y-2 p-4 bg-amber-50 rounded-lg border border-amber-100">
                    <p className="text-xs text-slate-600">
                      <strong>Tail Code:</strong> This code runs after student solution
                    </p>
                    <Controller
                      name={`codeTemplates.${effectiveSupportedLanguages.indexOf(selectedLanguage)}.tailCode`}
                      control={control}
                      render={({ field }: { field: any }) => (
                        <CodeEditor
                          label={`Tail Code (${selectedLanguage === "c" ? "C" :
                                           selectedLanguage === "cpp" ? "C++" :
                                           selectedLanguage === "csharp" ? "C#" :
                                           selectedLanguage.charAt(0).toUpperCase() + selectedLanguage.slice(1)})`}
                          value={field.value || ""}
                          onChange={field.onChange}
                          height="h-48"
                          language={selectedLanguage}
                        />
                      )}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      ) : null}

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

      {questionType === "coding" ? (
        <div className="rounded-xl bg-white p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-700">Test Cases</h3>
              <p className="text-xs text-slate-400 mt-0.5">{testCases.length} added · {testCases.filter(t => t.isHidden).length} hidden</p>
            </div>
            <Button type="button" variant="secondary" onClick={openAddModal}>
              + Add Test Case
            </Button>
          </div>

          {testCases.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 py-8 text-center">
              <p className="text-sm text-slate-400">No test cases yet. Click "+ Add Test Case" to get started.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 overflow-hidden">
              {testCases.map((tc, idx) => (
                <div key={idx} className="flex items-center gap-3 px-4 py-3 bg-white hover:bg-slate-50 transition-colors">
                  <span className="w-6 text-xs font-medium text-slate-400 shrink-0">#{idx + 1}</span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                      tc.isHidden
                        ? "bg-amber-100 text-amber-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {tc.isHidden ? "Hidden" : "Sample"}
                  </span>
                  <code className="flex-1 truncate text-xs text-slate-600 font-mono">
                    {tc.input ? tc.input.split("\n")[0] : <span className="text-slate-300 italic">no input</span>}
                  </code>
                  <span className="shrink-0 text-xs text-slate-400">{tc.marks} pts</span>
                  <button
                    type="button"
                    onClick={() => openEditModal(idx)}
                    className="shrink-0 rounded px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setTestCases((prev) => prev.filter((_, i) => i !== idx))}
                    className="shrink-0 rounded px-2 py-1 text-xs text-rose-500 hover:bg-rose-50 transition-colors"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}

          {testCaseError ? <p className="text-xs text-rose-600">{testCaseError}</p> : null}
        </div>
      ) : null}

      {questionType === "web" ? (
        <div className="rounded-xl bg-white p-6 shadow-md space-y-4">
          <h3 className="text-sm font-semibold text-slate-700">Web Code Template</h3>
          <div className="flex gap-6 h-[90vh]">
            {/* Left side - Code Editors */}
            <div className="flex-1 flex flex-col">
              <div className="flex gap-2 border-b border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveWebTab("html")}
                  className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                    activeWebTab === "html"
                      ? "border-blue-600 text-blue-600"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  HTML
                </button>
                <button
                  type="button"
                  onClick={() => setActiveWebTab("css")}
                  className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                    activeWebTab === "css"
                      ? "border-blue-600 text-blue-600"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  CSS
                </button>
                <button
                  type="button"
                  onClick={() => setActiveWebTab("javascript")}
                  className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                    activeWebTab === "javascript"
                      ? "border-blue-600 text-blue-600"
                      : "border-transparent text-slate-600 hover:text-slate-900"
                  }`}
                >
                  JavaScript
                </button>
              </div>

              <div className="flex-1 overflow-hidden pt-5">
                {activeWebTab === "html" && (
                  <Controller
                    name={"webCodeTemplate.html" as any}
                    control={control}
                    render={({ field }: { field: any }) => (
                      <CodeEditor                        
                        value={field.value || ""}
                        onChange={field.onChange}
                        height="h-80"
                        language="html"
                      />
                    )}
                  />
                )}
                {activeWebTab === "css" && (
                  <Controller
                    name={"webCodeTemplate.css" as any}
                    control={control}
                    render={({ field }: { field: any }) => (
                      <CodeEditor                        
                        value={field.value || ""}
                        onChange={field.onChange}
                        height="h-80"
                        language="css"
                      />
                    )}
                  />
                )}
                {activeWebTab === "javascript" && (
                  <Controller
                    name={"webCodeTemplate.javascript" as any}
                    control={control}
                    render={({ field }: { field: any }) => (
                      <CodeEditor                       
                        value={field.value || ""}
                        onChange={field.onChange}
                        height="h-80"
                        language="javascript"
                      />
                    )}
                  />
                )}
              </div>
            </div>

            {/* Right side - Live Preview */}
            <div className="flex-1 flex flex-col space-y-2">
              <label className="text-xs font-medium text-slate-600">Live Preview</label>
              <iframe
                srcDoc={previewDocument}
                sandbox="allow-scripts"
                className="flex-1 border border-slate-300 rounded-lg overflow-auto"
              />
            </div>
          </div>
        </div>
      ) : null}

      {questionType === "web" ? (
        <div className="rounded-xl bg-white p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-700">Evaluators</h3>
              <p className="text-xs text-slate-400 mt-0.5">{evaluators.length} added · {evaluators.reduce((total, e) => total + e.marks, 0)} total marks</p>
            </div>
            <Button type="button" variant="secondary" onClick={openAddEvaluatorModal}>
              + Add Evaluator
            </Button>
          </div>

          {evaluators.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 py-8 text-center">
              <p className="text-sm text-slate-400">No evaluators yet. Click "+ Add Evaluator" to get started.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 rounded-lg border border-slate-200 overflow-hidden">
              {evaluators.map((evaluator, idx) => (
                <div key={idx} className="flex items-center gap-3 px-4 py-3 bg-white hover:bg-slate-50 transition-colors">
                  <span className="w-6 text-xs font-medium text-slate-400 shrink-0">#{idx + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{evaluator.description}</p>
                    <p className="text-xs text-slate-500 truncate">{evaluator.evaluatorCode.substring(0, 50)}...</p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400">{evaluator.marks} pts</span>
                  <button
                    type="button"
                    onClick={() => openEditEvaluatorModal(idx)}
                    className="shrink-0 rounded px-2 py-1 text-xs text-blue-600 hover:bg-blue-50 transition-colors"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteEvaluator(idx)}
                    className="shrink-0 rounded px-2 py-1 text-xs text-rose-500 hover:bg-rose-50 transition-colors"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {questionType === "coding" && (
        <div className="rounded-xl bg-white p-6 shadow-md space-y-4">
          <h3 className="text-sm font-semibold text-slate-700">Solution (Internal Reference)</h3>
          <Controller
            name="solution.code"
            control={control}
            render={({ field }: { field: any }) => (
              <CodeEditor
                label="Reference Solution"
                value={field.value || ""}
                onChange={field.onChange}
                height="h-48"
                language={selectedLanguage || undefined}
              />
            )}
          />
          <Controller
            name="solution.explanation"
            control={control}
            render={({ field }: { field: any }) => (
              <div className="space-y-1">
                <label className="text-xs font-medium text-slate-600">Explanation</label>
                <textarea
                  rows={4}
                  placeholder="Explain the solution approach..."
                  value={field.value || ""}
                  onChange={(e) => field.onChange(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 resize-none"
                />
              </div>
            )}
          />
        </div>
      )}

      {/* Test Case Modal */}
      <Modal
        isOpen={tcModalOpen}
        title={tcEditIndex !== null ? `Edit Test Case #${tcEditIndex + 1}` : "Add Test Case"}
        onClose={() => setTcModalOpen(false)}
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Input</label>
            <textarea
              rows={4}
              placeholder="Enter input..."
              value={tcDraft.input}
              onChange={(e) => setTcDraft((d) => ({ ...d, input: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 resize-none"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Expected Output</label>
            <textarea
              rows={4}
              placeholder="Enter expected output..."
              value={tcDraft.expectedOutput}
              onChange={(e) => setTcDraft((d) => ({ ...d, expectedOutput: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 resize-none"
            />
          </div>
          <div className="flex items-center gap-4">
            <div className="w-28 space-y-1">
              <label className="text-xs font-medium text-slate-600">Marks</label>
              <input
                type="number"
                min={0}
                value={tcDraft.marks}
                onChange={(e) => setTcDraft((d) => ({ ...d, marks: Number(e.target.value) }))}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              />
            </div>
            <label className="flex items-center gap-2 cursor-pointer select-none pt-5">
              <input
                type="checkbox"
                checked={tcDraft.isHidden}
                onChange={(e) => setTcDraft((d) => ({ ...d, isHidden: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 accent-amber-500"
              />
              <span className="text-sm font-medium text-slate-700">Hidden</span>
              <span className="text-xs text-slate-400">(not visible to students)</span>
            </label>
          </div>
          {tcDraftError ? <p className="text-xs text-rose-600">{tcDraftError}</p> : null}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setTcModalOpen(false)}>Cancel</Button>
            <Button type="button" onClick={saveTestCase}>{tcEditIndex !== null ? "Save Changes" : "Add Test Case"}</Button>
          </div>
        </div>
      </Modal>

      {/* Evaluator Modal */}
      <Modal
        isOpen={evaluatorModalOpen}
        title={evaluatorEditIndex !== null ? `Edit Evaluator #${evaluatorEditIndex + 1}` : "Add Evaluator"}
        onClose={() => setEvaluatorModalOpen(false)}
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Description</label>
            <input
              type="text"
              placeholder="Brief description of what this evaluator checks..."
              value={evaluatorDraft.description}
              onChange={(e) => setEvaluatorDraft((d) => ({ ...d, description: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-slate-600">Evaluator Code</label>
            <textarea
              rows={6}
              placeholder="Enter JavaScript code that evaluates the submission and returns true/false..."
              value={evaluatorDraft.evaluatorCode}
              onChange={(e) => setEvaluatorDraft((d) => ({ ...d, evaluatorCode: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-mono text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 resize-none"
            />
          </div>
          <div className="w-28 space-y-1">
            <label className="text-xs font-medium text-slate-600">Marks</label>
            <input
              type="number"
              min={0}
              value={evaluatorDraft.marks}
              onChange={(e) => setEvaluatorDraft((d) => ({ ...d, marks: Number(e.target.value) }))}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>
          {evaluatorDraftError ? <p className="text-xs text-rose-600">{evaluatorDraftError}</p> : null}
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEvaluatorModalOpen(false)}>Cancel</Button>
            <Button type="button" onClick={saveEvaluator}>{evaluatorEditIndex !== null ? "Save Changes" : "Add Evaluator"}</Button>
          </div>
        </div>
      </Modal>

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
