import "server-only";
import { op } from "@/lib/api";
import type * as M from "@api/lib/data/email";

// Reads from the API (apps/api/src/lib/data/email.ts).
export { parseSubscriberFilters } from "@eset/shared/filters";
export const adminGetCampaign = op<typeof M.adminGetCampaign>("lib/data/email#adminGetCampaign");
export const campaignEditorData = op<typeof M.campaignEditorData>("lib/data/email#campaignEditorData");
export const campaignFailures = op<typeof M.campaignFailures>("lib/data/email#campaignFailures");
export const adminListCampaigns = op<typeof M.adminListCampaigns>("lib/data/email#adminListCampaigns");
export const subscriberOverview = op<typeof M.subscriberOverview>("lib/data/email#subscriberOverview");
export const adminListSubscribers = op<typeof M.adminListSubscribers>("lib/data/email#adminListSubscribers");
export const emailGroups = op<typeof M.emailGroups>("lib/data/email#emailGroups");
