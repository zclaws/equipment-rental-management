function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
  iconSize = 36,
}) {
  return (
    <div className={`empty-state${compact ? " compact" : ""}`}>
      {Icon && (
        <Icon
          size={iconSize}
          aria-hidden="true"
        />
      )}

      <h3>{title}</h3>

      {description && (
        <p>{description}</p>
      )}

      {action}
    </div>
  );
}

export default EmptyState;