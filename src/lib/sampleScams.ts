import { ScanMode } from "./types";

export interface SamplePreset {
  id: string;
  label: string;
  badge: string;
  mode: ScanMode;
  content?: string;
  senderEmail?: string;
  subject?: string;
  url?: string;
}

export const SAMPLE_PRESETS: SamplePreset[] = [
  {
    id: "kyc-sms",
    label: "Fake Bank KYC SMS",
    badge: "Phishing SMS",
    mode: "message",
    content:
      "URGENT ALERT: Dear Customer, your SBI YONO account will be suspended within 2 hours due to incomplete PAN/KYC update. Click here immediately to verify and avoid penalty: http://sbi-kyc-update-alert.xyz/verify-otp",
  },
  {
    id: "paypal-email",
    label: "Spoofed PayPal Email",
    badge: "Phishing Email",
    mode: "email",
    senderEmail: "security-notice@paypa1-support-desk.com",
    subject: "Final Notice: Unauthorized login detected — Account Limited",
    content:
      "We noticed an unauthorized login from an unknown device. Your account is temporarily frozen. Confirm your bank details and card CVV within 24 hours at https://paypa1-verify-user.top/login or face permanent suspension and legal action.",
  },
  {
    id: "wfh-job",
    label: "Fake WFH Job Offer",
    badge: "Job Scam",
    mode: "message",
    content:
      "Congratulations! You are selected by Amazon HR Department for a part-time Work From Home job. Earn Rs 5,000 to Rs 8,000 daily payout by liking videos! Pay a refundable registration fee of Rs 999 via UPI to activate your task portal now: https://bit.ly/amz-task-portal",
  },
  {
    id: "bad-url",
    label: "Lookalike Scam Link",
    badge: "Fake Website",
    mode: "url",
    url: "http://secure-login.amaz0n-prize-claim.xyz/gift?claim=now",
  },
  {
    id: "safe-msg",
    label: "Legitimate Bank Alert",
    badge: "Safe Example",
    mode: "message",
    content:
      "Your A/c XX4821 is debited for INR 450.00 on 06-12-26 via UPI. If you did not authorize this transaction, please call our official toll-free number printed on the back of your debit card or open the official banking app directly.",
  },
];
