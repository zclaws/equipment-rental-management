function parseRentalDate(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value)
  ) {
    return null;
  }

  const date = new Date(`${value}T00:00:00Z`);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  if (date.toISOString().slice(0, 10) !== value) {
    return null;
  }

  return date;
}

export function getRentalActivity(rental) {
  if (!rental || rental.status !== "Active") {
    return "None";
  }

  if (rental.overdueItems > 0) {
    return "Overdue";
  }

  if (rental.expiredItems > 0) {
    return "Expired";
  }

  if (rental.borrowedItems > 0) {
    return "Borrowing";
  }

  if (rental.reservedItems > 0) {
    return "Reserved";
  }

  return "None";
}

export function getPaymentStatusLabel(status) {
  const labels = {
    NotRequired: "Not Required",
    Unpaid: "Unpaid",
    PartiallyPaid: "Partially Paid",
    Paid: "Paid",
    Overpaid: "Overpaid",
  };

  return labels[status] || status;
}

export function getOutstandingItemCount(rental) {
  return (
    (rental.reservedItems ?? 0) +
    (rental.expiredItems ?? 0) +
    (rental.borrowedItems ?? 0) +
    (rental.overdueItems ?? 0)
  );
}

export function getBusinessToday() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());

  const year = parts.find(
    (part) => part.type === "year"
  ).value;

  const month = parts.find(
    (part) => part.type === "month"
  ).value;

  const day = parts.find(
    (part) => part.type === "day"
  ).value;

  return `${year}-${month}-${day}`;
}

export function calculateRentalDays(startDate, dueDate) {
  const start = parseRentalDate(startDate);
  const end = parseRentalDate(dueDate);

  if (!start || !end || end < start) {
    return 0;
  }

  return Math.floor(
    (end.getTime() - start.getTime()) / 86400000
  ) + 1;
}

const MAX_DAILY_PRICE = 99999999.99;

export function isValidMoneyAmount(value) {
  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0
  ) {
    return false;
  }

  const cents = Math.round(value * 100);

  return (
    Number.isSafeInteger(cents) &&
    cents / 100 === value
  );
}

export function isValidDailyPrice(value) {
  return (
    isValidMoneyAmount(value) &&
    value <= MAX_DAILY_PRICE
  );
}

const MAX_LATE_FEE_MULTIPLIER = 999.99;

export function isValidLateFeeMultiplier(value) {
  return (
    isValidMoneyAmount(value) &&
    value >= 1 &&
    value <= MAX_LATE_FEE_MULTIPLIER
  );
}

export function calculateEstimatedCost(
  dailyPrice,
  startDate,
  dueDate
) {
  if (!isValidDailyPrice(dailyPrice)) {
    return null;
  }

  const days = calculateRentalDays(
    startDate,
    dueDate
  );

  if (days <= 0) {
    return null;
  }

  const dailyPriceCents = Math.round(
    dailyPrice * 100
  );

  const totalCents = dailyPriceCents * days;

  if (!Number.isSafeInteger(totalCents)) {
    return null;
  }

  return totalCents / 100;
}

export function datesOverlap(
  firstStart,
  firstDue,
  secondStart,
  secondDue
) {
  return (
    firstStart <= secondDue &&
    firstDue >= secondStart
  );
}

export function hasDraftUnitConflict(
  draftItems,
  equipmentUnitId,
  startDate,
  dueDate
) {
  return draftItems.some(
    (item) =>
      item.equipmentUnitId === equipmentUnitId &&
      datesOverlap(
        item.startDate,
        item.dueDate,
        startDate,
        dueDate
      )
  );
}

export function calculateDraftTotal(draftItems) {
  let totalCents = 0;

  for (const item of draftItems) {
    const cost = calculateEstimatedCost(
      item.dailyPrice,
      item.startDate,
      item.dueDate
    );

    if (cost === null) {
      return null;
    }

    totalCents += Math.round(cost * 100);

    if (!Number.isSafeInteger(totalCents)) {
      return null;
    }
  }

  return totalCents / 100;
}

