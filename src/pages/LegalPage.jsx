import { Link } from "react-router-dom";
import { ArrowLeft, Mail, ShieldCheck } from "lucide-react";
import SEO from "../components/SEO.jsx";

const SUPPORT_EMAIL = "dhanushmathe@gmail.com";
const LAST_UPDATED = "23 December 2026";

const LEGAL_STYLES = `
  
  .lg-page {
    box-sizing: border-box; min-height: 100vh; width: 100%;
    background: #0a0a0a; color: #e8e8e8;
    font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
    position: relative; overflow: hidden;
  }
  .lg-page *, .lg-page *::before, .lg-page *::after { box-sizing: border-box; }
  .lg-glow { position: absolute; border-radius: 50%; filter: blur(90px); pointer-events: none; }
  .lg-glow-one { width: 420px; height: 420px; background: rgba(200,247,81,.13); top: -220px; right: -160px; }
  .lg-glow-two { width: 480px; height: 480px; background: rgba(125,211,252,.07); bottom: -260px; left: -180px; }
  .lg-grid-lines {
    position: absolute; inset: 0; pointer-events: none;
    background-image: linear-gradient(rgba(255,255,255,.022) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.022) 1px, transparent 1px);
    background-size: 44px 44px;
    -webkit-mask-image: linear-gradient(to bottom, black, transparent 60%);
    mask-image: linear-gradient(to bottom, black, transparent 60%);
  }

  .lg-top {
    position: relative; z-index: 2; max-width: 980px; margin: 0 auto;
    padding: 24px 24px 0; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap;
  }
  .lg-brand { display: inline-flex; align-items: center; gap: 9px; text-decoration: none; }
  .lg-brand img { height: 24px; width: auto; display: block; }
  .lg-brand-name {
    font-family: 'Anton', sans-serif; font-size: 24px; font-weight: 400; line-height: 1;
    letter-spacing: 0.03em; text-transform: uppercase; color: #f5f5f5;
  }
  .lg-brand-name span { color: #c8f751; }
  .lg-back {
    display: inline-flex; align-items: center; gap: 7px; text-decoration: none;
    color: #a3a3a3; font-size: 13px; font-weight: 600; padding: 9px 14px;
    border: 1px solid #262626; border-radius: 99px; background: #121212;
    transition: color .18s ease, border-color .18s ease, background .18s ease;
  }
  .lg-back:hover { color: #f5f5f5; border-color: #3a3a3a; background: #181818; }

  .lg-main { position: relative; z-index: 2; max-width: 980px; margin: 0 auto; padding: 44px 24px 64px; }
  .lg-eyebrow {
    display: inline-flex; align-items: center; gap: 7px;
    color: #c8f751; font-size: 11px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase;
    margin-bottom: 14px;
  }
  .lg-title {
    margin: 0 0 12px; font-size: clamp(32px, 5vw, 46px); line-height: 1.08;
    letter-spacing: -0.03em; font-weight: 800; color: #ffffff;
  }
  .lg-updated { margin: 0 0 26px; color: #8f8f8f; font-size: 13.5px; font-weight: 500; }
  .lg-summary {
    display: flex; align-items: flex-start; gap: 12px;
    background: rgba(200,247,81,.06); border: 1px solid rgba(200,247,81,.2);
    border-radius: 16px; padding: 16px 18px; margin-bottom: 28px;
    color: #d9e6b8; font-size: 14px; line-height: 1.65;
  }
  .lg-summary svg { color: #c8f751; flex-shrink: 0; margin-top: 2px; }
  .lg-summary p { margin: 0; }

  .lg-toc {
    background: #111; border: 1px solid #202020; border-radius: 16px;
    padding: 18px 20px; margin-bottom: 24px;
  }
  .lg-toc-title { margin: 0 0 10px; font-size: 11px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: #7c7c7c; }
  .lg-toc-list { display: flex; flex-wrap: wrap; gap: 8px; list-style: none; padding: 0; margin: 0; }
  .lg-toc-list a {
    display: inline-block; text-decoration: none; color: #c9c9c9; font-size: 12.5px; font-weight: 600;
    background: #181818; border: 1px solid #262626; border-radius: 99px; padding: 6px 12px;
    transition: color .18s ease, border-color .18s ease;
  }
  .lg-toc-list a:hover { color: #c8f751; border-color: rgba(200,247,81,.35); }

  .lg-section {
    background: #101010; border: 1px solid #1f1f1f; border-radius: 18px;
    padding: 24px 26px; margin-bottom: 14px; scroll-margin-top: 20px;
  }
  .lg-section h2 {
    display: flex; align-items: flex-start; gap: 10px;
    margin: 0 0 12px; font-size: 18px; font-weight: 800; letter-spacing: -0.01em; color: #ffffff; line-height: 1.3;
  }
  .lg-num {
    flex-shrink: 0; display: inline-flex; align-items: center; justify-content: center;
    min-width: 26px; height: 26px; padding: 0 7px; border-radius: 8px;
    background: rgba(200,247,81,.1); border: 1px solid rgba(200,247,81,.22);
    color: #c8f751; font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; font-size: 12px; font-weight: 700;
    margin-top: 1px;
  }
  .lg-section p { margin: 0 0 11px; color: #b5b5b5; font-size: 14px; line-height: 1.75; }
  .lg-section p:last-child { margin-bottom: 0; }
  .lg-section ul { margin: 4px 0 12px; padding: 0 0 0 18px; color: #b5b5b5; font-size: 14px; line-height: 1.75; }
  .lg-section li { margin-bottom: 6px; }
  .lg-section li::marker { color: #c8f751; }
  .lg-section a { color: #c8f751; text-decoration: none; font-weight: 600; }
  .lg-section a:hover { text-decoration: underline; }
  .lg-section strong { color: #f0f0f0; font-weight: 700; }
  .lg-section code { font-family: 'Outfit', 'Plus Jakarta Sans', monospace; font-size: 12.5px; color: #c8f751; background: rgba(200,247,81,.08); border: 1px solid rgba(200,247,81,.18); padding: 1px 6px; border-radius: 6px; }
  .lg-contact-box {
    display: flex; align-items: center; gap: 10px; flex-wrap: wrap;
    margin-top: 12px; padding: 12px 14px; background: #151515; border: 1px solid #262626; border-radius: 12px;
    font-size: 13.5px; color: #d4d4d4;
  }
  .lg-contact-box svg { color: #c8f751; flex-shrink: 0; }
  .lg-contact-box a { color: #c8f751; word-break: break-all; }

  .lg-footer {
    position: relative; z-index: 2; border-top: 1px solid #1c1c1c;
    padding: 26px 24px calc(30px + env(safe-area-inset-bottom, 0px));
  }
  .lg-footer-inner {
    max-width: 980px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between;
    gap: 12px; flex-wrap: wrap; color: #6f6f6f; font-size: 12px;
  }
  .lg-footer-links { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
  .lg-footer-links a { color: #9a9a9a; text-decoration: none; font-weight: 600; }
  .lg-footer-links a:hover { color: #c8f751; }

  @media (max-width: 640px) {
    .lg-top { padding: 18px 18px 0; }
    .lg-back { padding: 8px 12px; font-size: 12.5px; }
    .lg-main { padding: 30px 18px 48px; }
    .lg-title { font-size: 32px; }
    .lg-summary { padding: 14px 15px; font-size: 13.5px; border-radius: 14px; }
    .lg-toc { padding: 14px 15px; border-radius: 14px; }
    .lg-section { padding: 20px 18px; border-radius: 16px; }
    .lg-section h2 { font-size: 16.5px; }
    .lg-section p, .lg-section ul { font-size: 13.5px; line-height: 1.72; }
    .lg-footer-inner { justify-content: center; text-align: center; }
  }
`;

