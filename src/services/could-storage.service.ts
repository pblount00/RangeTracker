import { getDownloadURL, ref, uploadBytes } from "firebase/storage";
import { storage } from "../firebaseConfig";

export async function uploadScorecardImage(
  file: File,
  { tid, eventId, userUid }: { tid: string; eventId: string; userUid: string }
): Promise<string> {

  const safeName = file.name.replace(/\s+/g, "_");
  const path = `tournaments/${tid}/scores/${userUid}/${eventId}_${Date.now()}_${safeName}`;
  const fileRef = ref(storage, path);
  await uploadBytes(fileRef, file, {
    contentType: file.type,
    customMetadata: { tid, eventId, userUid },
  });
  return await getDownloadURL(fileRef);
}