export function isValidRentalDraft(
  draftItems,
  today = getBusinessToday()
) {
  if (
    !Array.isArray(draftItems) ||
    draftItems.length === 0 ||
    !isValidRentalDate(today)
  ) {
    return false;
  }

  const validItems = draftItems.every(
    (item) =>
      Number.isSafeInteger(item.equipmentUnitId) &&
      item.equipmentUnitId > 0 &&
      item.equipmentUnitId <= 2147483647 &&
      isValidRentalDate(item.startDate) &&
      isValidRentalDate(item.dueDate) &&
      item.startDate >= today &&
      item.dueDate >= item.startDate &&
      isValidDailyPrice(item.dailyPrice)
  );

  return (
    validItems &&
    calculateDraftTotal(draftItems) !== null
  );
}

export function countUniqueDraftUnits(draftItems) {
  return new Set(
    draftItems.map((item) => item.equipmentUnitId)
  ).size;
}

export function canCancelEntireRental(rental) {
  if (!rental || rental.status !== "Active") {
    return false;
  }

  const items = rental.rentalItems ?? [];

  return (
    items.some((item) => item.status === "Reserved") &&
    items.every(
      (item) =>
        item.status === "Reserved" ||
        item.status === "Cancelled"
    )
  );
}

export function formatRentalTimestamp(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

export function formatRentalDate(value) {
  const date = parseRentalDate(value);

  if (!date) return "—";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

export function canCheckoutRentalItem(item, rental) {
  const today = getBusinessToday();

  return (
    rental.status === "Active" &&
    rental.eligibility?.canCheckout === true &&
    item.displayStatus === "Reserved" &&
    item.startDate <= today &&
    item.dueDate >= today &&
    item.isEquipmentActive &&
    item.equipmentUnitStatus === "Available" &&
    ["Excellent", "Good", "Fair"].includes(
      item.equipmentUnitCondition
    )
  );
}

export function canReturnRentalItem(item, rental) {
  return (
    rental.status === "Active" &&
    item.status === "Active"
  );
}

export function canCancelRentalItem(item, rental) {
  return (
    rental.status === "Active" &&
    item.status === "Reserved"
  );
}

export function canRescheduleRentalItem(item, rental) {
  return (
    rental.status === "Active" &&
    item.status === "Reserved" &&
    rental.eligibility?.canReschedule === true
  );
}

export function canReplaceRentalItem(item, rental) {
  return (
    rental.status === "Active" &&
    item.displayStatus === "Reserved" &&
    rental.eligibility?.canReplace === true
  );
}

export function canExtendRentalItem(item, rental) {
  if (
    rental.status !== "Active" ||
    item.status !== "Active"
  ) {
    return false;
  }

  if (item.isOverdue) {
    return rental.eligibility?.canExtendOverdue === true;
  }

  return rental.eligibility?.canExtend === true;
}

export function isRentalItemSelectable(item, rental) {
  return (
    canCheckoutRentalItem(item, rental) ||
    canReturnRentalItem(item, rental) ||
    canCancelRentalItem(item, rental)
  );
}

export function getPaymentMethodLabel(method) {
  const labels = {
    Cash: "Cash",
    DebitCard: "Debit Card",
    CreditCard: "Credit Card",
    ETransfer: "E-Transfer",
    Other: "Other",
  };

  return labels[method] ?? method ?? "—";
}

export function canRecordRentalPayment(rental) {
  const outstandingBalance =
    rental?.financialSummary?.outstandingBalance;

  return (
    isValidMoneyAmount(outstandingBalance) &&
    outstandingBalance > 0
  );
}

export function getMaximumRefundAmount(rental, payment) {
  const refundDue =
    rental?.financialSummary?.refundDue;

  const remainingRefundableAmount =
    payment?.remainingRefundableAmount;

  if (
    !isValidMoneyAmount(refundDue) ||
    !isValidMoneyAmount(remainingRefundableAmount)
  ) {
    return 0;
  }

  return Math.min(
    refundDue,
    remainingRefundableAmount
  );
}

export function canRecordRentalRefund(rental, payment) {
  return getMaximumRefundAmount(rental, payment) > 0;
}

export function addRentalDateDays(date, days) {
  const value = parseRentalDate(date);

  if (!value || !Number.isSafeInteger(days)) {
    return "";
  }

  value.setUTCDate(value.getUTCDate() + days);

  if (Number.isNaN(value.getTime())) {
    return "";
  }

  const result = value.toISOString().slice(0, 10);

  return isValidRentalDate(result) ? result : "";
}

export function isValidRentalDate(value) {
  return parseRentalDate(value) !== null;
}

export function calculateDateDifference(
  startDate,
  endDate
) {
  const start = parseRentalDate(startDate);
  const end = parseRentalDate(endDate);

  if (!start || !end) {
    return 0;
  }

  return Math.round(
    (end.getTime() - start.getTime()) / 86400000
  );
}


export function calculateExtensionEstimate(
  item,
  newDueDate,
  today = getBusinessToday()
) {
  if (
    !isValidRentalDate(item?.dueDate) ||
    !isValidRentalDate(newDueDate) ||
    !isValidRentalDate(today) ||
    newDueDate <= item.dueDate ||
    newDueDate < today ||
    !isValidDailyPrice(item.dailyPrice) ||
    !isValidLateFeeMultiplier(item.lateFeeMultiplier)
  ) {
    return null;
  }

  // Calculate extension duration
  const additionalDays = Math.max(
    0,
    calculateDateDifference(
      item.dueDate,
      newDueDate
    )
  );

  const overdueDays = Math.max(
    0,
    calculateDateDifference(
      item.dueDate,
      today
    )
  );

  const historicalOverdueDays = Math.max(
    0,
    overdueDays - 1
  );

  // Convert monetary values to integer units
  const dailyPriceCents =
    moneyToCents(item.dailyPrice);

  const multiplierHundredths =
    Math.round(item.lateFeeMultiplier * 100);

  // Calculate multiplier-based charges exactly
  // before rounding to whole cents
  const calculateChargeCents = (
    days,
    multiplier
  ) => {
    const numerator =
      BigInt(days) *
      BigInt(dailyPriceCents) *
      BigInt(multiplier);

    const roundedCents =
      (numerator + 50n) / 100n;

    if (
      roundedCents >
      BigInt(Number.MAX_SAFE_INTEGER)
    ) {
      return null;
    }

    return Number(roundedCents);
  };

  // Calculate additional scheduled rental cost
  const additionalBaseCostCents =
    additionalDays * dailyPriceCents;

  // Calculate historical late surcharge
  const newLateSurchargeCents =
    calculateChargeCents(
      historicalOverdueDays,
      multiplierHundredths - 100
    );

  if (
    !Number.isSafeInteger(additionalBaseCostCents) ||
    newLateSurchargeCents === null
  ) {
    return null;
  }

  // Retrieve or calculate the current late fee
  let currentLateFeeCents;

  if (item.cost?.currentLateFee != null) {
    if (!isValidMoneyAmount(item.cost.currentLateFee)) {
      return null;
    }

    currentLateFeeCents =
      moneyToCents(item.cost.currentLateFee);
  } else {
    currentLateFeeCents =
      calculateChargeCents(
        overdueDays,
        multiplierHundredths
      );
  }

  if (currentLateFeeCents === null) {
    return null;
  }

  // Validate the current item total
  const currentTotal = item.cost?.totalCost;

  if (!isValidMoneyAmount(currentTotal)) {
    return null;
  }

  const currentTotalCents =
    moneyToCents(currentTotal);

  if (currentLateFeeCents > currentTotalCents) {
    return null;
  }

  // Calculate the estimated financial adjustment
  const additionalCostCents =
    additionalBaseCostCents +
    newLateSurchargeCents;

  if (!Number.isSafeInteger(additionalCostCents)) {
    return null;
  }

  const costDifferenceCents =
    additionalCostCents -
    currentLateFeeCents;

  const estimatedTotalCents =
    currentTotalCents +
    costDifferenceCents;

  if (
    !Number.isSafeInteger(costDifferenceCents) ||
    !Number.isSafeInteger(estimatedTotalCents) ||
    estimatedTotalCents < 0
  ) {
    return null;
  }

  return {
    additionalDays,
    overdueDays,
    historicalOverdueDays,
    additionalBaseCost:
      additionalBaseCostCents / 100,
    newLateSurcharge:
      newLateSurchargeCents / 100,
    currentLateFee:
      currentLateFeeCents / 100,
    currentTotal,
    costDifference:
      costDifferenceCents / 100,
    estimatedTotal:
      estimatedTotalCents / 100,
  };
}


export const RENTAL_CANCELLATION_REASONS = [
  {
    value: "CustomerRequest",
    label: "Customer request",
  },
  {
    value: "NoShow",
    label: "Customer no-show",
  },
  {
    value: "EquipmentUnavailable",
    label: "Equipment unavailable",
  },
  {
    value: "CustomerRestricted",
    label: "Customer restricted",
  },
  {
    value: "BookingError",
    label: "Booking error",
  },
  {
    value: "Other",
    label: "Other",
  },
];

export function getCancellationReasonLabel(reason) {
  return (
    RENTAL_CANCELLATION_REASONS.find(
      (option) => option.value === reason
    )?.label ??
    reason ??
    "—"
  );
}

export function calculateCancellationEstimate(
  rental,
  items
) {
  if (
    !rental ||
    !Array.isArray(items) ||
    items.length === 0
  ) {
    return null;
  }

  const financialSummary =
    rental.financialSummary;

  const currentTotal =
    financialSummary?.totalCost ??
    rental.totalCost;

  const netPayments =
    financialSummary?.netPayments ??
    rental.netPayments;

  // Validate existing financial information
  if (
    !isValidMoneyAmount(currentTotal) ||
    !isValidMoneyAmount(netPayments)
  ) {
    return null;
  }

  const currentTotalCents =
    moneyToCents(currentTotal);

  const netPaymentsCents =
    moneyToCents(netPayments);

  // Calculate the combined cost of cancelled items
  let cancelledCostCents = 0;

  for (const item of items) {
    const itemCost = item?.cost?.totalCost;

    if (!isValidMoneyAmount(itemCost)) {
      return null;
    }

    cancelledCostCents +=
      moneyToCents(itemCost);

    if (
      !Number.isSafeInteger(cancelledCostCents)
    ) {
      return null;
    }
  }

  // Cancelled costs cannot exceed the rental total
  if (cancelledCostCents > currentTotalCents) {
    return null;
  }

  // Calculate the updated rental total
  const updatedTotalCents =
    currentTotalCents - cancelledCostCents;

  // Existing payments remain unchanged
  const outstandingBalanceCents = Math.max(
    0,
    updatedTotalCents - netPaymentsCents
  );

  const refundDueCents = Math.max(
    0,
    netPaymentsCents - updatedTotalCents
  );

  return {
    currentTotal,
    cancelledCost:
      cancelledCostCents / 100,
    updatedTotal:
      updatedTotalCents / 100,
    netPayments,
    outstandingBalance:
      outstandingBalanceCents / 100,
    refundDue:
      refundDueCents / 100,
  };
}

export const RENTAL_PAYMENT_METHODS = [
  {
    value: "Cash",
    label: "Cash",
  },
  {
    value: "DebitCard",
    label: "Debit card",
  },
  {
    value: "CreditCard",
    label: "Credit card",
  },
  {
    value: "ETransfer",
    label: "E-transfer",
  },
  {
    value: "Other",
    label: "Other",
  },
];

export function moneyToCents(value) {
  return Math.round(Number(value ?? 0) * 100);
}

export function isValidPaymentAmount(value, maximumAmount) {
  if (
    typeof value !== "string" &&
    typeof value !== "number"
  ) {
    return false;
  }

  const text = String(value).trim();

  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    return false;
  }

  if (!isValidMoneyAmount(maximumAmount)) {
    return false;
  }

  const amount = Number(text);

  if (!isValidMoneyAmount(amount)) {
    return false;
  }

  const cents = moneyToCents(amount);
  const maximumCents = moneyToCents(maximumAmount);

  return (
    cents > 0 &&
    cents <= maximumCents
  );
}

function parseFinancialEstimateAmount(value) {
  if (
    typeof value !== "string" &&
    typeof value !== "number"
  ) {
    return null;
  }

  const text = String(value).trim();

  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    return null;
  }

  const amount = Number(text);

  return isValidMoneyAmount(amount)
    ? amount
    : null;
}

