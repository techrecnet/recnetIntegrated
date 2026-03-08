/**
 * Questions Feature Validation Schemas
 */

import * as Yup from 'yup';

const stripHtml = (value: string) => value.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim();

export const questionValidationSchema = Yup.object({
  title: Yup.string().min(5, "Title must be at least 5 characters").required("Title is required"),
  course: Yup.string().optional(),
  difficulty: Yup.string().oneOf(["EASY", "MEDIUM", "HARD"], "Invalid difficulty").required("Difficulty is required"),
  type: Yup.string().oneOf(["mcq", "single_word", "file_upload"]).required("Question type is required"),
  marks: Yup.number().typeError("Marks must be a number").min(1, "Marks must be at least 1").required("Marks are required"),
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
  imageUrl: Yup.string().url().optional()
});

export type QuestionFormValues = Yup.InferType<typeof questionValidationSchema>;
