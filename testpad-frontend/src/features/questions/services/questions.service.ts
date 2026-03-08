import { gql } from "@apollo/client";
import { apolloClient } from "../../../app/apollo";
import type { IQuestion, IQuestionFormData } from "../types";

export const GET_QUESTIONS = gql`
  query GetQuestions($page: Int, $limit: Int, $difficulty: QuestionDifficulty, $tags: [String!]) {
    questions(page: $page, limit: $limit, difficulty: $difficulty, tags: $tags) {
      id
      title
      description
      type
      content
      options {
        id
        label
        value
        isCorrect
        explanation
      }
      correctAnswers
      marks
      negativeMarks
      difficulty
      tags
      course
      keywords
      imageUrl
      isPublic
      version
      statistics {
        attempts
        correctAttempts
        successRate
      }
      createdAt
      updatedAt
    }
  }
`;

export const SEARCH_QUESTIONS = gql`
  query SearchQuestions($query: String!) {
    searchQuestions(query: $query) {
      id
      title
      description
      type
      content
      options {
        id
        label
        value
        isCorrect
        explanation
      }
      correctAnswers
      marks
      negativeMarks
      difficulty
      tags
      course
      keywords
      imageUrl
      isPublic
      version
      statistics {
        attempts
        correctAttempts
        successRate
      }
      createdAt
      updatedAt
    }
  }
`;

export const GET_QUESTION_BY_ID = gql`
  query GetQuestionById($id: ID!) {
    question(id: $id) {
      id
      title
      description
      type
      content
      options {
        id
        label
        value
        isCorrect
        explanation
      }
      correctAnswers
      marks
      negativeMarks
      difficulty
      tags
      course
      keywords
      imageUrl
      isPublic
      version
      statistics {
        attempts
        correctAttempts
        successRate
      }
      createdAt
      updatedAt
    }
  }
`;

export const CREATE_QUESTION = gql`
  mutation CreateQuestion(
    $title: String!
    $content: String!
    $type: String
    $difficulty: QuestionDifficulty!
    $marks: Int!
    $options: JSON!
    $correctAnswers: [String!]
    $tags: [String!]
    $course: String
    $isPublic: Boolean
    $keywords: [String!]
    $imageUrl: String
  ) {
    createQuestion(
      title: $title
      content: $content
      type: $type
      difficulty: $difficulty
      marks: $marks
      options: $options
      correctAnswers: $correctAnswers
      tags: $tags
      course: $course
      isPublic: $isPublic
      keywords: $keywords
      imageUrl: $imageUrl
    ) {
      id
      title
      description
      type
      content
      options {
        id
        label
        value
        isCorrect
        explanation
      }
      correctAnswers
      marks
      difficulty
      tags
      course
      isPublic
      version
      createdAt
      updatedAt
    }
  }
`;

export const UPDATE_QUESTION = gql`
  mutation UpdateQuestion(
    $id: ID!
    $title: String
    $content: String
    $type: String
    $marks: Int
    $difficulty: QuestionDifficulty
    $options: JSON
    $correctAnswers: [String!]
    $tags: [String!]
    $course: String
    $isPublic: Boolean
    $keywords: [String!]
    $imageUrl: String
  ) {
    updateQuestion(
      id: $id
      title: $title
      content: $content
      type: $type
      marks: $marks
      difficulty: $difficulty
      options: $options
      correctAnswers: $correctAnswers
      tags: $tags
      course: $course
      isPublic: $isPublic
      keywords: $keywords
      imageUrl: $imageUrl
    ) {
      id
      title
      description
      type
      content
      options {
        id
        label
        value
        isCorrect
        explanation
      }
      correctAnswers
      marks
      difficulty
      tags
      course
      isPublic
      version
      createdAt
      updatedAt
    }
  }
`;

export const CLONE_QUESTION = gql`
  mutation CloneQuestion($id: ID!) {
    cloneQuestion(id: $id) {
      id
      title
      description
      type
      content
      options {
        id
        label
        value
        isCorrect
        explanation
      }
      correctAnswers
      marks
      difficulty
      tags
      course
      isPublic
      version
      createdAt
      updatedAt
    }
  }
`;

export const DELETE_QUESTION = gql`
  mutation DeleteQuestion($id: ID!) {
    deleteQuestion(id: $id)
  }
`;

export const BULK_IMPORT_QUESTIONS = gql`
  mutation BulkImportQuestions($questions: [JSON!]!) {
    bulkImportQuestions(questions: $questions)
  }
`;

export const questionsService = {
  async getQuestions(filters: { page?: number; limit?: number; difficulty?: string; tags?: string[] }) {
    const { data } = await apolloClient.query({
      query: GET_QUESTIONS,
      variables: {
        page: filters.page,
        limit: filters.limit,
        difficulty: filters.difficulty,
        tags: filters.tags
      },
      fetchPolicy: "network-only"
    });
    return data.questions as IQuestion[];
  },

  async searchQuestions(query: string) {
    const { data } = await apolloClient.query({
      query: SEARCH_QUESTIONS,
      variables: { query },
      fetchPolicy: "network-only"
    });
    return data.searchQuestions as IQuestion[];
  },

  async getQuestionById(id: string) {
    const { data } = await apolloClient.query({
      query: GET_QUESTION_BY_ID,
      variables: { id },
      fetchPolicy: "network-only"
    });
    return data.question as IQuestion;
  },

  async createQuestion(input: IQuestionFormData) {
    console.log("createQuestion called with input:", input);
    const variables = {
      title: input.title,
      content: input.content,
      type: input.type,
      difficulty: input.difficulty,
      marks: input.marks,
      options: input.options,
      correctAnswers: input.correctAnswers || [],
      tags: input.tags,
      course: input.course || null,
      isPublic: input.isPublic,
      keywords: input.keywords || [],
      imageUrl: input.imageUrl || null
    };
    console.log("createQuestion variables:", variables);
    const { data } = await apolloClient.mutate({
      mutation: CREATE_QUESTION,
      variables
    });
    console.log("createQuestion response:", data);
    return data.createQuestion as IQuestion;
  },

  async updateQuestion(id: string, input: Partial<IQuestionFormData>) {
    const { data } = await apolloClient.mutate({
      mutation: UPDATE_QUESTION,
      variables: {
        id,
        title: input.title,
        content: input.content,
        type: input.type,
        marks: input.marks,
        difficulty: input.difficulty,
        options: input.options,
        correctAnswers: input.correctAnswers || [],
        tags: input.tags,
        course: input.course || null,
        isPublic: typeof input.isPublic === "boolean" ? input.isPublic : null,
        keywords: input.keywords || [],
        imageUrl: input.imageUrl || null
      }
    });
    return data.updateQuestion as IQuestion;
  },

  async cloneQuestion(id: string) {
    const { data } = await apolloClient.mutate({
      mutation: CLONE_QUESTION,
      variables: { id }
    });
    return data.cloneQuestion as IQuestion;
  },

  async deleteQuestion(id: string) {
    const { data } = await apolloClient.mutate({
      mutation: DELETE_QUESTION,
      variables: { id }
    });
    return data.deleteQuestion as boolean;
  },

  async bulkImport(questions: any[]) {
    const { data } = await apolloClient.mutate({
      mutation: BULK_IMPORT_QUESTIONS,
      variables: { questions }
    });
    return data.bulkImportQuestions as boolean;
  }
};