export function calculatePaymentEstimate(rental, amount) {
  const summary = rental?.financialSummary;

  const parsedAmount =
    parseFinancialEstimateAmount(amount);

  if (
    !isValidMoneyAmount(summary?.totalCost) ||
    !isValidMoneyAmount(summary?.netPayments) ||
    parsedAmount === null
  ) {
    return null;
  }

  const totalCost =
    moneyToCents(summary.totalCost);

  const currentNetPayments =
    moneyToCents(summary.netPayments);

  const paymentAmount =
    moneyToCents(parsedAmount);

  const updatedNetPayments =
    currentNetPayments + paymentAmount;

  if (!Number.isSafeInteger(updatedNetPayments)) {
    return null;
  }

  const remainingBalance = Math.max(
    0,
    totalCost - updatedNetPayments
  );

  const paymentStatus =
    updatedNetPayments > totalCost
      ? "Overpaid"
      : totalCost === 0
        ? "NotRequired"
        : updatedNetPayments === 0
          ? "Unpaid"
          : updatedNetPayments < totalCost
            ? "PartiallyPaid"
            : "Paid";

  return {
    totalCost: totalCost / 100,
    currentNetPayments: currentNetPayments / 100,
    paymentAmount: paymentAmount / 100,
    updatedNetPayments: updatedNetPayments / 100,
    remainingBalance: remainingBalance / 100,
    paymentStatus,
  };
}

