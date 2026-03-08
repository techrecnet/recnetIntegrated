/**
 * Questions Slice - Redux Toolkit
 */

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { IQuestionsState, IQuestion, IQuestionFilters } from './types';

const initialState: IQuestionsState = {
  questions: [],
  total: 0,
  currentPage: 1,
  pageSize: 10,
  isLoading: false,
  error: null,
  filters: {},
};

export const questionsSlice = createSlice({
  name: 'questions',
  initialState,
  reducers: {
    setQuestions: (state, action: PayloadAction<{ questions: IQuestion[]; total: number }>) => {
      state.questions = action.payload.questions;
      state.total = action.payload.total;
      state.error = null;
    },
    addQuestion: (state, action: PayloadAction<IQuestion>) => {
      state.questions.unshift(action.payload);
      state.total += 1;
    },
    updateQuestion: (state, action: PayloadAction<IQuestion>) => {
      const index = state.questions.findIndex((q) => q.id === action.payload.id);
      if (index !== -1) {
        state.questions[index] = action.payload;
      }
    },
    deleteQuestion: (state, action: PayloadAction<string>) => {
      state.questions = state.questions.filter((q) => q.id !== action.payload);
      state.total -= 1;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
    },
    setPage: (state, action: PayloadAction<number>) => {
      state.currentPage = action.payload;
    },
    setPageSize: (state, action: PayloadAction<number>) => {
      state.pageSize = action.payload;
      state.currentPage = 1;
    },
    setFilters: (state, action: PayloadAction<IQuestionFilters>) => {
      state.filters = action.payload;
      state.currentPage = 1;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
});

export const {
  setQuestions,
  addQuestion,
  updateQuestion,
  deleteQuestion,
  setLoading,
  setError,
  setPage,
  setPageSize,
  setFilters,
  clearError
} = questionsSlice.actions;
export default questionsSlice.reducer;
