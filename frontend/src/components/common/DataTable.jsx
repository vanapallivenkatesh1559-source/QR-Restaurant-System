export default function DataTable({
  columns,
  data,
  onView,
  onDelete,
}) {
  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.key}>{column.label}</th>
            ))}

            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length + 1}>
                No records found
              </td>
            </tr>
          ) : (
            data.map((item) => (
              <tr key={item._id || item.id}>
                {columns.map((column) => (
                  <td key={column.key}>
                    {column.render
                      ? column.render(item)
                      : item[column.key] ?? "-"}
                  </td>
                ))}

                <td>
                  <div className="table-actions">
                    <button
                      className="view-btn"
                      onClick={() => onView?.(item)}
                    >
                      View
                    </button>

                    <button
                      className="delete-btn"
                      onClick={() => onDelete?.(item)}
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}