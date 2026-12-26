export type LikeState = {
  saved: number | null;
  unsaved: number;
  presses: number;
  likedBefore: boolean;
  status: "idle" | "saved" | "failed";
};

export type LikeAction =
  | { type: "loaded"; total: number }
  | { type: "likedBefore" }
  | { type: "liked" }
  | { type: "saved"; total: number; count: number }
  | { type: "failed"; count: number };

export const INITIAL_LIKE_STATE: LikeState = {
  saved: null,
  unsaved: 0,
  presses: 0,
  likedBefore: false,
  status: "idle",
};

export function likeReducer(state: LikeState, action: LikeAction): LikeState {
  switch (action.type) {
    case "loaded":
      return { ...state, saved: Math.max(state.saved ?? 0, action.total) };
    case "likedBefore":
      return { ...state, likedBefore: true };
    case "liked":
      return {
        ...state,
        unsaved: state.unsaved + 1,
        presses: state.presses + 1,
        status: "idle",
      };
    case "saved":
      return {
        ...state,
        saved: Math.max(state.saved ?? 0, action.total),
        unsaved: state.unsaved - action.count,
        status: "saved",
      };
    case "failed":
      return {
        ...state,
        unsaved: state.unsaved - action.count,
        status: "failed",
      };
  }
}

export function displayedTotal({ saved, unsaved }: LikeState): number | null {
  return saved === null && unsaved === 0 ? null : (saved ?? 0) + unsaved;
}
