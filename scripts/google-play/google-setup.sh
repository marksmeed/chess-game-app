#!/usr/bin/env bash
# Run once in Google Cloud Shell. Lets this repository's "Android to testers" job, on the main branch only,
# sign in to Google as a helper account. No key is made, so there is nothing to lose or leak.
# The helper account can do nothing until Play Console gives it permission. Safe to run again.
set -euo pipefail
REPO_ID=1519657760 # marksmeed/chess-game-app
NAME=play-uploader

project=$(gcloud projects list --filter='labels.purpose=chess-uploads AND lifecycleState=ACTIVE' --format='value(projectId)' | head -n 1)
if [ -z "$project" ]; then
  project="quirky-chess-$(od -An -N4 -tx1 /dev/urandom | tr -d ' \n')"
  gcloud projects create "$project" --name='Quirky Chess uploads' --labels=purpose=chess-uploads
fi
number=$(gcloud projects describe "$project" --format='value(projectNumber)')
email="$NAME@$project.iam.gserviceaccount.com"
pool="projects/$number/locations/global/workloadIdentityPools/github"

gcloud services enable androidpublisher.googleapis.com iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com cloudresourcemanager.googleapis.com --project="$project"
retry() { for _ in 1 2 3 4 5 6; do "$@" && return; echo "Google is still getting ready, trying again in 10 seconds"; sleep 10; done; return 1; }

gcloud iam service-accounts describe "$email" --project="$project" > /dev/null 2>&1 ||
  retry gcloud iam service-accounts create "$NAME" --project="$project" --display-name='Quirky Chess uploads from GitHub'
gcloud iam workload-identity-pools describe github --project="$project" --location=global > /dev/null 2>&1 ||
  retry gcloud iam workload-identity-pools create github --project="$project" --location=global --display-name=GitHub
gcloud iam workload-identity-pools providers describe chess --project="$project" --location=global --workload-identity-pool=github > /dev/null 2>&1 ||
  retry gcloud iam workload-identity-pools providers create-oidc chess --project="$project" --location=global --workload-identity-pool=github \
    --issuer-uri='https://token.actions.githubusercontent.com' \
    --attribute-mapping='google.subject=assertion.sub,attribute.repository_id=assertion.repository_id' \
    --attribute-condition="assertion.repository_id == '$REPO_ID' && assertion.ref == 'refs/heads/main' && assertion.workflow_ref.endsWith('/.github/workflows/android-testers.yml@refs/heads/main')"
retry gcloud iam service-accounts add-iam-policy-binding "$email" --project="$project" --role=roles/iam.workloadIdentityUser \
  --member="principalSet://iam.googleapis.com/$pool/attribute.repository_id/$REPO_ID" > /dev/null

printf '\n\nAll done. Copy these two lines to Claude (they are not secret):\n\n%s\n%s/providers/chess\n\n' "$email" "$pool"
