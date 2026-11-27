"use client";

import { useSyncExternalStore } from "react";
import type { CarId } from "./fleet";

type BookingState = {
  car: CarId;
  dur: string;
  del: string;
  addons: string[];
  open: boolean;
};

let state: BookingState = { car: "aventador", dur: "1d", del: "hotel", addons: [], open: false };
const listeners = new Set<() => void>();

export const setBooking = (patch: Partial<BookingState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const useBooking = () => useSyncExternalStore(subscribe, () => state, () => state);

export const openBooking = (car: CarId, patch: Partial<BookingState> = {}) =>
  setBooking({ ...patch, car, open: true });
