export default function DeleteAccountPage() {
  return (
    <div className="container py-12 md:py-16">
      <div className="max-w-3xl mx-auto space-y-10">
        <div className="text-center space-y-3">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            SpeakWise — Account &amp; Data Deletion
          </h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            How to permanently delete your SpeakWise account and what happens to
            your personal data.
          </p>
        </div>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">
            How to Request Account Deletion
          </h2>
          <p className="text-muted-foreground leading-relaxed">
            You can permanently delete your SpeakWise account directly inside
            the SpeakWise mobile app or by submitting a request to our privacy
            team.
          </p>

          <div className="rounded-lg border p-6 space-y-3">
            <h3 className="text-lg font-semibold">
              Option 1: Delete Directly in the SpeakWise App (Instant)
            </h3>
            <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
              <li>
                Open the <strong>SpeakWise</strong> mobile app and sign in to
                your account.
              </li>
              <li>
                Tap the <strong>Profile</strong> tab in the bottom navigation
                bar.
              </li>
              <li>
                Scroll to Settings (or the bottom of the Profile screen) and tap{" "}
                <strong>Delete Account</strong>.
              </li>
              <li>
                Review the confirmation prompt and tap{" "}
                <strong>Delete Account</strong> to permanently remove your
                account.
              </li>
            </ol>
          </div>

          <div className="rounded-lg border p-6 space-y-3">
            <h3 className="text-lg font-semibold">
              Option 2: Request Deletion via Email
            </h3>
            <p className="text-muted-foreground leading-relaxed">
              If you no longer have access to the mobile app, send an email from
              your registered email address to{" "}
              <strong>privacy@speakwise.com</strong> with the subject line{" "}
              <strong>&quot;SpeakWise Account Deletion Request&quot;</strong>.
              Your request will be verified and completed within{" "}
              <strong>7 business days</strong>.
            </p>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-semibold">
            Data Deleted vs. Data Retained
          </h2>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="rounded-lg border p-6 space-y-3">
              <h3 className="text-lg font-semibold">
                Data Permanently Deleted
              </h3>
              <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
                <li>Account credentials (email, username, password hash)</li>
                <li>
                  Speaker profile details (name, bio, organization, nationality,
                  avatar photo, social links, skills)
                </li>
                <li>Saved event bookmarks and followed speakers</li>
                <li>In-app notifications and speaker requests</li>
                <li>Active authentication &amp; refresh tokens</li>
              </ul>
            </div>

            <div className="rounded-lg border p-6 space-y-3">
              <h3 className="text-lg font-semibold">
                Data Retained &amp; Retention Period
              </h3>
              <ul className="list-disc list-inside space-y-2 text-sm text-muted-foreground">
                <li>
                  <strong>Anonymous talk feedback:</strong> Aggregated,
                  anonymized ratings and feedback (containing no personal
                  identifiers) are retained to preserve conference analytics.
                </li>
                <li>
                  <strong>Security &amp; server logs:</strong> Automatically
                  purged after <strong>30 days</strong>.
                </li>
                <li>
                  <strong>Additional retention:</strong> None beyond legal
                  compliance obligations.
                </li>
              </ul>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
