import { assertFails, assertSucceeds, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, setDoc } from "firebase/firestore";
import { deleteObject, getBytes, ref, uploadBytes } from "firebase/storage";

const projectId = "demo-vant-marketplace";
const storageHost = process.env.FIREBASE_STORAGE_EMULATOR_HOST;
const firestoreHost = process.env.FIRESTORE_EMULATOR_HOST;
if (!storageHost || !firestoreHost) throw new Error("Storage and Firestore emulators are required.");
const [storageHostname, storagePort] = storageHost.split(":"), [firestoreHostname, firestorePort] = firestoreHost.split(":");
const environment = await initializeTestEnvironment({
  projectId,
  storage: { host: storageHostname, port: Number(storagePort) },
  firestore: { host: firestoreHostname, port: Number(firestorePort) },
});

const now = Math.floor(Date.now() / 1000);
const claims = (uid, extra = {}) => ({
  email: `${uid}@example.test`, email_verified: true, auth_time: now,
  firebase: { sign_in_provider: "password" }, ...extra,
});
const adminContext = environment.authenticatedContext("admin-a", claims("admin-a", {
  admin: true,
  firebase: { sign_in_provider: "password", sign_in_second_factor: "phone", second_factor_identifier: "factor-1" },
}));
const studentContext = environment.authenticatedContext("student-a", claims("student-a"));
const otherContext = environment.authenticatedContext("student-b", claims("student-b"));

const uploadId = "123e4567-e89b-42d3-a456-426614174000", submissionId = "223e4567-e89b-42d3-a456-426614174001";
const expertId = "expert-1", courseId = "course-1";
const adminMetadata = {
  contentType: "application/pdf",
  customMetadata: {
    uploadedBy: "admin-a", uploadId, targetType: "mini-expert", targetScope: "private",
    resourceId: expertId, originalName: "manual.pdf", scanStatus: "pending",
  },
};
const quarantinePath = `quarantine/mini-experts/${expertId}/admin-a/${uploadId}_manual.pdf`;
const finalPath = `mini-experts/${expertId}/materials/${uploadId}_manual.pdf`;

try {
  await environment.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore(), storage = context.storage();
    await Promise.all([
      setDoc(doc(firestore, `catalog/${courseId}`), { published: true }),
      setDoc(doc(firestore, `miniExperts/${expertId}`), { status: "published", courseId }),
      setDoc(doc(firestore, `users/student-a/enrollments/${courseId}`), { active: true }),
      setDoc(doc(firestore, `users/student-a/expertEntitlements/${expertId}`), { active: true }),
      uploadBytes(ref(storage, finalPath), new TextEncoder().encode("%PDF-1.7 clean"), {
        contentType: "application/pdf", cacheControl: "private, no-store", customMetadata: { scanStatus: "clean", uploadId },
      }),
    ]);
  });

  await assertFails(uploadBytes(ref(studentContext.storage(), quarantinePath), new TextEncoder().encode("%PDF-1.7"), adminMetadata));
  await assertSucceeds(uploadBytes(ref(adminContext.storage(), quarantinePath), new TextEncoder().encode("%PDF-1.7"), adminMetadata));
  await assertFails(getBytes(ref(adminContext.storage(), quarantinePath)));

  await assertFails(uploadBytes(ref(adminContext.storage(), finalPath), new TextEncoder().encode("%PDF-1.7"), { contentType: "application/pdf", customMetadata: { scanStatus: "clean" } }));
  await assertSucceeds(getBytes(ref(adminContext.storage(), finalPath)));
  await assertSucceeds(getBytes(ref(studentContext.storage(), finalPath)));
  await assertFails(getBytes(ref(otherContext.storage(), finalPath)));
  await assertFails(deleteObject(ref(studentContext.storage(), finalPath)));

  const submissionPath = `quarantine/submissions/student-a/${expertId}/${submissionId}_answer.txt`;
  const submissionMetadata = {
    contentType: "text/plain",
    customMetadata: {
      uploadedBy: "student-a", uploadId: submissionId, targetType: "submission", targetScope: "private",
      resourceId: expertId, originalName: "answer.txt", scanStatus: "pending",
    },
  };
  await assertSucceeds(uploadBytes(ref(studentContext.storage(), submissionPath), new TextEncoder().encode("Resposta segura"), submissionMetadata));
  await assertFails(uploadBytes(ref(studentContext.storage(), `quarantine/submissions/student-b/${expertId}/${submissionId}_answer.txt`), new TextEncoder().encode("Cross account"), {
    ...submissionMetadata, customMetadata: { ...submissionMetadata.customMetadata, uploadedBy: "student-b" },
  }));
  await assertFails(uploadBytes(ref(studentContext.storage(), `quarantine/submissions/student-a/${expertId}/${submissionId}_answer.exe`), new Uint8Array([0x4d, 0x5a]), {
    contentType: "application/x-msdownload",
    customMetadata: { ...submissionMetadata.customMetadata, originalName: "answer.exe" },
  }));

  console.log("Storage rules approved: quarantine, ownership, entitlement, MIME and immutable final paths.");
} finally {
  await environment.cleanup();
}
