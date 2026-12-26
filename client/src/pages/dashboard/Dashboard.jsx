import { useEffect, useState } from "react";
import { CalendarDays, RefreshCw } from "lucide-react";

import DashboardStatistics from "../../components/dashboard/DashboardStatistics";
import DashboardReturns from "../../components/dashboard/DashboardReturns";
import DashboardInventory from "../../components/dashboard/DashboardInventory";
import DashboardReservations from "../../components/dashboard/DashboardReservations";
import DashboardFinancials from "../../components/dashboard/DashboardFinancials";

import LoadingState from "../../components/common/LoadingState";
import ErrorMessage from "../../components/common/ErrorMessage";

import { getDashboard } from "../../services/dashboardApi";

import "./Dashboard.css";

function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      try {
        const data = await getDashboard();

        if (!cancelled) {
          setDashboard(data);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.message || "Failed to load dashboard."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  function handleRefresh() {
    setRefreshKey((previous) => previous + 1);
  }

  const businessDate = dashboard
    ? new Date(
      `${dashboard.businessDate}T00:00:00`
    ).toLocaleDateString("en-CA", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
    : new Date().toLocaleDateString("en-CA", {
      timeZone: "America/Toronto",
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  const lastUpdated = dashboard
    ? new Date(dashboard.generatedAt).toLocaleTimeString(
      "en-CA",
      {
        timeZone: "America/Toronto",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
      }
    )
    : null;

  return (
    <main className="dashboard">
      <section className="dashboard-banner">
        <div className="dashboard-banner-content">
          <p className="dashboard-eyebrow">
            Operations overview
          </p>

          <h1>Rental dashboard</h1>

          <p className="dashboard-subtitle">
            Monitor inventory and daily rental operations.
          </p>
        </div>

        <div className="dashboard-banner-actions">
          <div className="dashboard-date">
            <CalendarDays
              size={16}
              aria-hidden="true"
            />

            <span>{businessDate}</span>
          </div>

          <button
            type="button"
            className="dashboard-refresh-button"
            onClick={handleRefresh}
            disabled={loading}
          >
            <RefreshCw
              size={16}
              className={loading ? "is-spinning" : ""}
              aria-hidden="true"
            />

            {loading ? "Refreshing..." : "Refresh"}
          </button>
        </div>
      </section>

      {error && (
        <ErrorMessage
          message={error}
          onRetry={handleRefresh}
          loading={loading}
        />
      )}

      {loading && !dashboard && (
        <LoadingState message="Loading dashboard..." />
      )}

      {dashboard && (
        <div
          className="dashboard-content"
          aria-busy={loading}
        >
          <DashboardStatistics
            statistics={dashboard.statistics}
          />

          <div className="dashboard-details">
            <DashboardReturns
              returns={dashboard.upcomingReturns}
            />

            <DashboardInventory
              inventory={dashboard.inventoryByCategory}
              totalEquipmentUnits={
                dashboard.statistics.totalEquipmentUnits
              }
              availableEquipmentUnits={
                dashboard.statistics.availableEquipmentUnits
              }
            />

            <DashboardReservations
              reservations={dashboard.upcomingReservations}
            />

            <DashboardFinancials
              financials={dashboard.financialOverview}
            />
          </div>

          <div
            className="dashboard-update-info"
            role="status"
          >
            {loading
              ? "Updating dashboard..."
              : error
                ? `Showing previously loaded data · ${lastUpdated} ET`
                : `Last updated at ${lastUpdated} ET`}
          </div>
        </div>
      )}
    </main>
  );
}

export default Dashboard;
