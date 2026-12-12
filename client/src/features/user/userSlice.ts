import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import { Profile } from "../../types";

type User = { name: string | null; email: string; photoURL: string | null };

export interface UserState {
  // "checking" until Firebase reports whether someone is signed in.
  status: "checking" | "in" | "out";
  user: User | null;
  profile: Profile | null;
}

const initialState: UserState = { status: "checking", user: null, profile: null };

export const userSlice = createSlice({
  name: "user",
  initialState,
  reducers: {
    loggedIn: (state, action: PayloadAction<User>) => {
      state.status = "in";
      state.user = action.payload;
    },
    loggedOut: () => ({ ...initialState, status: "out" as const }),
    setProfile: (state, action: PayloadAction<Profile>) => {
      if (state.user) state.profile = action.payload;
    },
  },
});

export const { loggedIn, loggedOut, setProfile } = userSlice.actions;
export default userSlice.reducer;
