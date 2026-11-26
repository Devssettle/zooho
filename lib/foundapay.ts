export interface RefundCalculationParams {
  gross: number;
  merchantFee: number;
  foundaPayFee: number;
  clientPayout: number;
  processorChargebackFee?: number;
  refundMethod?: "METHOD_1" | "METHOD_2" | "METHOD_3" | string;
}

export interface RefundCalculationResult {
  methodId: string;
  methodName: string;
  payoutAmount: number;
  merchantFeeAmount: number;
  foundaPayFeeDeduction: number;
  foundaPayFeeWaived: number;
  processorFeeAmount: number;
  totalClientDeduction: number;
  netClientDebit: number;
  breakdownExplanation: string;
}

export const CALCULATION_METHODS = {
  METHOD_1: {
    id: "METHOD_1",
    name: "Method 1 — 50% FoundaPay Fee Recovery",
    shortName: "50% Fee Recovery",
    recoveryTag: "50% Fee Recovered",
    badge: "50% Fee Recovery",
    badgeColor: "bg-blue-50 text-blue-800 border-blue-200",
    description:
      "In the event of a chargeback or refund, the client is required to return the full payout amount received, along with any merchant processing fees incurred by FoundaPay, as these are non-refundable by the payment processor. Additionally, 50% of FoundaPay's original service fee will be recovered.",
    formulaShort: "Payout + Merchant Fee + 50% FoundaPay Fee",
    exampleText:
      "Original: $1,000 | Merchant fee: $50 | FoundaPay fee: $300 | Client payout: $650 ➔ Chargeback deduction: $650 (payout) + $50 (merchant fee) + $150 (50% fee) = $850",
  },
  METHOD_2: {
    id: "METHOD_2",
    name: "Method 2 — 0% Fee Recovery",
    shortName: "0% Fee Recovery",
    recoveryTag: "0% Fee Recovered (100% Service Fee Waived)",
    badge: "0% Fee Recovery",
    badgeColor: "bg-emerald-50 text-emerald-800 border-emerald-200",
    description:
      "In the event of a chargeback or refund, the client is required to return the full payout amount received, along with any merchant processing fees incurred, as these are non-refundable by the payment processor. FoundaPay will waive its service fee entirely, acknowledging that the transaction did not result in a successful settlement for the client.",
    formulaShort: "Payout + Merchant Fee (FoundaPay Fee Waived)",
    exampleText:
      "Original: $1,000 | Merchant fee: $50 | FoundaPay fee: $300 | Client payout: $650 ➔ Chargeback deduction: $650 (payout) + $50 (merchant fee) = $700",
  },
  METHOD_3: {
    id: "METHOD_3",
    name: "Method 3 — 100% Fee Recovery",
    shortName: "100% Fee Recovery",
    recoveryTag: "100% Fee Recovery (Full Gross Amount)",
    badge: "100% Fee Recovery",
    badgeColor: "bg-purple-50 text-purple-800 border-purple-200",
    description:
      "In the event of a chargeback or refund, the client is required to return the full gross transaction amount in its entirety, regardless of any fees or payouts previously disbursed. This ensures complete recovery of all funds associated with the disputed transaction. Any applicable chargeback fees imposed by the payment processor will be added on top of the gross amount.",
    formulaShort: "Full Gross Amount + Processor Chargeback Fee",
    exampleText:
      "Original: $1,000 ➔ Chargeback deduction: $1,000 (Gross Amount) + Processor Chargeback Fees (if any)",
  },
};

export function calculateRefundOrChargeback(
  params: RefundCalculationParams
): RefundCalculationResult {
  const gross = Math.max(0, Number(params.gross) || 0);
  const merchantFee = Math.max(0, Number(params.merchantFee) || 0);
  const foundaPayFee = Math.max(0, Number(params.foundaPayFee) || 0);
  const clientPayout = Math.max(0, Number(params.clientPayout) || 0);
  const processorChargebackFee = Math.max(
    0,
    Number(params.processorChargebackFee) || 0
  );

  let methodKey = "METHOD_1";
  const rawMethod = String(params.refundMethod || "").toUpperCase();
  if (rawMethod.includes("METHOD_2") || rawMethod.includes("0%")) {
    methodKey = "METHOD_2";
  } else if (rawMethod.includes("METHOD_3") || rawMethod.includes("100%")) {
    methodKey = "METHOD_3";
  }

  let foundaPayFeeDeduction = 0;
  let foundaPayFeeWaived = 0;
  let totalClientDeduction = 0;
  let breakdownExplanation = "";

  if (methodKey === "METHOD_1") {
    foundaPayFeeDeduction = 0.5 * foundaPayFee;
    foundaPayFeeWaived = 0.5 * foundaPayFee;
    totalClientDeduction =
      clientPayout + merchantFee + foundaPayFeeDeduction + processorChargebackFee;
    breakdownExplanation = `$${clientPayout.toFixed(2)} (Payout) + $${merchantFee.toFixed(2)} (Merchant Fee) + $${foundaPayFeeDeduction.toFixed(2)} (50% FoundaPay Fee)${
      processorChargebackFee > 0
        ? ` + $${processorChargebackFee.toFixed(2)} (Processor Fee)`
        : ""
    } = $${totalClientDeduction.toFixed(2)}`;
  } else if (methodKey === "METHOD_2") {
    foundaPayFeeDeduction = 0;
    foundaPayFeeWaived = foundaPayFee;
    totalClientDeduction = clientPayout + merchantFee + processorChargebackFee;
    breakdownExplanation = `$${clientPayout.toFixed(2)} (Payout) + $${merchantFee.toFixed(2)} (Merchant Fee) + $0.00 (FoundaPay Fee Waived)${
      processorChargebackFee > 0
        ? ` + $${processorChargebackFee.toFixed(2)} (Processor Fee)`
        : ""
    } = $${totalClientDeduction.toFixed(2)}`;
  } else {
    // METHOD_3
    foundaPayFeeDeduction = foundaPayFee;
    foundaPayFeeWaived = 0;
    totalClientDeduction = gross + processorChargebackFee;
    breakdownExplanation = `$${gross.toFixed(2)} (Full Gross Amount)${
      processorChargebackFee > 0
        ? ` + $${processorChargebackFee.toFixed(2)} (Processor Fee)`
        : ""
    } = $${totalClientDeduction.toFixed(2)}`;
  }

  const methodObj =
    CALCULATION_METHODS[methodKey as keyof typeof CALCULATION_METHODS] ||
    CALCULATION_METHODS.METHOD_1;

  return {
    methodId: methodKey,
    methodName: methodObj.name,
    payoutAmount: clientPayout,
    merchantFeeAmount: merchantFee,
    foundaPayFeeDeduction,
    foundaPayFeeWaived,
    processorFeeAmount: processorChargebackFee,
    totalClientDeduction,
    netClientDebit: totalClientDeduction,
    breakdownExplanation,
  };
}

