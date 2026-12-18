import {cronJobs,makeFunctionReference} from "convex/server";

const crons=cronJobs();
crons.daily("Remove expired CupiLupi signup drafts",{hourUTC:4,minuteUTC:20},
  makeFunctionReference<"mutation",Record<string,never>>("cupilupiSignupPreview:pruneSignupDrafts"));
export default crons;
