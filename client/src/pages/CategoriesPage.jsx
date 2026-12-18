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

import "./EquipmentPage.css";
import "./EquipmentDetailsPage.css";
import "./CategoriesPage.css";

function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  const [showCategoryForm, setShowCategoryForm] =
    useState(false);

  const [selectedCategory, setSelectedCategory] =
    useState(null);

  const [categoryToDelete, setCategoryToDelete] =
    useState(null);

  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function fetchCategories() {
      try {
        const data = await getCategories();

        if (!cancelled) {
          setCategories(data);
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

  function handleRefresh() {
    setLoading(true);
    setError("");
    setRefreshKey((previous) => previous + 1);
  }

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
    handleRefresh();
  }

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
      handleRefresh();
    } catch (error) {
      setDeleteError(error.message);
    } finally {
      setDeleting(false);
    }
  }

  const filteredCategories = categories.filter(
    (category) =>
      category.name
        .toLowerCase()
        .includes(search.trim().toLowerCase())
  );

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
            <RefreshCw size={18} />
          </button>

          <button
            type="button"
            className="equipment-primary-button"
            onClick={handleAddCategory}
            disabled={loading || Boolean(error)}
          >
            <Plus size={18} />
            Add category
          </button>
        </div>
      </header>

      {/* Loading */}
      {loading && (
        <div className="equipment-message">
          Loading categories...
        </div>
      )}

      {/* Error */}
      {!loading && error && (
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
          >
            <RefreshCw size={17} />
            Try again
          </button>
        </>
      )}

      {!loading && !error && (
        <section className="equipment-inventory">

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
                    setSearch(event.target.value)
                  }
                />
              </div>

              {search && (
                <button
                  type="button"
                  className="equipment-clear-filters"
                  onClick={() => setSearch("")}
                >
                  <X size={16} />
                  Clear search
                </button>
              )}
            </div>
          )}

          {/* Categories table */}
          {categories.length === 0 ? (
            <div className="equipment-empty">
              <Folder size={36} />

              <h3>No categories</h3>

              <p>
                Add your first category to organize
                your equipment inventory.
              </p>
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="equipment-empty">
              <SearchX size={36} />

              <h3>No matching categories</h3>

              <p>
                Try searching for a different category.
              </p>

              <button
                type="button"
                className="equipment-clear-filters"
                onClick={() => setSearch("")}
              >
                Clear search
              </button>
            </div>
          ) : (
            <CategoryTable
              categories={filteredCategories}
              onEdit={handleEditCategory}
              onDelete={handleSelectDelete}
            />
          )}

          {/* Inventory footer */}
          <div className="equipment-inventory-footer">
            Showing {filteredCategories.length} of{" "}
            {categories.length} categories
          </div>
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