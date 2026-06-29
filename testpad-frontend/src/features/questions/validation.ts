/**
 * Questions Feature Validation Schemas
 */

import * as Yup from 'yup';

const stripHtml = (value: string) => value.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();

export const questionValidationSchema = Yup.object({
  title: Yup.string().min(5, "Title must be at least 5 characters").required("Title is required"),
  course: Yup.string().optional(),
  difficulty: Yup.string().oneOf(["EASY", "MEDIUM", "HARD"], "Invalid difficulty").required("Difficulty is required"),
  type: Yup.string().oneOf(["mcq", "single_word", "file_upload", "coding", "web"]).required("Question type is required"),
  marks: Yup.number().typeError("Marks must be a number").when("type", {
    is: (type: string) => type === "web" || type === "coding",
    then: (schema) => schema.optional(),
    otherwise: (schema) => schema.min(1, "Marks must be at least 1").required("Marks are required")
  }),
  content: Yup.string()
    .required("Question content is required")
    .test("contentNotEmpty", "Question content is required", (value) => {
      if (!value) return false;
      return stripHtml(value).length > 0;
    }),
  options: Yup.array()
    .of(
      Yup.object({
        label: Yup.string().required(),
        value: Yup.string()
          .required("Option text is required")
          .test("valueNotEmpty", "Option text cannot be empty", (value) => {
            if (!value) return false;
            return stripHtml(value).length > 0;
          }),
        isCorrect: Yup.boolean().required()
      })
    )
    .when("type", {
      is: "mcq",
      then: (schema) =>
        schema
          .min(2, "At least 2 options are required")
          .test("hasCorrect", "At least one correct option is required", (value) =>
            Array.isArray(value) ? value.some((opt) => opt.isCorrect) : false
          )
          .required(),
      otherwise: (schema) => schema.default([])
    }),
  correctAnswers: Yup.array()
    .when("type", {
      is: "single_word",
      then: (schema) => 
        schema
          .of(Yup.string().trim().required("Answer is required"))
          .min(1, "At least one correct answer is required")
          .required(),
      otherwise: (schema) => schema.default([])
    }),
  tags: Yup.array().of(Yup.string().trim().required("Tag cannot be empty")).ensure().default([]),
  keywords: Yup.array().of(Yup.string().trim().required("Keyword cannot be empty")).ensure().default([]),
  isPublic: Yup.boolean().required(),
  imageUrl: Yup.string().url().optional(),
  supportedLanguages: Yup.array()
    .of(Yup.string().oneOf(["c", "cpp", "java", "csharp", "javascript", "python", "sql"]))
    .when("type", {
      is: "coding",
      then: (schema) => schema
        .min(1, "At least one language must be selected")
        .required("At least one language must be selected for coding questions"),
      otherwise: (schema) => schema.optional()
    })
    .default([]),
  codeTemplates: Yup.array()
    .of(
      Yup.object({
        language: Yup.string().oneOf(["c", "cpp", "java", "csharp", "javascript", "python", "sql"]).required(),
        headCode: Yup.string().default(""),
        bodyCode: Yup.string().default(""),
        tailCode: Yup.string().default("")
      })
    )
    .when("type", {
      is: "coding",
      then: (schema) => schema.required("Code templates are required for coding questions"),
      otherwise: (schema) => schema.optional()
    })
    .default([]),
  webCodeTemplate: Yup.object()
    .when("type", {
      is: "web",
      then: (schema) => schema.shape({
        html: Yup.string().default(""),
        css: Yup.string().default(""),
        javascript: Yup.string().default("")
      }).required("Web code template is required for web questions").default({ html: "", css: "", javascript: "" }),
      otherwise: (schema) => schema.optional().default({ html: "", css: "", javascript: "" })
    })
    .default({ html: "", css: "", javascript: "" }),
  evaluators: Yup.array()
    .of(
      Yup.object({
        description: Yup.string().required("Evaluator description is required"),
        evaluatorCode: Yup.string().required("Evaluator code is required"),
        marks: Yup.number().min(0, "Marks must be at least 0").required("Marks are required")
      })
    )
    .when("type", {
      is: "web",
      then: (schema) => schema.min(1, "At least one evaluator is required for web questions").required("Evaluators are required for web questions"),
      otherwise: (schema) => schema.optional()
    })
    .default([]),
  solution: Yup.object().shape({
    code: Yup.string().default(""),
    explanation: Yup.string().default("")
  }).optional().default({ code: "", explanation: "" })
});

export type QuestionFormValues = Yup.InferType<typeof questionValidationSchema>;
