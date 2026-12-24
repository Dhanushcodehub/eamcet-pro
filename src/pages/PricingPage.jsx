import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import SEO from "../components/SEO.jsx";
import {
  CheckCircle2, X, Zap, Shield, ChevronDown, ChevronUp, Tag,
  Flame, Crown, PartyPopper, ArrowLeft, Lock, Sparkles, Copy, Check,
  Gift, CreditCard, RefreshCw,
} from "lucide-react";
import { apiPost } from "../lib/api.js";

// Mirrors authoritative server pricing in api/payments/_pricing.js.
// Final charge amount & entitlement are ALWAYS computed and verified server-side.
const VALID_COUPONS = {
  EAMCET30: { discount: 30, label: "30% off", type: "percent" },
  FIRST50: { discount: 50, label: "50% off", type: "percent" },
  CRACK2025: { discount: 25, label: "25% off", type: "percent" },
};

const PLANS = [
  {
    id: "free",
    name: "Free",
    amount: 0,
    durationLabel: "forever",
    subLabel: "Great for exploring",
    originalAmount: null,
    badge: null,
    accent: "#a3a3a3",
    description: "Get started with core EAMCET tools at zero cost.",
    features: [
      { text: "3 Practice papers per month", included: true },
      { text: "Syllabus & chapter tracker", included: true },
      { text: "Basic flashcards & study planner", included: true },
      { text: "PDF Resource Library", included: true },
      { text: "Unlimited 2024–2026 PYQ papers", included: false },
      { text: "Full 160Q mock test suite", included: false },
      { text: "Deep subject & rank analytics", included: false },
      { text: "Rank & College Predictor", included: false },
    ],
    cta: "Continue Free",
    ctaAction: "free",
  },
  {
    id: "pro",
    name: "Pro Monthly",
    amount: 99,
    durationLabel: "/ 30 days",
    subLabel: "Flexible · cancel anytime",
    originalAmount: 499,
    badge: "Most Popular",
    badgeIcon: "flame",
    accent: "#c8f751",
    description: "Everything you need to practice harder and boost your rank.",
    features: [
      { text: "Unlimited practice & PYQ papers", included: true },
      { text: "Full 160Q mock test suite", included: true },
      { text: "Deep analytics & mistake tracking", included: true },
      { text: "Rank & College Predictor", included: true },
      { text: "All smart flashcards & decks", included: true },
      { text: "Leaderboard & streak tracking", included: true },
      { text: "Video lectures & study planner", included: true },
      { text: "Refer & Earn bonus Pro days", included: true },
    ],
    cta: "Upgrade to Pro — ₹99",
    ctaAction: "pro",
  },
  {
    id: "annual",
    name: "Pro Annual",
    amount: 699,
    durationLabel: "/ 365 days",
    subLabel: "Just ~₹58/mo · Save 41% vs monthly",
    originalAmount: 1188,
    badge: "Best Value",
    badgeIcon: "crown",
    accent: "#7dd3fc",
    description: "One payment covers your entire TS / AP EAMCET prep year.",
    features: [
      { text: "Everything in Pro Monthly", included: true },
      { text: "Full 365 days uninterrupted access", included: true },
      { text: "Priority email support", included: true },
      { text: "Early access to new mock sets", included: true },
      { text: "Exclusive strategy & formula PDFs", included: true },
      { text: "All upcoming 2026–2027 updates", included: true },
      { text: "Unlimited college predictor runs", included: true },
      { text: "Refer & Earn stacks extra days", included: true },
    ],
    cta: "Get Annual — ₹699",
    ctaAction: "annual",
  },
];

const FAQS = [
  {
    q: "How is the subscription activated?",
    a: "Instantly! As soon as Razorpay confirms your payment, our server verifies the cryptographic signature and activates Pro on your account automatically.",
  },
  {
    q: "Are payments secure?",
    a: "Yes. Every transaction goes through Razorpay (PCI-DSS compliant) using server-created orders. We never see or store your card, UPI PIN, or bank details.",
  },
  {
    q: "What payment methods are accepted?",
    a: "UPI (PhonePe, Google Pay, Paytm, BHIM), debit & credit cards, net banking across 50+ Indian banks, and wallets.",
  },
  {
    q: "What happens if I renew or upgrade early?",
    a: "Your new days stack on top of your existing expiry date — you never lose remaining days. Upgrading from Monthly to Annual immediately unlocks Annual benefits.",
  },
  {
    q: "Do coupon codes work on both plans?",
    a: "Yes! Valid codes like EAMCET30, FIRST50, and CRACK2025 apply to both Pro Monthly and Pro Annual and are strictly validated on our server.",
  },
];

