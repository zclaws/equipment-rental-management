import {
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  CircleDollarSign,
} from "lucide-react";

import { formatCurrency } from "../../utils/formatCurrency";

function DashboardFinancials({ financials }) {
  const periodLabel = new Date(
    `${financials.periodStart}T00:00:00`
  ).toLocaleDateString("en-CA", {
    month: "long",
    year: "numeric",
  });

  return (
    <section className="dashboard-panel">
      <div className="dashboard-panel-header">
        <h2>Financial overview</h2>
        <p>{periodLabel}</p>
      </div>

      <div className="dashboard-financials">
        <div className="financial-row">
          <div className="financial-label">
            <div className="financial-icon positive">
              <ArrowDownLeft size={18} aria-hidden="true" />
            </div>

            <span>Payments received</span>
          </div>

          <strong className="financial-value">
            {formatCurrency(financials.paymentsReceived)}
          </strong>
        </div>

        <div className="financial-row">
          <div className="financial-label">
            <div className="financial-icon negative">
              <ArrowUpRight size={18} aria-hidden="true" />
            </div>

            <span>Refunds issued</span>
          </div>

          <strong className="financial-value">
            {formatCurrency(financials.refundsIssued)}
          </strong>
        </div>

        <div className="financial-row financial-net">
          <div className="financial-label">
            <div className="financial-icon">
              <Wallet size={18} aria-hidden="true" />
            </div>

            <span>Net payments</span>
          </div>

          <strong
            className={`financial-value ${
              financials.netPayments < 0
                ? "negative"
                : financials.netPayments > 0
                  ? "positive"
                  : ""
            }`}
          >
            {formatCurrency(financials.netPayments)}
          </strong>
        </div>

        <div className="financial-outstanding">
          <div className="financial-row">
            <div className="financial-label">
              <div className="financial-icon outstanding">
                <CircleDollarSign
                  size={18}
                  aria-hidden="true"
                />
              </div>

              <span>Outstanding balance</span>
            </div>

            <strong
              className={`financial-value ${
                financials.outstandingBalance > 0
                  ? "outstanding"
                  : ""
              }`}
            >
              {formatCurrency(financials.outstandingBalance)}
            </strong>
          </div>

          <p className="financial-note">
            Across all rentals, including estimated charges.
          </p>
        </div>
      </div>
    </section>
  );
}

export default DashboardFinancials;
