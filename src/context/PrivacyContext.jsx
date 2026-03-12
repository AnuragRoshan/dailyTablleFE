import { createContext, useContext, useState } from "react";

const PrivacyContext = createContext(null);

export function PrivacyProvider({ children }) {
  const [isPrivate, setIsPrivate] = useState(false);

  /** Mask a numeric / currency string when privacy mode is on */
  const mask = (value) => (isPrivate ? "₹ •••" : value);
  /** Mask a plain number (no currency prefix) */
  const maskNum = (value) => (isPrivate ? "•••" : value);

  return (
    <PrivacyContext.Provider
      value={{
        isPrivate,
        toggle: () => setIsPrivate((p) => !p),
        mask,
        maskNum,
      }}
    >
      {children}
    </PrivacyContext.Provider>
  );
}

export const usePrivacy = () => useContext(PrivacyContext);