export function calculateCommissionAndPayout(
  txn: any,
  client: any,
  overrideNotificationFee?: number
) {
  const gross = Number(txn?.amount) || 0;
  const merchantFee = Number(txn?.additionalFee) || 0;
  const netReceivable = Math.max(0, gross - merchantFee);
  const feesBear = client?.feesBear === "No" ? "No" : "Yes";
  const commissionStructure =
    client?.commissionStructure || txn?.commissionStructure || "ONE_PARTY";

  const rawCommPercent = client?.commissionPercent ?? txn?.commissionPercent ?? "0%";
  const commPercent = parseFloat(String(rawCommPercent).replace("%", "")) || 0;

  const rawThirdPartyPercent =
    client?.thirdPartyCommissionPercent ??
    txn?.thirdPartyCommissionPercent ??
    "0%";
  const thirdPartyPercent =
    parseFloat(String(rawThirdPartyPercent).replace("%", "")) || 0;

  const rawReservePercent = client?.reservePercent ?? txn?.reservePercent ?? "0%";
  const reservePercent =
    parseFloat(String(rawReservePercent).replace("%", "")) || 0;

  const refundMethod = client?.refundMethod || txn?.refundMethod || "METHOD_1";
  const defaultDisputeFee = txn?.status === "Chargeback" ? 90 : 40;
  const processorChargebackFee =
    typeof overrideNotificationFee === "number"
      ? overrideNotificationFee
      : typeof txn?.notificationCharges === "number" && txn.notificationCharges > 0
      ? txn.notificationCharges
      : Number(client?.processorChargebackFee ?? txn?.processorChargebackFee) ||
        (txn?.status === "Refunded" || txn?.status === "Chargeback" ? defaultDisputeFee : 0);

  let totalCommissionAmount = 0;
  let ourCommissionAmount = 0;
  let thirdPartyCommissionAmount = 0;
  let clientPayout = 0;
  let reserveAmount = 0;

  // Base for commission is Net Receivable (Gross Amount - Merchant Fee)
  const commissionBase = netReceivable;
  totalCommissionAmount = Number(((commissionBase * commPercent) / 100).toFixed(2));

  if (commissionStructure === "TWO_PARTY") {
    ourCommissionAmount = Number(((commissionBase * commPercent) / 100).toFixed(2));
    thirdPartyCommissionAmount = Number(
      ((commissionBase * thirdPartyPercent) / 100).toFixed(2)
    );
    totalCommissionAmount = Number(
      (ourCommissionAmount + thirdPartyCommissionAmount).toFixed(2)
    );
  } else {
    ourCommissionAmount = totalCommissionAmount;
  }

  // If client bears merchant fee, reserve amount is calculated from the net (Gross - Merchant Fee)
  const reserveBase = feesBear === "Yes" ? netReceivable : gross;
  reserveAmount = Number(((reserveBase * reservePercent) / 100).toFixed(2));

  if (feesBear === "Yes") {
    // Client bears merchant fee: Net Receivable - Total Commission - Reserve
    clientPayout = Math.max(
      0,
      Number((netReceivable - totalCommissionAmount - reserveAmount).toFixed(2))
    );
  } else {
    // Company absorbs merchant fee
    clientPayout = Math.max(
      0,
      Number((gross - totalCommissionAmount - reserveAmount).toFixed(2))
    );
  }

  const refundResult = calculateRefundOrChargeback({
    gross,
    merchantFee,
    foundaPayFee: ourCommissionAmount,
    clientPayout,
    processorChargebackFee,
    refundMethod,
  });

  return {
    gross,
    merchantFee,
    netReceivable,
    feesBear,
    commissionRate: `${commPercent}%`,
    ourCommissionRate: `${commPercent}%`,
    thirdPartyCommissionRate: `${thirdPartyPercent}%`,
    commissionStructure,
    thirdPartyName: client?.thirdPartyName || "",
    reserveRate: `${reservePercent}%`,
    reserveAmount,
    clientPayout,
    ourCommissionAmount,
    thirdPartyCommissionAmount,
    totalCommissionAmount,
    refundMethod,
    refundCalculation: refundResult,
  };
}
