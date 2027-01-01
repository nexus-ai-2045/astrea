/** @deprecated 互換 re-export — v3 正本は `hall-instant-backchannels.ts` */
import type { HallSpecialistId } from "@/lib/hall-specialists";
import type { HallConsultationPhaseId } from "@/lib/hall/sessionPhases";
import {
  pickInstantBackchannel,
  type InstantBackchannel,
} from "./hall-instant-backchannels";

export {
  INSTANT_BACKCHANNELS,
  pickInstantBackchannel,
  type BackchannelTag,
  type InstantBackchannel,
} from "./hall-instant-backchannels";

export function pickHallInstantReply(
  specialistId: HallSpecialistId,
  salt = 0,
  phaseId: HallConsultationPhaseId = "first-reading",
): string {
  return pickInstantBackchannel(specialistId, {
    turnCount: salt,
    phaseId,
    salt,
  }).script;
}