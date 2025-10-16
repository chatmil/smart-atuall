import { cacheLayer } from "../../libs/cache"; // ajuste o caminho conforme seu projeto

const PROFILE_PIC_PREFIX = "profilePic:";

export const getProfilePicFromCache = async (
  contactId: string
): Promise<string | null> => {
  return await cacheLayer.get(`${PROFILE_PIC_PREFIX}${contactId}`);
};

export const setProfilePicInCache = async (
  contactId: string,
  url: string,
  ttlSeconds = 86400
) => {
  await cacheLayer.set(
    `${PROFILE_PIC_PREFIX}${contactId}`,
    url,
    "EX",
    ttlSeconds
  );
};
