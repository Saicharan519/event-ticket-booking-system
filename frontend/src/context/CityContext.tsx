import { createContext, useContext, useState, type ReactNode } from 'react';

const CITY_STORAGE_KEY = 'eventpass_city';

interface CityContextValue {
  selectedCity: string;
  setSelectedCity: (city: string) => void;
}

const CityContext = createContext<CityContextValue | null>(null);

export function CityProvider({ children }: { children: ReactNode }) {
  const [selectedCity, setCityState] = useState<string>(
    () => localStorage.getItem(CITY_STORAGE_KEY) ?? ''
  );

  const setSelectedCity = (city: string) => {
    setCityState(city);
    if (city) {
      localStorage.setItem(CITY_STORAGE_KEY, city);
    } else {
      localStorage.removeItem(CITY_STORAGE_KEY);
    }
  };

  return (
    <CityContext.Provider value={{ selectedCity, setSelectedCity }}>
      {children}
    </CityContext.Provider>
  );
}

export function useCity(): CityContextValue {
  const ctx = useContext(CityContext);
  if (!ctx) {
    return { selectedCity: '', setSelectedCity: () => {} };
  }
  return ctx;
}
