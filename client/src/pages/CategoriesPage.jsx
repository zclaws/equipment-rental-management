import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ArrowLeft,
  Plus,
  RefreshCw,
  Search,
  SearchX,
  Folder,
  X
} from "lucide-react";

import {
  getCategories,
  deleteCategory
} from "../services/equipmentApi";

import CategoryForm from "../components/equipment/CategoryForm";
import CategoryTable from "../components/equipment/CategoryTable";
import ConfirmationDialog from "../components/ConfirmationDialog";
import Pagination from "../components/Pagination";

import "./EquipmentPage.css";
import "./EquipmentDetailsPage.css";
import "./CategoriesPage.css";

function CategoriesPage() {
  // Category data
  const [categories, setCategories] = useState([]);

  // Search
  const [search, setSearch] = useState("");

  // Sorting
  const [sortBy, setSortBy] = useState("name");
  const [sortDescending, setSortDescending] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Loading and errors
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  // Category form
  const [showCategoryForm, setShowCategoryForm] =
    useState(false);

  const [selectedCategory, setSelectedCategory] =
    useState(null);

  // Delete confirmation
  const [categoryToDelete, setCategoryToDelete] =
    useState(null);

  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Fetch all categories
  useEffect(() => {
    let cancelled = false;

    async function fetchCategories() {
      try {
        const data = await getCategories();

        if (!cancelled) {
          setCategories(data);
          setHasLoaded(true);
          setError("");
        }
      } catch (error) {
        if (!cancelled) {
          setError(error.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchCategories();

    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  // Refresh handler
  function handleRefresh() {
    setLoading(true);
    setError("");
    setRefreshKey((previous) => previous + 1);
  }

  // Search handlers
  function handleSearchChange(value) {
    setSearch(value);
    setPage(1);
  }

  function handleClearSearch() {
    setSearch("");
    setPage(1);
  }

  // Sorting handler
  function handleSort(field) {
    if (sortBy === field) {
      setSortDescending((previous) => !previous);
    } else {
      setSortBy(field);

      // Equipment count defaults to highest first
      setSortDescending(field === "equipmentCount");
    }

    setPage(1);
  }

  // Pagination handlers
  function handlePageChange(newPage) {
    if (
      newPage < 1 ||
      newPage > totalPages ||
      newPage === currentPage
    ) {
      return;
    }

    setPage(newPage);
  }

  function handlePageSizeChange(newPageSize) {
    if (newPageSize === pageSize) {
      return;
    }

    setPageSize(newPageSize);
    setPage(1);
  }

  // Category form handlers
  function handleAddCategory() {
    setSelectedCategory(null);
    setShowCategoryForm(true);
  }

  function handleEditCategory(category) {
    setSelectedCategory(category);
    setShowCategoryForm(true);
  }

  function handleCloseCategoryForm() {
    setShowCategoryForm(false);
    setSelectedCategory(null);
  }

  function handleCategorySaved() {
    handleCloseCategoryForm();
    setPage(1);
    handleRefresh();
  }

  // Delete handlers
  function handleSelectDelete(category) {
    if (category.equipmentCount > 0) {
      return;
    }

    setDeleteError("");
    setCategoryToDelete(category);
  }

  function handleCloseDeleteDialog() {
    if (!deleting) {
      setCategoryToDelete(null);
      setDeleteError("");
    }
  }

  async function handleConfirmDelete() {
    if (!categoryToDelete || deleting) {
      return;
    }

    setDeleting(true);
    setDeleteError("");

    try {
      await deleteCategory(categoryToDelete.id);

      setCategoryToDelete(null);
      setPage(currentPage);
      handleRefresh();
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setDeleting(false);
    }
  }

  // Step 1: Search and filter
  const filteredCategories = categories.filter(
    (category) =>
      category.name
        .toLowerCase()
        .includes(search.trim().toLowerCase())
  );

  // Step 2: Sort matching categories
  const sortedCategories = [...filteredCategories].sort(
    (a, b) => {
      let comparison = 0;

      if (sortBy === "equipmentCount") {
        comparison = a.equipmentCount - b.equipmentCount;
      } else {
        comparison = a.name.localeCompare(
          b.name,
          "en",
          { sensitivity: "base" }
        );
      }

      if (comparison !== 0) {
        return sortDescending
          ? -comparison
          : comparison;
      }

      // Keep sorting consistent when values are equal
      return (
        a.name.localeCompare(
          b.name,
          "en",
          { sensitivity: "base" }
        ) || a.id - b.id
      );
    }
  );

  // Step 3: Calculate pagination
  const totalCount = sortedCategories.length;

  const totalPages = Math.ceil(
    totalCount / pageSize
  );

  const currentPage = Math.min(
    page,
    Math.max(1, totalPages)
  );

  // Step 4: Select records for the current page
  const paginatedCategories = sortedCategories.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const isInitialLoading = !hasLoaded && loading;

  return (
    <main className="equipment-page categories-page">

      {/* Back navigation */}
      <Link
        to="/equipment"
        className="equipment-back-link"
      >
        <ArrowLeft size={17} />
        Back to equipment
      </Link>

      {/* Page header */}
      <header className="equipment-page-header">
        <div>
          <h1>Categories</h1>

          <p>
            Organize equipment into inventory categories.
          </p>
        </div>

        <div className="equipment-header-actions">
          <button
            type="button"
            className="equipment-secondary-button"
            onClick={handleRefresh}
            disabled={loading}
            title="Refresh categories"
            aria-label="Refresh categories"
          >
            <RefreshCw
              size={18}
              className={
                loading
                  ? "equipment-refresh-spinning"
                  : ""
              }
            />
          </button>

          <button
            type="button"
            className="equipment-primary-button"
            onClick={handleAddCategory}
            disabled={
              loading ||
              !hasLoaded ||
              Boolean(error)
            }
          >
            <Plus size={18} />
            Add category
          </button>
        </div>
      </header>

      {/* Initial loading */}
      {isInitialLoading && (
        <div className="equipment-message">
          Loading categories...
        </div>
      )}

      {/* Error */}
      {error && (
        <>
          <div
            className="equipment-error"
            role="alert"
          >
            {error}
          </div>

          <button
            type="button"
            className="equipment-secondary-button"
            onClick={handleRefresh}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Try again
          </button>
        </>
      )}

      {hasLoaded && (
        <section
          className="equipment-inventory"
          aria-busy={loading}
        >

          {/* Inventory header */}
          <div className="equipment-inventory-header">
            <div>
              <h2>Equipment categories</h2>

              <p>
                View and manage your inventory categories.
              </p>
            </div>

            <span className="equipment-type-count">
              {categories.length}{" "}
              {categories.length === 1
                ? "category"
                : "categories"}
            </span>
          </div>

          {/* Search */}
          {categories.length > 0 && (
            <div className="equipment-filters">
              <div className="equipment-search">
                <Search size={18} />

                <input
                  type="search"
                  placeholder="Search categories..."
                  aria-label="Search categories"
                  value={search}
                  onChange={(event) =>
                    handleSearchChange(event.target.value)
                  }
                />
              </div>

              {search && (
                <button
                  type="button"
                  className="equipment-clear-filters"
                  onClick={handleClearSearch}
                >
                  <X size={16} />
                  Clear search
                </button>
              )}
            </div>
          )}

          {/* Categories table */}
          <div
            className={`equipment-table-content ${
              loading || error
                ? "is-loading"
                : ""
            }`}
            inert={loading || Boolean(error)}
          >
            {categories.length === 0 ? (
              <div className="equipment-empty">
                <Folder size={36} />

                <h3>No categories</h3>

                <p>
                  Add your first category to organize
                  your equipment inventory.
                </p>
              </div>
            ) : totalCount === 0 ? (
              <div className="equipment-empty">
                <SearchX size={36} />

                <h3>No matching categories</h3>

                <p>
                  Try searching for a different category.
                </p>

                <button
                  type="button"
                  className="equipment-clear-filters"
                  onClick={handleClearSearch}
                >
                  Clear search
                </button>
              </div>
            ) : (
              <CategoryTable
                categories={paginatedCategories}
                sortBy={sortBy}
                sortDescending={sortDescending}
                onSort={handleSort}
                onEdit={handleEditCategory}
                onDelete={handleSelectDelete}
              />
            )}
          </div>

          {/* Pagination */}
          {categories.length > 0 && (
            <Pagination
              page={currentPage}
              pageSize={pageSize}
              totalCount={totalCount}
              totalPages={totalPages}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              loading={loading || Boolean(error)}
            />
          )}
        </section>
      )}

      {/* Add and edit category form */}
      {showCategoryForm && (
        <CategoryForm
          category={selectedCategory}
          onClose={handleCloseCategoryForm}
          onSuccess={handleCategorySaved}
        />
      )}

      {/* Delete confirmation */}
      {categoryToDelete && (
        <ConfirmationDialog
          title="Delete category?"
          message={
            `Are you sure you want to permanently delete ` +
            `${categoryToDelete.name}? ` +
            "This action cannot be undone."
          }
          confirmLabel="Delete category"
          variant="danger"
          submitting={deleting}
          error={deleteError}
          onClose={handleCloseDeleteDialog}
          onConfirm={handleConfirmDelete}
        />
      )}

    </main>
  );
}

export default CategoriesPage;