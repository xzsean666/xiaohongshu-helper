import type { ProfileVerificationResult } from "./profile-verification.js";
import type { StartPageNavigationResult } from "./start-page-navigation.js";

export interface RuntimeExecutionResult {
  readonly profileVerification: ProfileVerificationResult;
  readonly startPageNavigation: StartPageNavigationResult;
}

