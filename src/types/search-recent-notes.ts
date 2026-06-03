export interface SearchRecentNotesInput {
  readonly keyword: string;
  readonly scrollCount: number;
}

export interface SearchRecentNote {
  readonly keyword: string;
  readonly title: string;
  readonly author: string;
  readonly publishedAtText: string;
  readonly publishedAt: string;
  readonly ageDays: number | undefined;
  readonly likeCountText: string;
  readonly noteId: string;
  readonly url: string;
}

export interface SearchRecentNotesResult {
  readonly keyword: string;
  readonly searchUrl: string;
  readonly collectedCount: number;
  readonly notes: readonly SearchRecentNote[];
}