function Section({ number, id, title, children }) {
  return (
    <section className="lg-section" id={id}>
      <h2><span className="lg-num">{number}</span> {title}</h2>
      {children}
    </section>
  );
}

function ContactBox() {
  return (
    <div className="lg-contact-box">
      <Mail size={16} />
      <span>Email: <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a></span>
    </div>
  );
}

function PrivacyContent() {
  return (
    <>
      <Section number="1" id="overview" title="Overview">
        <p>
          EAMCET Pro ("EAMCET Pro", "we", "us", or "our") operates the website <a href="https://eamcetpro.tech">https://eamcetpro.tech</a> and
          the web application at <a href="https://app.eamcetpro.tech">https://app.eamcetpro.tech</a> (together, the "Service"). The Service
          helps students prepare for TS EAPCET and AP EAPCET with previous year papers, mock tests, performance analysis, flashcards, a
          leaderboard, a Study Planner and Pomodoro focus timer, chapter-wise video lectures, a community PDF Resource Library, a Contact Us
          support form, and rank and college estimates.
        </p>
        <p>
          This Privacy Policy explains what personal data we collect (including data received through Google Sign-In), why we collect it,
          how we use, share, and protect it, and how you can revoke access or delete your data. By creating an account or using the
          Service, you agree to this policy.
        </p>
      </Section>

      <Section number="2" id="collect" title="Information We Collect">
        <p>We collect only the minimum data needed to run the Service:</p>
        <ul>
          <li><strong>Account data:</strong> your full name, email address, password (stored in hashed form by Google Firebase Authentication; we never see your plain password), email verification status, and your current plan.</li>
          <li><strong>Google Sign-In data:</strong> when you choose "Continue with Google", we request only the basic, non-sensitive OAuth sign-in scopes (<code>openid</code>, <code>email</code>, and <code>profile</code>). Google shares your display name, email address, and profile picture URL (if your Google account has one). We do <strong>not</strong> request or access your Gmail messages, contacts, Google Drive files, Google Calendar, YouTube account data, or any sensitive or restricted Google scopes.</li>
          <li><strong>Practice and study data:</strong> your answers, scores, time taken, subject-wise performance, streaks, completed papers, and referral code. If you appear on the leaderboard, your display name, streak, accuracy, and number of papers are visible to other users.</li>
          <li><strong>Study Planner &amp; Pomodoro data:</strong> tasks, sub-checklists, notes, workspace title, and Pomodoro focus session counts and minutes that you create inside the Study Planner, synced to your account in Cloud Firestore so they remain available across devices.</li>
          <li><strong>Video lecture progress data:</strong> completion status, bookmarks, and personal study notes for chapter-wise video lectures you track inside the Service.</li>
          <li><strong>Community Resource Library data:</strong> if you voluntarily submit a study material link on <code>/resources</code>, we store the title, description, subject, category, chapter, page count, PDF/Drive/Dropbox URL, your chosen display name credit, your email (kept private for moderation), and approval status. Approved materials are visible publicly to other students. We also store a short-lived session heartbeat (<code>resourceId</code> and timestamp, expiring after ~90 seconds) to show how many students are currently reading resources.</li>
          <li><strong>Payment data:</strong> the plan you buy, amount, coupon code, order ID, payment ID, and payment status. Payments are processed by Razorpay. We do not receive or store your full card number, CVV, UPI PIN, or bank login details.</li>
          <li><strong>Support messages &amp; Contact Us inquiries:</strong> the name, email, optional phone number, category, subject, and message you submit via our <Link to="/contact">Contact Us</Link> form or send to our support email address.</li>
          <li><strong>Technical and usage data:</strong> IP address, browser type, device type, pages visited, and timestamps in server logs. We use Vercel Analytics to measure page views in a privacy-friendly way without advertising cookies.</li>
        </ul>
      </Section>

      <Section number="3" id="use" title="How We Use Your Information">
        <ul>
          <li>Create and secure your account, sign you in, and send one-time verification codes and password reset emails.</li>
          <li>Save and sync your practice sessions, scores, analysis, progress, streak, leaderboard position, Study Planner tasks, Pomodoro focus stats, and video lecture progress across your devices.</li>
          <li>Review, moderate, publish, and display live active-reader counts for official and community-shared study PDFs in the Resource Library.</li>
          <li>Process payments, activate your Pro plan, and prevent payment fraud.</li>
          <li>Run the referral and coupon features and stop misuse of them.</li>
          <li>Reply to your <Link to="/contact">Contact Us</Link> tickets and support emails, and send important service messages (for example, changes to this policy or your plan).</li>
          <li>Keep the Service safe, detect abuse or cheating, fix bugs, and improve core features.</li>
          <li>Meet legal, tax, and accounting duties.</li>
        </ul>
        <p>We do not sell your personal data. We do not use your data for third-party advertising, and we do not show ads on the Service.</p>
      </Section>

      <Section number="4" id="google-data" title="Google User Data &amp; API Limited Use">
        <p>
          When you sign in with Google, EAMCET Pro requests only basic identity scopes (<code>openid</code>, <code>email</code>, and{" "}
          <code>profile</code>) to receive your name, email address, and profile picture URL. We use this data strictly to authenticate
          you, create or access your EAMCET Pro account, display your name and avatar inside the app, and keep your account secure.
        </p>
        <p>
          EAMCET Pro's use and transfer of information received from Google APIs will adhere to the{" "}
          <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">
            Google API Services User Data Policy
          </a>, including the Limited Use requirements. Specifically:
        </p>
        <ul>
          <li><strong>No advertising or profiling:</strong> we do not use Google user data to serve advertisements, retarget users, or build advertising profiles.</li>
          <li><strong>No selling or brokering:</strong> we never sell, rent, or transfer Google user data to third parties, advertisers, or data brokers. We share it only with essential infrastructure providers listed in Section 6 strictly to operate the Service.</li>
          <li><strong>No AI/ML model training:</strong> we do not use Google user data (or any workspace data) to train, fine-tune, or improve generalized artificial intelligence or machine learning models.</li>
          <li><strong>No human reading:</strong> our team does not read your Google user data unless (a) you give affirmative consent for a specific support request, (b) it is necessary for security or abuse investigation, or (c) required to comply with applicable law.</li>
          <li><strong>Revoking Google access:</strong> you can revoke EAMCET Pro's access to your Google account at any time from your{" "}
            <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">
              Google Account Third-Party Apps &amp; Services
            </a>{" "}page.
          </li>
          <li><strong>Deleting your data:</strong> email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> from your registered Google email address to permanently delete your EAMCET Pro account and stored Google profile data (processed within 30 days).</li>
        </ul>
      </Section>

      <Section number="5" id="cookies" title="Cookies, Advertising, and Local Storage">
        <p>
          The Service uses browser storage (<code>localStorage</code>,{" "}
          <code>sessionStorage</code>, and Firebase's IndexedDB storage) and Firebase authentication tokens to keep you signed in,
          remember your sign-in redirect, cache your practice progress, Study Planner tasks, Pomodoro timer state, video lecture
          progress, and Resource Library bookmarks, likes, ratings, personal PDF study notes, and temporary reader session ID for
          instant loading and offline resilience, and store your referral code during sign-up.
        </p>
        <p>
          <strong>Third-party advertising (Google AdSense):</strong> On free, public web pages (never inside timed mock exams,
          sign-in screens, checkout, or for Pro/Annual subscribers), we may display ads served by Google AdSense. Third-party
          vendors, including Google, may use cookies to serve ads based on a user's prior visits to this website or other websites.
          Google's use of advertising cookies enables it and its partners to serve ads based on your visits. We do <strong>not</strong>{" "}
          share your Google Sign-In profile data or exam answers with advertisers.
        </p>
        <p>
          You may opt out of personalized advertising by visiting{" "}
          <a href="https://myadcenter.google.com/" target="_blank" rel="noopener noreferrer">Google My Ad Center</a>{" "}
          or <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">aboutads.info</a>.
          You can also clear browser storage and cookies at any time from your browser settings (note: clearing storage may sign
          you out or discard unsynced offline changes).
        </p>
      </Section>

      <Section number="6" id="sharing" title="How We Share Information">
        <p>We share data only with service providers and embedded media services necessary to operate the Service, under their own privacy and security duties:</p>
        <ul>
          <li><strong>Google Firebase</strong> (authentication and Cloud Firestore database) — <a href="https://firebase.google.com/support/privacy" target="_blank" rel="noopener noreferrer">Firebase Privacy</a></li>
          <li><strong>Google AdSense</strong> (display advertising on eligible free public pages only; never receives Google Sign-In profile data) — <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">Google Advertising Privacy</a></li>
          <li><strong>YouTube / Google LLC</strong> (privacy-enhanced embedded video lectures via <code>youtube-nocookie.com</code>; loading a video may send standard technical request data such as IP address and browser info to Google) — <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a></li>
          <li><strong>Vercel</strong> (website hosting, serverless functions, and privacy-friendly analytics) — <a href="https://vercel.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">Vercel Privacy Policy</a></li>
          <li><strong>Razorpay</strong> (payment processing) — <a href="https://razorpay.com/privacy/" target="_blank" rel="noopener noreferrer">Razorpay Privacy Policy</a></li>
          <li><strong>Resend</strong> (delivery of verification code emails) — <a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noopener noreferrer">Resend Privacy Policy</a></li>
          <li><strong>External PDF hosts (e.g. Google Drive, Dropbox):</strong> when you preview or download a resource hosted externally, your browser fetches it directly from that provider under their own privacy policy and terms.</li>
        </ul>
        <p>
          We may also disclose data if the law requires it, to protect our rights or the safety of users, or as part of a merger
          or sale of the Service. If that happens, we will tell you before your data moves to a new owner.
        </p>
      </Section>

      <Section number="7" id="security" title="Data Security">
        <p>
          We use reasonable technical and organisational safeguards, including encrypted HTTPS connections, Firebase Security Rules and
          server-side access controls, and secure password hashing. No method of sending or storing data online is fully secure, so we
          cannot promise complete security. Keep your password private and tell us at once if you think your account has been used
          without your permission.
        </p>
      </Section>

      <Section number="8" id="retention" title="Data Retention and Account Deletion">
        <p>
          We keep your account, practice data, Study Planner tasks, Pomodoro focus stats, video lecture progress, and support inquiries
          for as long as your account is active or as needed to resolve your request. Temporary live-reader heartbeats expire
          automatically within ~90 seconds. You can request removal of a community study material you submitted or permanent deletion
          of your account and all associated data at any time by emailing{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> from your registered email address. We will complete deletion within{" "}
          <strong>30 days</strong>, except records we must retain for legal, tax, payment dispute, or fraud-prevention obligations.
        </p>
        <p>
          If you signed in with Google, you may also disconnect the app anytime via{" "}
          <a href="https://myaccount.google.com/permissions" target="_blank" rel="noopener noreferrer">Google Account Permissions</a>. You
          can also clear locally stored browser data at any time.
        </p>
      </Section>

      <Section number="9" id="rights" title="Your Rights and Choices">
        <p>Subject to applicable law, including India's Digital Personal Data Protection Act, 2023, you can:</p>
        <ul>
          <li>Ask for a copy of the personal data we hold about you.</li>
          <li>Ask us to correct data that is wrong or incomplete.</li>
          <li>Ask us to delete your account and personal data.</li>
          <li>Withdraw your consent to data processing that relies on consent (for example, by deleting your account).</li>
          <li>Ask for the name of the person or team that handles your data, or raise a complaint with us.</li>
          <li>Ask about the third parties with whom your data has been shared.</li>
        </ul>
        <p>
          To use any of these rights, email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>. We may need to confirm your
          identity before we act on a request. We reply within 30 days. If you are not happy with our reply, you can contact the
          Data Protection Board of India or your local data protection authority.
        </p>
      </Section>

      <Section number="10" id="children" title="Children's Privacy">
        <p>
          The Service is made for EAMCET aspirants and is not directed to children under 13. We do not knowingly collect personal
          data from children under 13. If you are under 18, please use the Service only with the consent and guidance of a parent
          or guardian, and make payments only through a parent or guardian. If you believe a child under 13 has created an account,
          email us and we will delete it.
        </p>
      </Section>

      <Section number="11" id="transfers" title="Where Your Data Is Stored">
        <p>
          We and our service providers, including Google Firebase, Vercel, Razorpay, and Resend, may store and process data in
          India and in other countries. By using the Service, you agree that your data may be transferred to and processed in those
          countries, where data protection laws may differ from those in your state.
        </p>
      </Section>

      <Section number="12" id="links" title="Third-Party Links">
        <p>
          The Service may contain links to other websites and services, such as payment pages or study resources. We are not
          responsible for the privacy practices of those third parties. Please read their privacy policies before sharing data
          with them.
        </p>
      </Section>

      <Section number="13" id="changes" title="Changes to This Policy">
        <p>
          We may update this Privacy Policy from time to time. We will change the "Last updated" date at the top of this page. If we
          make a material change, we will also tell you by email or with a clear notice on the Service before the change takes
          effect. Please check this page from time to time.
        </p>
      </Section>

      <Section number="14" id="contact" title="Contact Us">
        <p>
          For any question, request, or complaint about this Privacy Policy or your personal data, contact our Grievance Officer:
        </p>
        <p><strong>EAMCET Pro — Privacy and Grievance Officer</strong></p>
        <p>Website: <a href="https://eamcetpro.tech">https://eamcetpro.tech</a></p>
        <ContactBox />
      </Section>
    </>
  );
}

function TermsContent() {
  return (
    <>
      <Section number="1" id="acceptance" title="Acceptance of These Terms">
        <p>
          These Terms and Conditions ("Terms") govern your use of the website <a href="https://eamcetpro.tech">eamcetpro.tech</a> and
          the web app at <a href="https://app.eamcetpro.tech">app.eamcetpro.tech</a> (the "Service"), operated by EAMCET Pro ("we", "us",
          "our"). By creating an account or using the Service, you agree to these Terms and to our{" "}
          <Link to="/privacy">Privacy Policy</Link>. If you do not agree, do not use the Service.
        </p>
      </Section>

      <Section number="2" id="service" title="About the Service">
        <p>
          EAMCET Pro is an online practice platform for TS EAPCET and AP EAPCET aspirants. It offers previous year question papers,
          mock tests, answer analysis, flashcards, a leaderboard, syllabus information, a Study Planner / to-do list with a Pomodoro
          focus timer, curated chapter-wise YouTube video lectures, an official and community-shared PDF Resource Library, a Contact Us
          support form, and rank and college estimates.
        </p>
        <ul>
          <li>The Service is an independent study tool. It is not affiliated with, endorsed by, or connected to the Telangana Council of Higher Education, the Andhra Pradesh EAPCET convener, or any university or college.</li>
          <li>Previous year question papers are provided for practice based on publicly available exam papers. Answers, explanations, analysis, and predictor results are our own estimates and study material.</li>
          <li>Rank and college predictions are estimates based on past data and student inputs. They do not promise a rank, seat, admission, or any specific result.</li>
          <li>We work to keep content accurate and up to date, but we do not promise that every question, answer key, cutoff, or seat detail is free of errors.</li>
        </ul>
      </Section>

      <Section number="3" id="account" title="Eligibility and Your Account">
        <ul>
          <li>You must be at least 13 years old to use the Service. If you are under 18, use it only with the consent of a parent or guardian, and make any payment through them.</li>
          <li>Give true, current, and complete information when you sign up, and verify your email address with the code we send you.</li>
          <li>Keep your password safe. You are responsible for all activity under your account. Tell us at once if you think someone else is using it.</li>
          <li>Keep one account for yourself. Do not buy, sell, share, or transfer accounts.</li>
        </ul>
      </Section>

      <Section number="4" id="acceptable-use" title="Acceptable Use">
        <p>You agree to use the Service only for lawful personal study. You must not:</p>
        <ul>
          <li>Copy, download in bulk, scrape, resell, or republish our papers, questions, explanations, flashcards, analytics, or other content without our written permission.</li>
          <li>Reverse engineer, hack, overload, or break any part of the Service, or access it using bots, scripts, or automated tools.</li>
          <li>Cheat on the leaderboard, fake scores, misuse referral codes or coupons, or create multiple accounts to get free benefits.</li>
          <li>Upload viruses or any harmful code, submit copyrighted/pirated, malicious, or misleading PDF links to the Resource Library, or attempt to get access to other users' accounts or our systems.</li>
          <li>Use the Service in any way that breaks Indian law or the rights of others.</li>
        </ul>
      </Section>

      <Section number="5" id="ip" title="Content and Intellectual Property">
        <p>
          The Service, including its name, logo, mascots, design, code, databases, question sets, explanations, analytics, and study
          material, is owned by EAMCET Pro or used by us under licence and is protected by copyright and other laws.
        </p>
        <p>
          We give you a limited, personal, non-exclusive, non-transferable, and revocable licence to use the Service for your own
          study. All other rights are reserved. Third-party video lectures embedded from YouTube remain the property of their
          respective creators and YouTube/Google. If you send us feedback or ideas, you allow us to use them without any obligation
          to pay you.
        </p>
        <p>
          <strong>Community-shared study materials:</strong> if you voluntarily submit a PDF or external study-material link on{" "}
          <code>/resources</code>, you retain ownership of your original work, but you confirm that you have the legal right and
          permission to share it publicly and that it does not infringe any copyright or third-party rights. Upon submission, you grant
          EAMCET Pro a non-exclusive, royalty-free licence to host/embed, list, display, and credit the material to students once
          approved by an administrator. We reserve the right to review, approve, reject, unpublish, or remove any submission at any
          time (including upon valid copyright or takedown requests emailed to <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>).
        </p>
      </Section>

      <Section number="6" id="payments" title="Plans, Payments, and Billing">
        <ul>
          <li><strong>Free plan:</strong> limited features at no cost.</li>
          <li><strong>Pro plan:</strong> ₹99 for 30 days of Pro access (price may change with notice; the price at checkout applies).</li>
          <li><strong>Pro Annual plan:</strong> ₹699 for 365 days of Pro access (price may change with notice; the price at checkout applies).</li>
          <li>All prices are in Indian Rupees (INR). Applicable taxes, if any, are shown at checkout.</li>
          <li>Payments are collected once for the period you choose. Plans do not auto-renew, and we do not save your card or bank details. To continue after your period ends, you must pay again.</li>
          <li>Payments are processed by Razorpay. By paying, you also agree to Razorpay's terms and privacy policy.</li>
          <li>Pro access starts only after Razorpay confirms your payment and we verify it on our server. Access ends when your plan period expires.</li>
          <li>Coupon codes can be changed or withdrawn at any time and cannot be exchanged for cash.</li>
        </ul>
      </Section>

      <Section number="7" id="refunds" title="Cancellation and Refunds">
        <ul>
          <li>Since plans do not auto-renew, you can stop using the Service at any time without any cancellation fee. Your Pro access simply ends at the end of the paid period.</li>
          <li>If you were charged but did not get Pro access, were charged twice, or see an unauthorised payment, email us within 7 days with your payment ID. After we check it, we will refund the amount to the original payment method.</li>
          <li>Approved refunds are sent through Razorpay and usually reach you in 5 to 10 working days, depending on your bank.</li>
          <li>Except as stated above or required by law, payments are non-refundable. We do not refund for change of mind, part of a period already used, or account suspension or termination for a breach of these Terms.</li>
        </ul>
      </Section>

      <Section number="8" id="referrals" title="Referrals and Coupons">
        <p>
          Referral rewards and coupons are offered at our discretion. Free Pro time from referrals or coupons has no cash value.
          Fake referrals, self-referrals, or abuse of codes can lead to the reward being removed and to account suspension.
        </p>
      </Section>

      <Section number="9" id="third-party" title="Third-Party Services &amp; YouTube">
        <p>
          The Service relies on third-party services such as Google Firebase (sign-in and data storage), Razorpay (payments), Resend
          (email delivery), Vercel (hosting), YouTube (privacy-enhanced embedded video lectures via <code>youtube-nocookie.com</code>),
          and external document hosts linked in the Resource Library (such as Google Drive or Dropbox). We are not responsible for
          interruptions, link removals, or faults caused by these providers, though we work to keep the Service running smoothly.
        </p>
        <p>
          By watching embedded YouTube lectures inside EAMCET Pro, you also agree to be bound by the{" "}
          <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">YouTube Terms of Service</a> and acknowledge
          the <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">Google Privacy Policy</a>.
        </p>
      </Section>

      <Section number="10" id="disclaimer" title="Disclaimers">
        <p>
          The Service is provided "as is" and "as available". To the maximum extent allowed by law, we disclaim all warranties,
          express or implied, including fitness for a particular purpose and accuracy of content. We do not promise that the
          Service will be uninterrupted, error-free, or secure, or that using it will improve your exam score, rank, or admission
          chances.
        </p>
      </Section>

      <Section number="11" id="liability" title="Limitation of Liability">
        <p>
          To the maximum extent allowed by law, EAMCET Pro is not liable for any indirect, incidental, special, or consequential
          loss, or for loss of data, marks, money, or opportunity, arising from your use of the Service. Our total liability for any
          claim related to the Service is limited to the amount you paid us for the Service in the 6 months before the event that
          caused the claim, or ₹1,000, whichever is lower. Nothing in these Terms limits rights you have under Indian consumer law
          that cannot be limited.
        </p>
      </Section>

      <Section number="12" id="termination" title="Suspension and Termination">
        <p>
          We may suspend or close your account, with or without notice, if you break these Terms, misuse offers, cheat on tests or
          the leaderboard, or if the law requires it. You may stop using the Service and ask us to delete your account at any time.
          Sections on content, disclaimers, liability, and governing law continue to apply after your account ends.
        </p>
      </Section>

      <Section number="13" id="indemnity" title="Indemnity">
        <p>
          You agree to protect and hold EAMCET Pro harmless from any claim, loss, or expense (including reasonable legal fees) that
          comes from your misuse of the Service or your breach of these Terms or of any law.
        </p>
      </Section>

      <Section number="14" id="changes" title="Changes to the Service and Terms">
        <p>
          We may add, change, or remove features at any time. We may also update these Terms. We will update the "Last updated" date
          on this page, and for material changes we will give you notice by email or on the Service before they take effect.
          Continued use of the Service after a change means you accept the updated Terms.
        </p>
      </Section>

      <Section number="15" id="law" title="Governing Law and Disputes">
        <p>
          These Terms are governed by the laws of India. Any dispute will be subject to the exclusive jurisdiction of the courts at
          Hyderabad, Telangana, India. Before going to court, please email us so we can try to resolve the matter quickly.
        </p>
      </Section>

      <Section number="16" id="contact" title="Contact Us">
        <p>For questions about these Terms, payments, refunds, or your account, contact us:</p>
        <p><strong>EAMCET Pro — Support</strong></p>
        <p>Website: <a href="https://eamcetpro.tech">https://eamcetpro.tech</a></p>
        <ContactBox />
      </Section>
    </>
  );
}

function RefundContent() {
  return (
    <>
      <Section number="1" id="overview" title="Overview">
        <p>
          This Cancellation and Refund Policy applies to all paid subscriptions purchased on{" "}
          <a href="https://eamcetpro.tech">https://eamcetpro.tech</a> and{" "}
          <a href="https://app.eamcetpro.tech">https://app.eamcetpro.tech</a> (operated by EAMCET Pro, Hyderabad, Telangana, India).
          Payments are processed securely in Indian Rupees (INR) through Razorpay.
        </p>
      </Section>

      <Section number="2" id="plans" title="Plans &amp; Non-Auto-Renewing Billing">
        <ul>
          <li><strong>Pro Monthly Plan:</strong> ₹99 (INR) for 30 days of access.</li>
          <li><strong>Pro Annual Plan:</strong> ₹699 (INR) for 365 days of access.</li>
          <li>All paid plans are <strong>one-time payments</strong> and <strong>do not auto-renew</strong>. You will never be charged automatically when your plan expires.</li>
        </ul>
      </Section>

      <Section number="3" id="cancellation" title="Cancellation Policy">
        <p>
          Because EAMCET Pro plans do not auto-renew, there is no recurring subscription to cancel and <strong>no cancellation fee</strong>.
          If you do not wish to continue after your paid period ends, simply do nothing — your account automatically returns to the
          Free plan when the period expires.
        </p>
      </Section>

      <Section number="4" id="eligible" title="When You Are Eligible for a Refund">
        <p>We issue a full refund to your original payment method in any of the following cases reported within <strong>7 days</strong> of the transaction:</p>
        <ul>
          <li><strong>Failed activation:</strong> your bank/UPI/card was debited, Razorpay confirmed the payment, but Pro access was not activated on your account.</li>
          <li><strong>Duplicate charge:</strong> you were charged more than once for the same plan order.</li>
          <li><strong>Unauthorised payment:</strong> a transaction was made without your authorisation (subject to verification).</li>
        </ul>
      </Section>

      <Section number="5" id="non-refundable" title="Non-Refundable Cases">
        <ul>
          <li>Change of mind after Pro access has been activated and used.</li>
          <li>Partially used billing periods (remaining days on a 30-day or 365-day plan).</li>
          <li>Accounts suspended or terminated for violating our <Link to="/terms">Terms and Conditions</Link> (e.g., cheating, sharing accounts, or coupon abuse).</li>
        </ul>
      </Section>

      <Section number="6" id="timeline" title="How to Request a Refund &amp; Processing Timeline">
        <p>
          Email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> (or submit a ticket on <Link to="/contact">/contact</Link>)
          within <strong>7 days</strong> of payment with: (1) your registered EAMCET Pro email address, (2) Razorpay Payment ID
          (e.g., <code>pay_...</code>), and (3) a brief description of the issue.
        </p>
        <p>
          We acknowledge refund requests within <strong>2 business days</strong>. Approved refunds are initiated immediately via
          Razorpay and credited back to the <strong>original payment method within 5 to 7 business days</strong> (up to 10 business
          days depending on your bank or card issuer).
        </p>
      </Section>

      <Section number="7" id="contact" title="Billing &amp; Refund Support">
        <p><strong>EAMCET Pro — Billing &amp; Grievance Officer</strong></p>
        <p>Location: Hyderabad, Telangana, India</p>
        <p>Website: <a href="https://eamcetpro.tech">https://eamcetpro.tech</a></p>
        <ContactBox />
      </Section>
    </>
  );
}

function ShippingContent() {
  return (
    <>
      <Section number="1" id="digital" title="Digital Delivery Only (No Physical Shipping)">
        <p>
          EAMCET Pro is a <strong>100% digital software-as-a-service (SaaS) platform</strong> offering online mock tests, analytics,
          flashcards, study planning tools, video timelines, downloadable PDFs, and rank/college prediction tools.
        </p>
        <p>
          We do <strong>not</strong> sell or ship physical books, printed materials, CDs, or parcels. Therefore, there are{" "}
          <strong>no shipping charges, courier tracking numbers, or physical delivery timelines</strong>.
        </p>
      </Section>

      <Section number="2" id="activation" title="Instant Electronic Activation &amp; Timeline">
        <ul>
          <li><strong>Pro Plan Activation:</strong> granted <strong>instantly (typically within 5–30 seconds)</strong> after Razorpay confirms and our server verifies your payment.</li>
          <li><strong>Access Method:</strong> sign in to <a href="https://app.eamcetpro.tech">https://app.eamcetpro.tech</a> using your registered email or Google account. Your plan badge and unlocked features appear immediately on your Dashboard.</li>
          <li><strong>Downloadable PDFs:</strong> predictor reports and Resource Library PDFs are generated/downloaded instantly in your browser.</li>
        </ul>
      </Section>

      <Section number="3" id="delays" title="Delayed Access or Technical Issues">
        <p>
          In rare cases of bank/UPI network delays, payment verification may take up to <strong>15–30 minutes</strong>. If your
          payment succeeded and Pro access is still not active after 30 minutes, please email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> or open a ticket at <Link to="/contact">/contact</Link> with your
          Razorpay Payment ID. We will manually verify and activate your plan or issue a full refund per our{" "}
          <Link to="/refund-policy">Cancellation &amp; Refund Policy</Link>.
        </p>
      </Section>

      <Section number="4" id="contact" title="Support Contact">
        <p><strong>EAMCET Pro — Support</strong></p>
        <p>Location: Hyderabad, Telangana, India</p>
        <p>Website: <a href="https://eamcetpro.tech">https://eamcetpro.tech</a></p>
        <ContactBox />
      </Section>
    </>
  );
}

export default function LegalPage({ type = "privacy" }) {
  const metaMap = {
    privacy: {
      title: "Privacy Policy",
      path: "/privacy",
      description: "Learn how EAMCET Pro collects, uses, shares, and protects your personal data, including Google sign-in data.",
      summary: "We collect only the data needed to run EAMCET Pro. We do not sell your data or use it for ads. Google sign-in data is used only to create and access your account.",
      toc: [
        ["collect", "Data we collect"],
        ["use", "How we use data"],
        ["google-data", "Google user data"],
        ["cookies", "Cookies"],
        ["sharing", "Sharing"],
        ["security", "Security"],
        ["retention", "Retention"],
        ["rights", "Your rights"],
        ["children", "Children"],
        ["contact", "Contact"],
      ],
      body: <PrivacyContent />,
    },
    terms: {
      title: "Terms and Conditions",
      path: "/terms",
      description: "Terms and Conditions for using EAMCET Pro, including plans, INR pricing, payments, refunds, acceptable use, and liability.",
      summary: "By using EAMCET Pro, you agree to use it for personal study, pay the listed INR price (₹99/30d or ₹699/365d) for paid plans, and follow these Terms. Paid plans do not auto-renew.",
      toc: [
        ["service", "The Service"],
        ["account", "Your account"],
        ["acceptable-use", "Acceptable use"],
        ["ip", "Intellectual property"],
        ["payments", "Plans and payments"],
        ["refunds", "Refunds"],
        ["disclaimer", "Disclaimers"],
        ["liability", "Liability"],
        ["termination", "Termination"],
        ["law", "Governing law"],
        ["contact", "Contact"],
      ],
      body: <TermsContent />,
    },
    refunds: {
      title: "Cancellation & Refund Policy",
      path: "/refund-policy",
      description: "Cancellation and refund rules for EAMCET Pro paid plans processed via Razorpay.",
      summary: "Plans are one-time payments and do not auto-renew (no cancellation fee). Full refunds are provided within 5–7 business days for failed activations, duplicate charges, or unauthorised payments reported within 7 days.",
      toc: [
        ["plans", "Plans & billing"],
        ["cancellation", "Cancellation"],
        ["eligible", "Eligible refunds"],
        ["non-refundable", "Non-refundable"],
        ["timeline", "Timeline"],
        ["contact", "Contact"],
      ],
      body: <RefundContent />,
    },
    shipping: {
      title: "Shipping & Delivery Policy",
      path: "/shipping-policy",
      description: "Digital delivery policy for EAMCET Pro SaaS plans and downloadable study resources.",
      summary: "EAMCET Pro is a 100% digital platform with no physical shipping. Paid plans activate electronically within seconds of verified Razorpay payment.",
      toc: [
        ["digital", "Digital delivery"],
        ["activation", "Instant activation"],
        ["delays", "Delayed access"],
        ["contact", "Contact"],
      ],
      body: <ShippingContent />,
    },
  };

  const page = metaMap[type] || metaMap.privacy;

  return (
    <div className="lg-page">
      <SEO title={page.title} description={page.description} path={page.path} />
      <style>{LEGAL_STYLES}</style>
      <div className="lg-glow lg-glow-one" />
      <div className="lg-glow lg-glow-two" />
      <div className="lg-grid-lines" />

      <header className="lg-top">
        <a className="lg-brand" href="/">
          <img src="/logo-white.png" alt="EAMCET Pro logo" />
          <span className="lg-brand-name">EAMCET<span>PRO</span></span>
        </a>
        <Link className="lg-back" to="/">
          <ArrowLeft size={15} /> Back to home
        </Link>
      </header>

      <main className="lg-main">
        <div className="lg-eyebrow"><ShieldCheck size={14} /> Legal</div>
        <h1 className="lg-title">{page.title}</h1>
        <p className="lg-updated">Last updated: {LAST_UPDATED} · Hyderabad, Telangana, India</p>

        <div className="lg-summary">
          <ShieldCheck size={18} />
          <p>{page.summary}</p>
        </div>

        <nav className="lg-toc" aria-label="On this page">
          <p className="lg-toc-title">On this page</p>
          <ul className="lg-toc-list">
            {page.toc.map(([id, label]) => (
              <li key={id}><a href={`#${id}`}>{label}</a></li>
            ))}
          </ul>
        </nav>

        {page.body}
      </main>

      <footer className="lg-footer">
        <div className="lg-footer-inner">
          <span>© {new Date().getFullYear()} EAMCET Pro (eamcetpro.tech). All rights reserved.</span>
          <div className="lg-footer-links">
            <Link to="/privacy">Privacy Policy</Link>
            <Link to="/terms">Terms &amp; Conditions</Link>
            <Link to="/refund-policy">Refund Policy</Link>
            <Link to="/shipping-policy">Delivery Policy</Link>
            <Link to="/contact">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
