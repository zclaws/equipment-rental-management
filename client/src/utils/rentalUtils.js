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
  if (!startDate || !dueDate || dueDate < startDate) {
    return 0;
  }

  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${dueDate}T00:00:00Z`);

  return Math.floor((end - start) / 86400000) + 1;
}

export function calculateEstimatedCost(
  dailyPrice,
  startDate,
  dueDate
) {
  const days = calculateRentalDays(startDate, dueDate);

  return Math.round(Number(dailyPrice) * 100) * days / 100;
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
  const totalCents = draftItems.reduce((total, item) => {
    const days = calculateRentalDays(
      item.startDate,
      item.dueDate
    );

    const dailyPriceCents = Math.round(
      Number(item.dailyPrice) * 100
    );

    return total + dailyPriceCents * days;
  }, 0);

  return totalCents / 100;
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

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export function formatRentalDate(value) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "UTC",
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(`${value}T00:00:00Z`));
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
  return (
    (rental?.financialSummary?.outstandingBalance ?? 0) > 0
  );
}

export function getMaximumRefundAmount(rental, payment) {
  return Math.max(
    0,
    Math.min(
      rental?.financialSummary?.refundDue ?? 0,
      payment?.remainingRefundableAmount ?? 0
    )
  );
}

export function canRecordRentalRefund(rental, payment) {
  return getMaximumRefundAmount(rental, payment) > 0;
}

export function addRentalDateDays(date, days) {
  const value = new Date(`${date}T00:00:00Z`);

  value.setUTCDate(value.getUTCDate() + days);

  return value.toISOString().slice(0, 10);
}

export function calculateDateDifference(
  startDate,
  endDate
) {
  if (!startDate || !endDate) {
    return 0;
  }

  return Math.round(
    (
      Date.parse(`${endDate}T00:00:00Z`) -
      Date.parse(`${startDate}T00:00:00Z`)
    ) / 86400000
  );
}

export function calculateExtensionEstimate(
  item,
  newDueDate,
  today = getBusinessToday()
) {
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

  const dailyPrice = Number(item.dailyPrice);

  const lateFeeMultiplier = Number(
    item.lateFeeMultiplier
  );

  const roundMoney = (amount) =>
    Math.round((amount + Number.EPSILON) * 100) / 100;

  const additionalBaseCost = roundMoney(
    additionalDays * dailyPrice
  );

  const newLateSurcharge = roundMoney(
    historicalOverdueDays *
    dailyPrice *
    (lateFeeMultiplier - 1)
  );

  const currentLateFee =
    item.cost?.currentLateFee ??
    roundMoney(
      overdueDays *
      dailyPrice *
      lateFeeMultiplier
    );

  const currentTotal =
    item.cost?.totalCost ?? 0;

  const costDifference = roundMoney(
    additionalBaseCost +
    newLateSurcharge -
    currentLateFee
  );

  const estimatedTotal = roundMoney(
    currentTotal + costDifference
  );

  return {
    additionalDays,
    overdueDays,
    historicalOverdueDays,
    additionalBaseCost,
    newLateSurcharge,
    currentLateFee,
    currentTotal,
    costDifference,
    estimatedTotal,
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
  const toCents = (value) =>
    Math.round(Number(value ?? 0) * 100);

  const financialSummary =
    rental.financialSummary;

  const currentTotal = toCents(
    financialSummary?.totalCost ??
    rental.totalCost
  );

  const cancelledCost = items.reduce(
    (total, item) =>
      total +
      toCents(item.cost?.totalCost),
    0
  );

  const updatedTotal = Math.max(
    0,
    currentTotal - cancelledCost
  );

  const netPayments = toCents(
    financialSummary?.netPayments ??
    rental.netPayments
  );

  const outstandingBalance = Math.max(
    0,
    updatedTotal - netPayments
  );

  const refundDue = Math.max(
    0,
    netPayments - updatedTotal
  );

  return {
    currentTotal: currentTotal / 100,
    cancelledCost: cancelledCost / 100,
    updatedTotal: updatedTotal / 100,
    netPayments: netPayments / 100,
    outstandingBalance: outstandingBalance / 100,
    refundDue: refundDue / 100,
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

export function isValidPaymentAmount(
  value,
  maximumAmount
) {
  const text = String(value).trim();

  if (!/^\d+(\.\d{1,2})?$/.test(text)) {
    return false;
  }

  const amount = Number(text);
  const cents = moneyToCents(amount);
  const maximumCents = moneyToCents(maximumAmount);

  return (
    Number.isFinite(amount) &&
    Number.isSafeInteger(cents) &&
    cents > 0 &&
    cents <= maximumCents
  );
}

export function calculatePaymentEstimate(
  rental,
  amount
) {
  const summary = rental.financialSummary;

  const totalCost = moneyToCents(
    summary.totalCost
  );

  const currentNetPayments = moneyToCents(
    summary.netPayments
  );

  const paymentAmount = moneyToCents(amount);

  const updatedNetPayments =
    currentNetPayments + paymentAmount;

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

export function calculateRefundEstimate(
  rental,
  payment,
  amount
) {
  const summary = rental.financialSummary;

  const totalCost = moneyToCents(
    summary.totalCost
  );

  const currentNetPayments = moneyToCents(
    summary.netPayments
  );

  const currentTotalRefunds = moneyToCents(
    summary.totalRefunds
  );

  const paymentRefunded = moneyToCents(
    payment.totalRefunded
  );

  const paymentRemaining = moneyToCents(
    payment.remainingRefundableAmount
  );

  const refundAmount = moneyToCents(amount);

  const updatedNetPayments =
    currentNetPayments - refundAmount;

  const updatedTotalRefunds =
    currentTotalRefunds + refundAmount;

  const updatedPaymentRefunded =
    paymentRefunded + refundAmount;

  const remainingPaymentRefundable = Math.max(
    0,
    paymentRemaining - refundAmount
  );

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

    updatedNetPayments:
      updatedNetPayments / 100,

    updatedTotalRefunds:
      updatedTotalRefunds / 100,

    updatedPaymentRefunded:
      updatedPaymentRefunded / 100,

    remainingPaymentRefundable:
      remainingPaymentRefundable / 100,

    remainingRefundDue:
      remainingRefundDue / 100,

    outstandingBalance:
      outstandingBalance / 100,

    paymentStatus,
  };
}