const STYLES = `
  @keyframes prSpin { to { transform: rotate(360deg); } }
  .pr-spin { animation: prSpin .85s linear infinite; }
  .pr-page {
    min-height: 100vh;
    background: #0f0f0f;
    color: #f4f4f4;
    font-family: 'Plus Jakarta Sans', sans-serif;
    padding-bottom: 84px;
    position: relative;
    overflow-x: hidden;
  }
  .pr-page * { box-sizing: border-box; }
  .pr-num { font-family: 'Outfit', 'Plus Jakarta Sans', sans-serif; font-variant-numeric: tabular-nums; }
  .pr-glow {
    position: absolute; top: -180px; left: 50%; transform: translateX(-50%);
    width: 820px; height: 480px; border-radius: 50%;
    background: radial-gradient(circle, rgba(200,247,81,0.14) 0%, rgba(125,211,252,0.06) 45%, transparent 72%);
    pointer-events: none;
  }
  .pr-topbar {
    max-width: 1160px; margin: 0 auto; padding: 18px 20px;
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    position: relative; z-index: 2;
  }
  .pr-brand { display: inline-flex; align-items: center; gap: 9px; text-decoration: none; cursor: pointer; background: none; border: none; padding: 0; }
  .pr-brand img { height: 24px; width: auto; display: block; }
  .pr-brand-txt { font-family: 'Anton', sans-serif; font-size: 23px; letter-spacing: 0.03em; color: #f5f5f5; line-height: 1; }
  .pr-brand-txt span { color: #c8f751; }
  .pr-ghost-btn {
    display: inline-flex; align-items: center; gap: 7px;
    background: #171717; color: #e5e5e5; border: 1px solid #292929; border-radius: 10px;
    padding: 8px 13px; font-family: inherit; font-size: 12.5px; font-weight: 700; cursor: pointer;
    transition: border-color .15s, background .15s; white-space: nowrap;
  }
  .pr-ghost-btn:hover { border-color: #c8f751; background: #1e1e1e; }

  .pr-hero {
    max-width: 1080px; margin: 8px auto 0; padding: 18px 20px 10px;
    display: flex; align-items: center; justify-content: space-between; gap: 28px; flex-wrap: wrap;
    position: relative; z-index: 2;
  }
  .pr-hero-left { flex: 1 1 340px; min-width: 0; }
  .pr-eyebrow {
    display: inline-flex; align-items: center; gap: 7px;
    background: rgba(200,247,81,0.1); border: 1px solid rgba(200,247,81,0.3);
    color: #c8f751; font-size: 11.5px; font-weight: 800; letter-spacing: .04em;
    padding: 5px 12px; border-radius: 99px; margin-bottom: 14px;
  }
  .pr-hero h1 { margin: 0 0 10px; font-size: clamp(30px, 4.8vw, 48px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.08; }
  .pr-hero h1 span { color: #c8f751; }
  .pr-hero p { margin: 0; color: #9a9a9a; font-size: 15px; line-height: 1.6; max-width: 520px; }
  .pr-hero-art {
    flex: 0 0 auto; display: flex; align-items: center; justify-content: center;
    position: relative;
  }
  .pr-hero-art img {
    height: clamp(148px, 18vw, 206px); width: auto; object-fit: contain;
    filter: drop-shadow(0 18px 34px rgba(0,0,0,0.6));
  }

  .pr-trust-pills { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 18px; }
  .pr-trust-pill {
    display: inline-flex; align-items: center; gap: 6px;
    background: #161616; border: 1px solid #262626; border-radius: 99px;
    padding: 5px 11px; font-size: 11.5px; font-weight: 600; color: #cfcfcf;
  }

  .pr-error {
    max-width: 1080px; margin: 14px auto 0; padding: 0 20px; position: relative; z-index: 2;
  }
  .pr-error-inner {
    display: flex; align-items: flex-start; gap: 10px;
    padding: 13px 16px; border-radius: 13px;
    background: rgba(248,113,113,0.1); border: 1px solid rgba(248,113,113,0.34);
    color: #fca5a5; font-size: 13px; line-height: 1.5;
  }

  .pr-grid {
    max-width: 1080px; margin: 34px auto 0; padding: 0 20px;
    display: grid; grid-template-columns: repeat(3, 1fr); gap: 18px; align-items: stretch;
    position: relative; z-index: 2;
  }
  .pr-card {
    background: #151515; border: 1px solid #262626; border-radius: 22px;
    padding: 28px 24px 26px; display: flex; flex-direction: column; position: relative;
    transition: transform .18s, border-color .18s, box-shadow .18s;
  }
  .pr-card:hover { transform: translateY(-3px); border-color: #3a3a3a; }
  .pr-card.pro {
    background: linear-gradient(165deg, #1b220f 0%, #141414 56%);
    border: 1.5px solid rgba(200,247,81,0.58);
    box-shadow: 0 18px 46px rgba(0,0,0,0.45), 0 0 0 1px rgba(200,247,81,0.12);
  }
  .pr-card.annual {
    background: linear-gradient(165deg, #101c24 0%, #141414 56%);
    border: 1.5px solid rgba(125,211,252,0.42);
  }
  .pr-badge {
    position: absolute; top: -13px; left: 22px;
    display: inline-flex; align-items: center; gap: 5px;
    background: #c8f751; color: #0b0b0b; font-size: 11px; font-weight: 800;
    padding: 4px 12px; border-radius: 99px; letter-spacing: .02em;
    box-shadow: 0 6px 18px rgba(0,0,0,0.45);
  }
  .pr-badge.sky { background: #7dd3fc; color: #082f49; }
  .pr-active-pill {
    display: inline-flex; align-items: center; gap: 5px;
    background: rgba(74,222,128,0.14); border: 1px solid rgba(74,222,128,0.38);
    color: #86efac; font-size: 10.5px; font-weight: 800; padding: 3px 9px; border-radius: 99px;
  }
  .pr-price-row { display: flex; align-items: baseline; gap: 5px; margin-top: 10px; }
  .pr-currency { font-size: 20px; font-weight: 700; color: #d4d4d4; }
  .pr-amount { font-size: 48px; font-weight: 800; letter-spacing: -0.04em; line-height: 1; }
  .pr-duration { font-size: 13px; color: #8c8c8c; font-weight: 600; }
  .pr-orig-row { min-height: 20px; margin-top: 6px; font-size: 12px; color: #8a8a8a; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .pr-desc { margin: 12px 0 20px; font-size: 13px; color: #9a9a9a; line-height: 1.55; }

  .pr-cta {
    width: 100%; padding: 13px 16px; border-radius: 12px; border: none;
    font-family: inherit; font-size: 14px; font-weight: 800; cursor: pointer;
    display: inline-flex; align-items: center; justify-content: center; gap: 8px;
    transition: transform .15s, background .15s, opacity .15s; margin-bottom: 22px;
  }
  .pr-cta.lime { background: #c8f751; color: #0b0b0b; }
  .pr-cta.lime:hover { background: #daff75; transform: translateY(-1px); }
  .pr-cta.sky { background: #7dd3fc; color: #082f49; }
  .pr-cta.sky:hover { background: #a5e2fd; transform: translateY(-1px); }
  .pr-cta.ghost { background: #1e1e1e; color: #e5e5e5; border: 1px solid #2e2e2e; }
  .pr-cta.ghost:hover { border-color: #444; background: #252525; }
  .pr-cta:disabled { opacity: 0.65; cursor: not-allowed; transform: none; }

  .pr-feats { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: 11px; flex: 1; }
  .pr-feat { display: flex; align-items: center; gap: 9px; font-size: 13px; line-height: 1.4; }
  .pr-feat.yes { color: #e5e5e5; }
  .pr-feat.no { color: #636363; text-decoration: line-through; }

  .pr-coupon-wrap { max-width: 680px; margin: 34px auto 0; padding: 0 20px; position: relative; z-index: 2; }
  .pr-coupon-box {
    background: #151515; border: 1px solid #262626; border-radius: 18px; padding: 22px;
  }
  .pr-coupon-row { display: flex; gap: 9px; margin-top: 12px; }
  .pr-coupon-input {
    flex: 1; min-width: 0; padding: 11px 14px; border-radius: 11px;
    background: #0c0c0c; border: 1px solid #2c2c2c; color: #f4f4f4;
    font-family: inherit; font-size: 13.5px; font-weight: 700; letter-spacing: .07em;
    text-transform: uppercase; outline: none;
  }
  .pr-coupon-input:focus { border-color: #c8f751; }
  .pr-offer-chip {
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 10px 13px; border-radius: 11px; background: #101010;
    border: 1px dashed #323232;
  }

  .pr-trust-band { max-width: 1040px; margin: 48px auto 0; padding: 0 20px; text-align: center; position: relative; z-index: 2; }
  .pr-logos { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; margin-top: 16px; }
  .pr-logo-pill {
    background: #151515; border: 1px solid #252525; border-radius: 99px;
    padding: 8px 16px; font-size: 12px; font-weight: 700; color: #b5b5b5;
  }

  .pr-faq { max-width: 720px; margin: 56px auto 0; padding: 0 20px; position: relative; z-index: 2; }
  .pr-faq-item {
    background: #151515; border: 1px solid #252525; border-radius: 14px;
    overflow: hidden; transition: border-color .15s;
  }
  .pr-faq-item.open { border-color: rgba(200,247,81,0.45); }
  .pr-faq-q {
    width: 100%; background: none; border: none; color: #f4f4f4; font-family: inherit;
    display: flex; align-items: center; justify-content: space-between; gap: 14px;
    padding: 17px 19px; font-size: 14.5px; font-weight: 700; cursor: pointer; text-align: left;
  }
  .pr-faq-a { padding: 0 19px 17px; color: #9a9a9a; font-size: 13.5px; line-height: 1.65; }

  @media (max-width: 960px) {
    .pr-grid { grid-template-columns: 1fr; max-width: 500px; }
    .pr-hero { justify-content: center; text-align: center; }
    .pr-hero p { margin: 0 auto; }
    .pr-trust-pills { justify-content: center; }
  }
  @media (max-width: 520px) {
    .pr-coupon-row { flex-direction: column; }
    .pr-amount { font-size: 42px; }
    .pr-topbar { padding: 14px 16px; }
  }
`;

