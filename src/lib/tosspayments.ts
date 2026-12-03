import { loadTossPayments, ANONYMOUS } from "@tosspayments/tosspayments-sdk";

export interface TossPaymentRequestParams {
  orderId: string;
  orderName: string;
  amount: number;
  customerEmail?: string;
  customerName?: string;
  customerKey?: string;
  successUrl?: string;
  failUrl?: string;
}

/**
 * 토스페이먼츠 SDK를 초기화하고 결제창을 엽니다.
 */
export async function requestTossPayment({
  orderId,
  orderName,
  amount,
  customerEmail,
  customerName,
  customerKey,
  successUrl,
  failUrl,
}: TossPaymentRequestParams): Promise<void> {
  const clientKey =
    process.env.NEXT_PUBLIC_TOSS_CLIENT_KEY || "test_ck_c19AUciX43yndNhzSWP1OVMObOTrOkcf84";

  const tossPayments = await loadTossPayments(clientKey);

  // customerKey는 영문, 숫자, 특수문자(-, _, =)로 이루어진 고유값 (없으면 ANONYMOUS)
  const validCustomerKey = customerKey ? customerKey.replace(/[^a-zA-Z0-9\-_=]/g, "_") : ANONYMOUS;

  const payment = tossPayments.payment({
    customerKey: validCustomerKey,
  });

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const finalSuccessUrl = successUrl || `${origin}/api/payments/toss/success`;
  const finalFailUrl = failUrl || `${origin}/payments/fail`;

  await payment.requestPayment({
    method: "CARD",
    amount: {
      currency: "KRW",
      value: amount,
    },
    orderId,
    orderName,
    successUrl: finalSuccessUrl,
    failUrl: finalFailUrl,
    customerEmail: customerEmail || undefined,
    customerName: customerName || undefined,
  });
}
