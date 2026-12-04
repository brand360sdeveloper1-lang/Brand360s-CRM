"use client";

import React, { createContext, useContext } from "react";

export interface CrmUserProfile {
  id?: string;
  role?: string | null;
  full_name?: string | null;
  email?: string | null;
}

const UserProfileContext = createContext<CrmUserProfile | null>(null);

export function UserProfileProvider({
  profile,
  children,
}: {
  profile: CrmUserProfile | null;
  children: React.ReactNode;
}) {
  return (
    <UserProfileContext.Provider value={profile}>
      {children}
    </UserProfileContext.Provider>
  );
}

export function useUserProfile() {
  return useContext(UserProfileContext);
}

