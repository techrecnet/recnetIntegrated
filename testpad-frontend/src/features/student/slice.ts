/**
 * Student Slice - Redux Toolkit
 */

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { IStudentState, IScheduledTest, IAttempt } from './types';

const initialState: IStudentState = {
  scheduledTests: [],
  attempts: [],
  isLoading: false,
  error: null,
};

export const studentSlice = createSlice({
  name: 'student',
  initialState,
  reducers: {
    setScheduledTests: (state, action: PayloadAction<IScheduledTest[]>) => {
      state.scheduledTests = action.payload;
      state.error = null;
    },
    setAttempts: (state, action: PayloadAction<IAttempt[]>) => {
      state.attempts = action.payload;
      state.error = null;
    },
    addAttempt: (state, action: PayloadAction<IAttempt>) => {
      state.attempts.unshift(action.payload);
    },
    updateAttempt: (state, action: PayloadAction<IAttempt>) => {
      const index = state.attempts.findIndex((a) => a.id === action.payload.id);
      if (index !== -1) {
        state.attempts[index] = action.payload;
      }
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string>) => {
      state.error = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
});

export const { setScheduledTests, setAttempts, addAttempt, updateAttempt, setLoading, setError, clearError } =
  studentSlice.actions;
export default studentSlice.reducer;
