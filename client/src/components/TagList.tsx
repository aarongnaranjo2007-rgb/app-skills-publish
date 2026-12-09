interface TagListProps {
  tags: string[]
  onSelect?: (tag: string) => void
}

export function TagList({ tags, onSelect }: TagListProps) {
  if (tags.length === 0) return null
  return (
    <ul className="c-tags" aria-label="Etiquetas">
      {tags.map((tag) => (
        <li key={tag}>
          {onSelect ? (
            <button type="button" className="c-tags__tag c-tags__tag--button" onClick={() => onSelect(tag)}>
              #{tag}
            </button>
          ) : (
            <span className="c-tags__tag">#{tag}</span>
          )}
        </li>
      ))}
    </ul>
  )
}
