/**
 * Reports Slice - Redux Toolkit
 */

import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { IReportsState, IReport, IReportFilters } from './types';

const initialState: IReportsState = {
  reports: [],
  total: 0,
  currentPage: 1,
  pageSize: 20,
  isLoading: false,
  error: null,
  filters: {},
};

export const reportsSlice = createSlice({
  name: 'reports',
  initialState,
  reducers: {
    setReports: (state, action: PayloadAction<{ reports: IReport[]; total: number }>) => {
      state.reports = action.payload.reports;
      state.total = action.payload.total;
      state.error = null;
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
    setFilters: (state, action: PayloadAction<IReportFilters>) => {
      state.filters = action.payload;
      state.currentPage = 1;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
});

export const { setReports, setLoading, setError, setPage, setFilters, clearError } = reportsSlice.actions;
export default reportsSlice.reducer;