export default function PricingPage({ user, plan = "free", onPaymentConfirmed }) {
  const navigate = useNavigate();
  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");
  const [openFaq, setOpenFaq] = useState(0);
  const [showOffers, setShowOffers] = useState(true);
  const [payLoading, setPayLoading] = useState(null);
  const [paymentSuccess, setPaymentSuccess] = useState(null);
  const [paymentError, setPaymentError] = useState("");
  const [rzpReady, setRzpReady] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  // Load Razorpay Checkout script once
  useEffect(() => {
    if (window.Razorpay) {
      setRzpReady(true);
      return undefined;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      const onLoad = () => setRzpReady(true);
      existing.addEventListener("load", onLoad);
      return () => existing.removeEventListener("load", onLoad);
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => setRzpReady(true);
    script.onerror = () => {
      setPaymentError("Payment gateway could not load. Please disable ad blockers/extensions or retry.");
    };
    document.body.appendChild(script);
    return undefined;
  }, []);

  const applyCoupon = (explicitCode) => {
    const code = String(explicitCode ?? couponInput).trim().toUpperCase();
    if (!code) {
      setCouponError("Please enter a coupon code.");
      return;
    }
    if (VALID_COUPONS[code]) {
      setCouponInput(code);
      setAppliedCoupon({ code, ...VALID_COUPONS[code] });
      setCouponError("");
    } else {
      setAppliedCoupon(null);
      setCouponError("Invalid coupon code. Try EAMCET30, FIRST50, or CRACK2025.");
    }
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput("");
    setCouponError("");
  };

  const getDiscountedPrice = (basePrice) => {
    if (!appliedCoupon || basePrice === 0) return basePrice;
    if (appliedCoupon.type === "percent") return Math.max(0, Math.round(basePrice * (1 - appliedCoupon.discount / 100)));
    return basePrice;
  };

  const initiatePayment = async (planKey) => {
    if (!user) {
      navigate("/login");
      return;
    }
    const targetPlan = PLANS.find((p) => p.id === planKey);
    if (!targetPlan) return;

    setPayLoading(planKey);
    setPaymentError("");
    try {
      const finalPreview = getDiscountedPrice(targetPlan.amount);
      if (finalPreview > 0 && (!rzpReady || !window.Razorpay)) {
        throw new Error("Razorpay is still loading. Please wait a second and try again.");
      }

      const order = await apiPost("/api/payments/create-order", {
        plan: planKey,
        coupon: appliedCoupon?.code || null,
      });

      if (order.free) {
        await onPaymentConfirmed?.();
        setPayLoading(null);
        setPaymentSuccess({ paymentId: order.paymentId, plan: targetPlan.name, amount: 0 });
        return;
      }

      const options = {
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: "EAMCET PRO",
        description: `${targetPlan.name}${appliedCoupon ? ` (${appliedCoupon.code})` : ""}`,
        image: `${window.location.origin}/icon-512x512.png`,
        prefill: { name: user?.name || "", email: user?.email || "" },
        theme: {
          color: "#3f6212",
          backdrop_color: "#0b0b0b",
          hide_topbar: false,
        },
        config: {
          display: {
            blocks: {
              recommended: {
                name: "Fastest for Students (UPI)",
                instruments: [{ method: "upi" }],
              },
              other: {
                name: "Cards, Netbanking & Wallets",
                instruments: [
                  { method: "card" },
                  { method: "netbanking" },
                  { method: "wallet" },
                ],
              },
            },
            sequence: ["block.recommended", "block.other"],
            preferences: { show_default_blocks: false },
          },
        },
        notes: {
          platform: "EAMCET PRO",
          plan: planKey,
          email: user?.email || "",
        },
        retry: { enabled: true, max_count: 3 },
        handler: async (response) => {
          try {
            const verified = await apiPost("/api/payments/verify", response);
            await onPaymentConfirmed?.(verified.entitlement);
            setPaymentSuccess({
              paymentId: response.razorpay_payment_id,
              plan: targetPlan.name,
              amount: order.amount / 100,
            });
          } catch (error) {
            setPaymentError(
              `Payment received, but confirmation is still syncing. Please do NOT pay again. ${error.message || ""}`
            );
          } finally {
            setPayLoading(null);
          }
        },
        modal: {
          ondismiss: () => setPayLoading(null),
          animation: true,
          backdropclose: false,
          confirm_close: true,
          escape: true,
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on("payment.failed", (response) => {
        setPayLoading(null);
        const err = response?.error;
        setPaymentError(
          `Payment failed${err?.description ? `: ${err.description}` : ". Please try another payment method."}`
        );
      });
      rzp.open();
    } catch (e) {
      setPayLoading(null);
      setPaymentError(e.message || "Could not start checkout. Please try again.");
    }
  };

  const handleCta = (planObj) => {
    if (planObj.ctaAction === "free") {
      navigate(user ? "/dashboard" : "/login");
      return;
    }
    initiatePayment(planObj.ctaAction);
  };

  const copyPaymentId = (id) => {
    if (navigator.clipboard) navigator.clipboard.writeText(id).catch(() => {});
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  // ── Dark-mode Payment Success Screen ──────────────────────────────────────
  if (paymentSuccess) {
    return (
      <main className="pr-page" style={{ display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
        <style>{STYLES}</style>
        <div className="pr-glow" />
        <div
          style={{
            position: "relative",
            zIndex: 2,
            maxWidth: 460,
            width: "100%",
            background: "#161616",
            border: "1px solid rgba(200,247,81,0.4)",
            borderRadius: 24,
            padding: "38px 28px",
            textAlign: "center",
            boxShadow: "0 24px 60px rgba(0,0,0,0.6)",
          }}
        >
          <img
            src="/mascots/pricing-pro.webp"
            alt="Eamy celebrating your Pro upgrade"
            decoding="async"
            style={{ height: 126, width: "auto", margin: "0 auto 14px", display: "block" }}
          />
          <h2 style={{ margin: "0 0 8px", fontSize: 26, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
            Welcome to Pro! <PartyPopper size={24} color="#c8f751" />
          </h2>
          <p style={{ margin: "0 0 6px", color: "#a3a3a3", fontSize: 14.5, lineHeight: 1.55 }}>
            Your <strong style={{ color: "#c8f751" }}>{paymentSuccess.plan}</strong> plan is now active.
          </p>
          <p className="pr-num" style={{ margin: "0 0 18px", color: "#d4d4d4", fontSize: 14 }}>
            Amount paid: <strong>₹{paymentSuccess.amount}</strong>
          </p>

          <div
            style={{
              background: "#0e0e0e",
              border: "1px solid #292929",
              borderRadius: 12,
              padding: "12px 14px",
              textAlign: "left",
              marginBottom: 18,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 10, fontWeight: 800, letterSpacing: ".08em", color: "#8c8c8c", marginBottom: 3 }}>
                PAYMENT ID
              </div>
              <div style={{ fontSize: 12.5, color: "#4ade80", fontFamily: "monospace", wordBreak: "break-all" }}>
                {paymentSuccess.paymentId}
              </div>
            </div>
            <button type="button" className="pr-ghost-btn" style={{ padding: "6px 9px" }} onClick={() => copyPaymentId(paymentSuccess.paymentId)}>
              {copiedId ? <Check size={14} color="#4ade80" /> : <Copy size={14} />}
            </button>
          </div>

          <p style={{ fontSize: 12, color: "#7f7f7f", margin: "0 0 22px", lineHeight: 1.55 }}>
            A receipt is saved on your account{user?.email ? ` (${user.email})` : ""}.
          </p>
          <button type="button" className="pr-cta lime" style={{ marginBottom: 0 }} onClick={() => navigate("/dashboard")}>
            Go to Dashboard <Zap size={16} fill="currentColor" />
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="pr-page">
      <SEO
        title="Pricing — Upgrade to EAMCET Pro"
        description="Unlock unlimited TS & AP EAMCET PYQ papers, full 160Q mock tests, analytics, and college predictor at ₹99/30 days or ₹699/year."
        path="/pricing"
      />
      <style>{STYLES}</style>
      <div className="pr-glow" />

      {/* Top Navigation */}
      <header className="pr-topbar">
        <button type="button" className="pr-brand" onClick={() => navigate(user ? "/dashboard" : "/")}>
          <img src="/logo-white.png" alt="EAMCET Pro" />
          <span className="pr-brand-txt">EAMCET<span>PRO</span></span>
        </button>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button type="button" className="pr-ghost-btn" onClick={() => navigate(user ? "/dashboard" : "/")}>
            <ArrowLeft size={14} /> {user ? "Dashboard" : "Home"}
          </button>
          {!user && (
            <button type="button" className="pr-ghost-btn" style={{ background: "#c8f751", color: "#0b0b0b", borderColor: "#c8f751" }} onClick={() => navigate("/login")}>
              Sign In
            </button>
          )}
        </div>
      </header>

      {/* Hero */}
      <section className="pr-hero">
        <div className="pr-hero-left">
          <div className="pr-eyebrow">
            <Sparkles size={13} /> Simple Student Pricing · Instant Activation
          </div>
          <h1>
            Upgrade your prep.<br />
            <span>Rank higher.</span>
          </h1>
          <p>
            Unlock every TS &amp; AP EAMCET mock paper, deep accuracy analytics, and our real-cutoff College Predictor — for less than a cup of coffee a week.
          </p>
          <div className="pr-trust-pills">
            <span className="pr-trust-pill"><Shield size={13} color="#4ade80" /> Secured by Razorpay</span>
            <span className="pr-trust-pill"><CreditCard size={13} color="#7dd3fc" /> UPI · Cards · NetBanking</span>
            <span className="pr-trust-pill"><RefreshCw size={13} color="#fbbf77" /> Stackable renewals</span>
          </div>
        </div>
        <div className="pr-hero-art">
          <img src="/mascots/pricing-pro.webp" alt="Eamy holding Pro crown and rocket badge" decoding="async" />
        </div>
      </section>

      {paymentError && (
        <div className="pr-error" role="alert">
          <div className="pr-error-inner">
            <Shield size={17} style={{ flexShrink: 0, marginTop: 1 }} />
            <span style={{ flex: 1 }}>{paymentError}</span>
            <button
              type="button"
              onClick={() => setPaymentError("")}
              aria-label="Dismiss payment error"
              style={{ border: 0, background: "transparent", color: "inherit", cursor: "pointer", fontSize: 18, lineHeight: 1 }}
            >
              ×
            </button>
          </div>
        </div>
      )}

      {/* Plans Grid */}
      <section className="pr-grid">
        {PLANS.map((p) => {
          const discounted = getDiscountedPrice(p.amount);
          const hasCoupon = appliedCoupon && p.amount > 0;
          const isCurrent = user && plan === p.id;
          const isFreeWithPaid = p.id === "free" && user && (plan === "pro" || plan === "annual");
          const isProUserViewingAnnual = p.id === "annual" && user && plan === "pro";

          let btnLabel = p.amount > 0 && hasCoupon ? `Get ${p.name} — ₹${discounted}` : p.cta;
          if (isCurrent && p.id === "free") btnLabel = "Current Plan";
          else if (isCurrent && p.id !== "free") btnLabel = `Extend ${p.name} — ₹${discounted}`;
          else if (isProUserViewingAnnual) btnLabel = `Upgrade to Annual — ₹${discounted}`;
          else if (isFreeWithPaid) btnLabel = "Included in Your Plan";

          const btnClass = p.id === "pro" ? "lime" : p.id === "annual" ? "sky" : "ghost";

          return (
            <div key={p.id} className={`pr-card ${p.id === "pro" ? "pro" : p.id === "annual" ? "annual" : ""}`}>
              {p.badge && (
                <div className={`pr-badge ${p.id === "annual" ? "sky" : ""}`}>
                  {p.badgeIcon === "flame" ? <Flame size={12} fill="currentColor" /> : <Crown size={12} fill="currentColor" />}
                  {p.badge}
                </div>
              )}

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <span style={{ fontSize: 12.5, fontWeight: 800, textTransform: "uppercase", letterSpacing: ".08em", color: p.accent }}>
                  {p.name}
                </span>
                {isCurrent && (
                  <span className="pr-active-pill">
                    <CheckCircle2 size={11} /> Active
                  </span>
                )}
              </div>

              <div className="pr-price-row">
                {p.amount > 0 && <span className="pr-currency">₹</span>}
                <span className="pr-amount pr-num" style={{ color: p.id === "free" ? "#f4f4f4" : p.accent }}>
                  {p.amount === 0 ? "Free" : discounted}
                </span>
                {p.amount > 0 && <span className="pr-duration">{p.durationLabel}</span>}
              </div>

              <div className="pr-orig-row pr-num">
                {hasCoupon && (
                  <>
                    <span style={{ textDecoration: "line-through", color: "#6d6d6d" }}>₹{p.amount}</span>
                    <span style={{ color: "#4ade80", fontWeight: 700 }}>{appliedCoupon.label} applied</span>
                  </>
                )}
                {!hasCoupon && p.originalAmount && (
                  <>
                    <span style={{ textDecoration: "line-through", color: "#6d6d6d" }}>₹{p.originalAmount}</span>
                    <span>{p.subLabel}</span>
                  </>
                )}
                {!hasCoupon && !p.originalAmount && <span>{p.subLabel}</span>}
              </div>

              <p className="pr-desc">{p.description}</p>

              <button
                type="button"
                className={`pr-cta ${btnClass}`}
                onClick={() => handleCta(p)}
                disabled={payLoading === p.ctaAction || (isCurrent && p.id === "free") || isFreeWithPaid}
              >
                {payLoading === p.ctaAction ? (
                  <>
                    <span
                      className="pr-spin"
                      style={{
                        width: 15, height: 15, borderRadius: "50%",
                        border: "2px solid rgba(11,11,11,0.28)", borderTopColor: "#0b0b0b", display: "inline-block",
                      }}
                    />
                    Opening Razorpay…
                  </>
                ) : (
                  <>
                    {!isCurrent && p.amount > 0 && <Zap size={15} fill="currentColor" />}
                    {btnLabel}
                  </>
                )}
              </button>

              <ul className="pr-feats">
                {p.features.map((feat, i) => (
                  <li key={i} className={`pr-feat ${feat.included ? "yes" : "no"}`}>
                    {feat.included ? (
                      <CheckCircle2 size={15} color={p.accent} style={{ flexShrink: 0 }} />
                    ) : (
                      <X size={15} color="#444" style={{ flexShrink: 0 }} />
                    )}
                    <span>{feat.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>

      {/* Coupon Section */}
      <section className="pr-coupon-wrap">
        <div className="pr-coupon-box">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
            <h3 style={{ margin: 0, fontSize: 15.5, fontWeight: 800, display: "flex", alignItems: "center", gap: 8 }}>
              <Tag size={16} color="#c8f751" /> Have a coupon code?
            </h3>
            <button
              type="button"
              onClick={() => setShowOffers((v) => !v)}
              style={{
                display: "inline-flex", alignItems: "center", gap: 5,
                background: "none", border: "none", color: "#9a9a9a", fontSize: 12.5,
                fontWeight: 700, cursor: "pointer", fontFamily: "inherit", padding: 0,
              }}
            >
              {showOffers ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              {showOffers ? "Hide offers" : "View offers"}
            </button>
          </div>

          <div className="pr-coupon-row">
            <input
              className="pr-coupon-input"
              placeholder="ENTER CODE (E.G. FIRST50)"
              value={couponInput}
              onChange={(e) => { setCouponInput(e.target.value); setCouponError(""); }}
              onKeyDown={(e) => e.key === "Enter" && applyCoupon()}
            />
            <button
              type="button"
              onClick={() => applyCoupon()}
              style={{
                padding: "11px 22px", background: "#c8f751", color: "#0b0b0b",
                border: "none", borderRadius: 11, fontFamily: "inherit",
                fontSize: 13.5, fontWeight: 800, cursor: "pointer", whiteSpace: "nowrap",
              }}
            >
              Apply
            </button>
          </div>

          {appliedCoupon && (
            <div
              style={{
                marginTop: 12, display: "flex", alignItems: "center", justifyContent: "space-between",
                gap: 10, background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)",
                padding: "10px 14px", borderRadius: 11,
              }}
            >
              <span style={{ color: "#86efac", fontWeight: 700, fontSize: 13, display: "flex", alignItems: "center", gap: 7 }}>
                <CheckCircle2 size={15} /> {appliedCoupon.code} — {appliedCoupon.label} applied!
              </span>
              <button
                type="button"
                onClick={removeCoupon}
                style={{ background: "none", border: "none", color: "#f87171", fontWeight: 700, fontSize: 12.5, cursor: "pointer" }}
              >
                Remove
              </button>
            </div>
          )}

          {couponError && (
            <div style={{ marginTop: 10, color: "#f87171", fontSize: 12.5, fontWeight: 600 }}>
              {couponError}
            </div>
          )}

          {showOffers && (
            <div style={{ marginTop: 14, display: "grid", gap: 8 }}>
              {Object.entries(VALID_COUPONS).map(([code, meta]) => (
                <div key={code} className="pr-offer-chip">
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800, color: "#f4f4f4", display: "flex", alignItems: "center", gap: 6 }}>
                      <Gift size={13} color="#c8f751" /> {code}
                    </div>
                    <div style={{ fontSize: 11.5, color: "#8c8c8c", marginTop: 2 }}>{meta.label} on Pro Monthly or Annual</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyCoupon(code)}
                    style={{
                      padding: "6px 13px", borderRadius: 8,
                      background: appliedCoupon?.code === code ? "#4ade80" : "rgba(200,247,81,0.14)",
                      color: appliedCoupon?.code === code ? "#0b0b0b" : "#c8f751",
                      border: `1px solid ${appliedCoupon?.code === code ? "#4ade80" : "rgba(200,247,81,0.38)"}`,
                      fontSize: 12, fontWeight: 800, cursor: "pointer", fontFamily: "inherit",
                    }}
                  >
                    {appliedCoupon?.code === code ? "Applied" : "Apply"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Trusted By Colleges */}
      <section className="pr-trust-band">
        <div style={{ fontSize: 11.5, fontWeight: 800, color: "#7f7f7f", textTransform: "uppercase", letterSpacing: ".12em" }}>
          Trusted by aspirants aiming for top colleges
        </div>
        <div className="pr-logos">
          {["JNTUH", "Osmania University", "CBIT", "VNR VJIET", "GRIET", "BVRIT", "G Narayanamma", "MGIT"].map((name) => (
            <span key={name} className="pr-logo-pill">{name}</span>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="pr-faq">
        <h2 style={{ margin: "0 0 6px", fontSize: 28, fontWeight: 800, textAlign: "center", letterSpacing: "-0.02em" }}>
          Frequently Asked Questions
        </h2>
        <p style={{ margin: "0 0 26px", color: "#8c8c8c", fontSize: 14, textAlign: "center" }}>
          Everything you need to know about payments and Pro access.
        </p>
        <div style={{ display: "grid", gap: 10 }}>
          {FAQS.map((faq, i) => (
            <div key={i} className={`pr-faq-item ${openFaq === i ? "open" : ""}`}>
              <button type="button" className="pr-faq-q" onClick={() => setOpenFaq(openFaq === i ? null : i)}>
                <span>{faq.q}</span>
                {openFaq === i ? <ChevronUp size={18} color="#c8f751" /> : <ChevronDown size={18} color="#7f7f7f" />}
              </button>
              {openFaq === i && <div className="pr-faq-a">{faq.a}</div>}
            </div>
          ))}
        </div>

        <div style={{ marginTop: 28, textAlign: "center", display: "flex", alignItems: "center", justifyContent: "center", gap: 7, fontSize: 12, color: "#7f7f7f" }}>
          <Lock size={13} color="#c8f751" /> Encrypted Razorpay checkout · Need help?{" "}
          <button
            type="button"
            onClick={() => navigate("/contact")}
            style={{ background: "none", border: "none", color: "#c8f751", fontWeight: 700, cursor: "pointer", padding: 0, fontFamily: "inherit", fontSize: 12, textDecoration: "underline" }}
          >
            Contact support
          </button>
        </div>
      </section>
    </main>
  );
}
