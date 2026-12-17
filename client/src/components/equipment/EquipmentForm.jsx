
import { useEffect, useRef, useState } from "react";
import { X, Info, Plus } from "lucide-react";

import {
  createEquipment,
  updateEquipment,
  createCategory
} from "../../services/equipmentApi";

import "./EquipmentForm.css";

const CONDITIONS = [
  "Excellent",
  "Good",
  "Fair",
  "Poor",
  "Damaged"
];

function EquipmentForm({
  equipment = null,
  categories,
  onClose,
  onSuccess
}) {
  const isEditing = equipment !== null;
  const dialogRef = useRef(null);

  const [formData, setFormData] = useState({
    name: equipment?.name ?? "",
    categoryId: equipment?.categoryId ?? "",
    dailyPrice: equipment?.dailyPrice ?? "",
    description: equipment?.description ?? "",

    initialQuantity: 0,
    initialCondition: "Good",
    purchaseDate: "",
    purchasePrice: "",
    unitNotes: ""
  });

  const [createdCategories, setCreatedCategories] = useState([]);
  const [showCategoryForm, setShowCategoryForm] = useState(false);

  const [categoryData, setCategoryData] = useState({
    name: "",
    description: ""
  });

  const [submitting, setSubmitting] = useState(false);
  const [creatingCategory, setCreatingCategory] = useState(false);

  const [error, setError] = useState("");
  const [categoryError, setCategoryError] = useState("");

  const busy = submitting || creatingCategory;

  const availableCategories = [
    ...new Map(
      [...categories, ...createdCategories].map((category) => [
        category.id,
        category
      ])
    ).values()
  ].sort((a, b) => a.name.localeCompare(b.name));

  const initialQuantity = Number(formData.initialQuantity);

  const requiresMaintenance =
    formData.initialCondition === "Poor" ||
    formData.initialCondition === "Damaged";

  const availableQuantity =
    requiresMaintenance ? 0 : initialQuantity;

  const maintenanceQuantity =
    requiresMaintenance ? initialQuantity : 0;

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => {
      dialog.close();
    };
  }, []);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value
    }));
  }

  function handleCategoryChange(event) {
    const value = event.target.value;

    if (value === "new") {
      setShowCategoryForm(true);
      setCategoryError("");
      return;
    }

    setFormData((previous) => ({
      ...previous,
      categoryId: value
    }));

    setShowCategoryForm(false);
    setCategoryError("");
  }

  function handleCategoryInput(event) {
    const { name, value } = event.target;

    setCategoryData((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  function closeCategoryForm() {
    setShowCategoryForm(false);
    setCategoryError("");

    setCategoryData({
      name: "",
      description: ""
    });
  }

  async function handleCreateCategory() {
    setCategoryError("");

    const name = categoryData.name.trim();
    const description = categoryData.description.trim();

    if (!name) {
      setCategoryError("Category name is required.");
      return;
    }

    if (name.length > 100) {
      setCategoryError(
        "Category name cannot exceed 100 characters."
      );
      return;
    }

    if (description.length > 500) {
      setCategoryError(
        "Category description cannot exceed 500 characters."
      );
      return;
    }

    setCreatingCategory(true);

    try {
      const category = await createCategory({
        name,
        description: description || null
      });

      setCreatedCategories((previous) => [
        ...previous,
        category
      ]);

      setFormData((previous) => ({
        ...previous,
        categoryId: String(category.id)
      }));

      closeCategoryForm();
    } catch (error) {
      setCategoryError(error.message);
    } finally {
      setCreatingCategory(false);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (busy || showCategoryForm) {
      return;
    }

    setError("");

    if (!formData.name.trim()) {
      setError("Equipment name is required.");
      return;
    }

    if (!formData.categoryId) {
      setError("Please select a category.");
      return;
    }

    if (
      formData.dailyPrice === "" ||
      !Number.isFinite(Number(formData.dailyPrice)) ||
      Number(formData.dailyPrice) < 0 ||
      Number(formData.dailyPrice) > 99999999.99
    ) {
      setError("Please enter a valid daily rental rate.");
      return;
    }

    const request = {
      name: formData.name.trim(),
      categoryId: Number(formData.categoryId),
      dailyPrice: Number(formData.dailyPrice),
      description: formData.description.trim() || null,
      isActive: equipment?.isActive ?? true
    };

    if (!isEditing) {
      if (
        formData.initialQuantity === "" ||
        !Number.isInteger(initialQuantity) ||
        initialQuantity < 0 ||
        initialQuantity > 100
      ) {
        setError(
          "Initial quantity must be a whole number between 0 and 100."
        );
        return;
      }

      if (
        initialQuantity > 0 &&
        formData.purchasePrice !== "" &&
        (
          !Number.isFinite(Number(formData.purchasePrice)) ||
          Number(formData.purchasePrice) < 0 ||
          Number(formData.purchasePrice) > 99999999.99
        )
      ) {
        setError("Please enter a valid purchase price.");
        return;
      }

      request.initialQuantity = initialQuantity;

      if (initialQuantity > 0) {
        request.initialCondition = formData.initialCondition;

        request.purchaseDate =
          formData.purchaseDate || null;

        request.purchasePrice =
          formData.purchasePrice === ""
            ? null
            : Number(formData.purchasePrice);

        request.unitNotes =
          formData.unitNotes.trim() || null;
      }
    }

    setSubmitting(true);

    try {
      if (isEditing) {
        await updateEquipment(equipment.id, request);
      } else {
        await createEquipment(request);
      }

      onSuccess();
    } catch (error) {
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleClose() {
    if (!busy) {
      onClose();
    }
  }

  function handleCancel(event) {
    event.preventDefault();
    handleClose();
  }

  return (
    <dialog
      ref={dialogRef}
      className="equipment-form-dialog"
      onCancel={handleCancel}
      aria-labelledby="equipment-form-title"
    >
      <form
        className="equipment-form"
        onSubmit={handleSubmit}
      >
        {/* Header */}

        <div className="equipment-form-header">
          <div>
            <span className="equipment-form-eyebrow">
              INVENTORY
            </span>

            <h2 id="equipment-form-title">
              {isEditing
                ? "Edit equipment"
                : "Add equipment"}
            </h2>

            <p>
              {isEditing
                ? "Update equipment product information."
                : "Create a gear record and set its starting stock."}
            </p>
          </div>

          <button
            type="button"
            className="equipment-form-close"
            onClick={handleClose}
            disabled={busy}
            aria-label="Close form"
          >
            <X size={22} />
          </button>
        </div>

        {/* Scrollable form body */}

        <div className="equipment-form-body">

          {/* Equipment name */}

          <div className="equipment-form-field">
            <label htmlFor="equipment-name">
              Equipment name *
            </label>

            <input
              id="equipment-name"
              name="name"
              type="text"
              placeholder="e.g. 4-Person Tent"
              value={formData.name}
              onChange={handleChange}
              maxLength={150}
              disabled={busy}
              required
            />
          </div>

          {/* Category */}

          <div className="equipment-form-field">
            <label htmlFor="equipment-category">
              Category *
            </label>

            <select
              id="equipment-category"
              name="categoryId"
              value={
                showCategoryForm
                  ? "new"
                  : formData.categoryId
              }
              onChange={handleCategoryChange}
              disabled={busy}
              required
            >
              <option value="">
                Select a category
              </option>

              {availableCategories.map((category) => (
                <option
                  key={category.id}
                  value={category.id}
                >
                  {category.name}
                </option>
              ))}

              <option value="new">
                + Create new category
              </option>
            </select>
          </div>

          {/* Inline category creation */}

          {showCategoryForm && (
            <div className="equipment-form-category-panel">

              <div className="equipment-form-panel-header">
                <h3>New category</h3>

                <button
                  type="button"
                  className="equipment-form-close"
                  onClick={closeCategoryForm}
                  disabled={busy}
                  aria-label="Cancel category creation"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="equipment-form-field">
                <label htmlFor="new-category-name">
                  Category name *
                </label>

                <input
                  id="new-category-name"
                  name="name"
                  type="text"
                  placeholder="e.g. Cycling"
                  value={categoryData.name}
                  onChange={handleCategoryInput}
                  maxLength={100}
                  disabled={busy}
                />
              </div>

              <div className="equipment-form-field">
                <label htmlFor="new-category-description">
                  Description (optional)
                </label>

                <textarea
                  id="new-category-description"
                  name="description"
                  placeholder="Describe this category..."
                  value={categoryData.description}
                  onChange={handleCategoryInput}
                  maxLength={500}
                  rows={2}
                  disabled={busy}
                />
              </div>

              {categoryError && (
                <div
                  className="equipment-form-error"
                  role="alert"
                >
                  {categoryError}
                </div>
              )}

              <div className="equipment-form-category-actions">
                <button
                  type="button"
                  className="equipment-form-cancel"
                  onClick={closeCategoryForm}
                  disabled={busy}
                >
                  Cancel
                </button>

                <button
                  type="button"
                  className="equipment-form-submit"
                  onClick={handleCreateCategory}
                  disabled={busy}
                >
                  <Plus size={16} />

                  {creatingCategory
                    ? "Creating..."
                    : "Create category"}
                </button>
              </div>

            </div>
          )}

          {/* Daily rental rate */}

          <div className="equipment-form-field">
            <label htmlFor="equipment-price">
              Daily rental rate (CAD) *
            </label>

            <div className="equipment-form-price">
              <span>$</span>

              <input
                id="equipment-price"
                name="dailyPrice"
                type="number"
                min="0"
                max="99999999.99"
                step="0.01"
                placeholder="0.00"
                value={formData.dailyPrice}
                onChange={handleChange}
                disabled={busy}
                required
              />

              <span className="equipment-form-price-suffix">
                / day
              </span>
            </div>
          </div>

          {/* Equipment description */}

          <div className="equipment-form-field">
            <label htmlFor="equipment-description">
              Description (optional)
            </label>

            <textarea
              id="equipment-description"
              name="description"
              placeholder="Equipment specifications and details..."
              rows={3}
              maxLength={1000}
              value={formData.description}
              onChange={handleChange}
              disabled={busy}
            />

            <span className="equipment-form-character-count">
              {formData.description.length} / 1000
            </span>
          </div>

          {/* Initial stock - creation only */}

          {!isEditing && (
            <section className="equipment-form-section">

              <div className="equipment-form-section-heading">
                <h3>Initial stock</h3>

                <p>
                  Add physical units now, or add them later.
                </p>
              </div>

              <div className="equipment-form-field">
                <label htmlFor="equipment-initial-quantity">
                  Initial quantity
                </label>

                <input
                  id="equipment-initial-quantity"
                  name="initialQuantity"
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  value={formData.initialQuantity}
                  onChange={handleChange}
                  disabled={busy}
                  required
                />

                <span className="equipment-form-hint">
                  Maximum 100 units per request.
                </span>
              </div>

              {initialQuantity > 0 && (
                <>
                  <div className="equipment-form-field">
                    <label htmlFor="equipment-initial-condition">
                      Initial condition
                    </label>

                    <select
                      id="equipment-initial-condition"
                      name="initialCondition"
                      value={formData.initialCondition}
                      onChange={handleChange}
                      disabled={busy}
                    >
                      {CONDITIONS.map((condition) => (
                        <option
                          key={condition}
                          value={condition}
                        >
                          {condition}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="equipment-form-grid">

                    <div className="equipment-form-field">
                      <label htmlFor="equipment-purchase-date">
                        Purchase date
                      </label>

                      <input
                        id="equipment-purchase-date"
                        name="purchaseDate"
                        type="date"
                        value={formData.purchaseDate}
                        onChange={handleChange}
                        disabled={busy}
                      />
                    </div>

                    <div className="equipment-form-field">
                      <label htmlFor="equipment-purchase-price">
                        Cost per unit (CAD)
                      </label>

                      <div className="equipment-form-price">
                        <span>$</span>

                        <input
                          id="equipment-purchase-price"
                          name="purchasePrice"
                          type="number"
                          min="0"
                          max="99999999.99"
                          step="0.01"
                          placeholder="0.00"
                          value={formData.purchasePrice}
                          onChange={handleChange}
                          disabled={busy}
                        />
                      </div>
                    </div>

                  </div>

                  <div className="equipment-form-field">
                    <label htmlFor="equipment-unit-notes">
                      Unit notes (optional)
                    </label>

                    <textarea
                      id="equipment-unit-notes"
                      name="unitNotes"
                      placeholder="Notes shared by all initial units..."
                      rows={2}
                      maxLength={1000}
                      value={formData.unitNotes}
                      onChange={handleChange}
                      disabled={busy}
                    />

                    <span className="equipment-form-character-count">
                      {formData.unitNotes.length} / 1000
                    </span>
                  </div>

                  {/* Calculated inventory summary */}

                  <div
                    className="equipment-form-stock-summary"
                    aria-live="polite"
                  >
                    <div className="equipment-form-summary-row">
                      <span>Total units</span>
                      <strong>{initialQuantity}</strong>
                    </div>

                    <div className="equipment-form-summary-row">
                      <span>Available units</span>

                      <strong className="equipment-form-available">
                        {availableQuantity}
                      </strong>
                    </div>

                    <div className="equipment-form-summary-row">
                      <span>Maintenance units</span>

                      <strong className="equipment-form-maintenance">
                        {maintenanceQuantity}
                      </strong>
                    </div>
                  </div>

                  {requiresMaintenance && (
                    <div className="equipment-form-info equipment-form-warning">
                      <Info size={18} />

                      <span>
                        Units in poor or damaged condition will
                        require maintenance before they can be rented.
                      </span>
                    </div>
                  )}
                </>
              )}

            </section>
          )}

          {/* Information */}

          {!isEditing && (
            <div className="equipment-form-info">
              <Info size={18} />

              <p>
                Equipment IDs and individual asset tags
                are assigned automatically.
              </p>
            </div>
          )}

          {/* Submission errors */}

          {error && (
            <div
              className="equipment-form-error"
              role="alert"
            >
              {error}
            </div>
          )}

        </div>

        {/* Fixed footer */}

        <div className="equipment-form-footer">
          <button
            type="button"
            className="equipment-form-cancel"
            onClick={handleClose}
            disabled={busy}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="equipment-form-submit"
            disabled={busy || showCategoryForm}
          >
            {submitting
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : "Add equipment"}
          </button>
        </div>

      </form>
    </dialog>
  );
}

export default EquipmentForm;
