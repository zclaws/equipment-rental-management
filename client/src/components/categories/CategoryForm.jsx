import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

import {
  createCategory,
  updateCategory
} from "../../services/equipmentApi";

function CategoryForm({
  category = null,
  onClose,
  onSuccess
}) {
  const isEditing = category !== null;
  const dialogRef = useRef(null);

  const [formData, setFormData] = useState({
    name: category?.name ?? "",
    description: category?.description ?? ""
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog.showModal();

    return () => {
      dialog.close();
    };
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  }

  function handleClose() {
    if (!submitting) {
      onClose();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) {
      return;
    }

    setError("");

    const name = formData.name.trim();
    const description = formData.description.trim();

    if (!name) {
      setError("Category name is required.");
      return;
    }

    if (name.length > 100) {
      setError(
        "Category name cannot exceed 100 characters."
      );
      return;
    }

    if (description.length > 500) {
      setError(
        "Description cannot exceed 500 characters."
      );
      return;
    }

    const request = {
      name,
      description: description || null
    };

    setSubmitting(true);

    try {
      if (isEditing) {
        await updateCategory(category.id, request);
      } else {
        await createCategory(request);
      }

      onSuccess();
    } catch (error) {
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog"
      aria-labelledby="category-form-title"
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <form
        className="dialog-layout"
        onSubmit={handleSubmit}
      >
        {/* Header */}
        <div className="dialog-header">
          <div>
            <span className="dialog-eyebrow">
              INVENTORY
            </span>

            <h2 id="category-form-title">
              {isEditing
                ? "Edit category"
                : "Add category"}
            </h2>

            <p>
              {isEditing
                ? "Update category information."
                : "Create a category to organize equipment."}
            </p>
          </div>

          <button
            type="button"
            className="dialog-close"
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close category form"
          >
            <X size={22} />
          </button>
        </div>

        {/* Form body */}
        <div className="dialog-body">
          <div className="form-field">
            <label htmlFor="category-name">
              Category name *
            </label>

            <input
              id="category-name"
              name="name"
              type="text"
              placeholder="e.g. Camping"
              value={formData.name}
              onChange={handleChange}
              maxLength={100}
              disabled={submitting}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="category-description">
              Description (optional)
            </label>

            <textarea
              id="category-description"
              name="description"
              placeholder="Describe this category..."
              value={formData.description}
              onChange={handleChange}
              maxLength={500}
              rows={4}
              disabled={submitting}
            />

            <span className="form-character-count">
              {formData.description.length} / 500
            </span>
          </div>

          {error && (
            <div
              className="form-error"
              role="alert"
            >
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="dialog-footer">
          <button
            type="button"
            className="secondary-button"
            onClick={handleClose}
            disabled={submitting}
          >
            Cancel
          </button>

          <button
            type="submit"
            className="primary-button"
            disabled={submitting}
          >
            {submitting
              ? "Saving..."
              : isEditing
                ? "Save changes"
                : "Add category"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

export default CategoryForm;