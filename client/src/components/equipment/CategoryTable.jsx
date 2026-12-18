import {
  Folder,
  Pencil,
  Trash2
} from "lucide-react";

import SortableTableHeader from "../SortableTableHeader";

function CategoryTable({
  categories,
  sortBy,
  sortDescending,
  onSort,
  onEdit,
  onDelete
}) {
  return (
    <div className="equipment-table-wrapper">
      <table className="equipment-table category-table">
        <thead>
          <tr>
            <SortableTableHeader
              label="Category"
              field="name"
              sortBy={sortBy}
              sortDescending={sortDescending}
              onSort={onSort}
            />

            <th>Description</th>

            <SortableTableHeader
              label="Equipment types"
              field="equipmentCount"
              sortBy={sortBy}
              sortDescending={sortDescending}
              onSort={onSort}
            />

            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {categories.map((category) => {
            const hasEquipment =
              category.equipmentCount > 0;

            return (
              <tr key={category.id}>
                <td>
                  <div className="equipment-table-name">
                    <div className="equipment-product-icon">
                      <Folder size={20} />
                    </div>

                    <strong className="category-name">
                      {category.name}
                    </strong>
                  </div>
                </td>

                <td>
                  <span className="category-description">
                    {category.description || "—"}
                  </span>
                </td>

                <td>
                  <span className="category-equipment-count">
                    {category.equipmentCount}
                  </span>
                </td>

                <td>
                  <div className="category-row-actions">
                    <button
                      type="button"
                      className="category-action-button"
                      onClick={() => onEdit(category)}
                      title="Edit category"
                      aria-label={`Edit ${category.name}`}
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      type="button"
                      className="category-action-button danger"
                      onClick={() => onDelete(category)}
                      disabled={hasEquipment}
                      title={
                        hasEquipment
                          ? "Remove associated equipment before deleting"
                          : "Delete category"
                      }
                      aria-label={`Delete ${category.name}`}
                    >
                      <Trash2 size={17} />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default CategoryTable;