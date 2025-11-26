import { onDocumentCreated } from "firebase-functions/v2/firestore";
import * as admin from "firebase-admin";

const db = admin.firestore();

export const onRegistrationCreated = onDocumentCreated(
  "tournaments/{tid}/registrations/{regId}",
  async (event) => {
    const data = event.data?.data();
    if (!data) return;

    const { tid } = event.params as { tid: string };
    const { email, name, events = [] } = data;

    const tournamentRef = db.collection("tournaments").doc(tid);

    // Update aggregate counts
    const inc = admin.firestore.FieldValue.increment;
    const updates: any = {
      registrationsCount: inc(1),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };

    events.forEach((e: any) => {
      updates[`eventCounts.${e.eventId}`] = inc(1);
    });

    await tournamentRef.set(updates, { merge: true });

    // TODO: send email via SendGrid / etc.
    // await sendRegistrationEmail(email, { name, tid, events });
    console.log(`Implement sending registration email to ${name} at ${email}`)

    return;
  }
);
