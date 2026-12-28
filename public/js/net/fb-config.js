// Firebase backend config for the hosted (Netlify) deploy.
// Fill in after `firebase deploy` (see firebase/README.md):
//   enabled  true once api + db are set
//   api      the Cloud Function base URL, e.g. https://us-central1-<project>.cloudfunctions.net/api
//            (gen2: https://api-<hash>-<region>.a.run.app — copy it from
//            `firebase functions:list` or the deploy output; deploy-netlify.mjs
//            writes the finished _redirects for you)
//   db       the Realtime Database URL, e.g. https://<project>-default-rtdb.firebaseio.com
//   projectId  the Firebase project id (for the RTDB SDK init)
window.__HH_FB__ = {
  enabled: false,
  api: '',
  db: '',
  projectId: '',
};
