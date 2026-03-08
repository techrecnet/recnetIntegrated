/**
 * Custom React Hooks
 */

import { useDispatch, useSelector } from "react-redux";
import { RootState, AppDispatch } from "./store";

// Use throughout app instead of plain `useDispatch` and `useSelector`
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector = <T,>(selector: (state: RootState) => T): T =>
  useSelector(selector);

// Auth hooks
export const useAuth = () => useAppSelector((state) => state.auth);
export const useAuthUser = () => useAppSelector((state) => state.auth.user);
