import { UserProfile } from "@/types/user";

export interface SessionState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  token?: string;
}

export const initialSessionState: SessionState = {
  user: null,
  isAuthenticated: false,
};