export function calculateRefundEstimate(rental, payment, amount) {
  const summary = rental?.financialSummary;

  const parsedAmount =
    parseFinancialEstimateAmount(amount);

  // Validate financial information
  if (
    !isValidMoneyAmount(summary?.totalCost) ||
    !isValidMoneyAmount(summary?.netPayments) ||
    !isValidMoneyAmount(summary?.totalRefunds) ||
    !isValidMoneyAmount(payment?.totalRefunded) ||
    !isValidMoneyAmount(payment?.remainingRefundableAmount) ||
    parsedAmount === null ||
    parsedAmount <= 0
  ) {
    return null;
  }

  // Convert monetary values to integer cents
  const totalCost =
    moneyToCents(summary.totalCost);

  const currentNetPayments =
    moneyToCents(summary.netPayments);

  const currentTotalRefunds =
    moneyToCents(summary.totalRefunds);

  const paymentRefunded =
    moneyToCents(payment.totalRefunded);

  const paymentRemaining =
    moneyToCents(payment.remainingRefundableAmount);

  const refundAmount =
    moneyToCents(parsedAmount);

  // Calculate the current rental refund due
  const currentRefundDue = Math.max(
    0,
    currentNetPayments - totalCost
  );

  // Reject inconsistent financial records
  if (
    paymentRefunded > currentTotalRefunds ||
    paymentRemaining > currentNetPayments
  ) {
    return null;
  }

  // Enforce both refundable limits
  if (
    refundAmount > currentRefundDue ||
    refundAmount > paymentRemaining
  ) {
    return null;
  }

  // Calculate updated financial values
  const updatedNetPayments =
    currentNetPayments - refundAmount;

  const updatedTotalRefunds =
    currentTotalRefunds + refundAmount;

  const updatedPaymentRefunded =
    paymentRefunded + refundAmount;

  // Protect against unsafe integer arithmetic
  if (
    !Number.isSafeInteger(updatedNetPayments) ||
    !Number.isSafeInteger(updatedTotalRefunds) ||
    !Number.isSafeInteger(updatedPaymentRefunded)
  ) {
    return null;
  }

  const remainingPaymentRefundable =
    paymentRemaining - refundAmount;

  const remainingRefundDue = Math.max(
    0,
    updatedNetPayments - totalCost
  );

  const outstandingBalance = Math.max(
    0,
    totalCost - updatedNetPayments
  );

  const paymentStatus =
    updatedNetPayments > totalCost
      ? "Overpaid"
      : totalCost === 0
        ? "NotRequired"
        : updatedNetPayments === 0
          ? "Unpaid"
          : updatedNetPayments < totalCost
            ? "PartiallyPaid"
            : "Paid";

  return {
    refundAmount: refundAmount / 100,
    updatedNetPayments: updatedNetPayments / 100,
    updatedTotalRefunds: updatedTotalRefunds / 100,
    updatedPaymentRefunded: updatedPaymentRefunded / 100,
    remainingPaymentRefundable:
      remainingPaymentRefundable / 100,
    remainingRefundDue: remainingRefundDue / 100,
    outstandingBalance: outstandingBalance / 100,
    paymentStatus,
  };
}