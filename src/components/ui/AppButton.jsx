export default function AppButton({
  id,
  children,
  type = 'button',
  variant = 'primary',
  disabled = false,
  onClick,
  'aria-pressed': ariaPressed,
  'aria-expanded': ariaExpanded,
  'aria-controls': ariaControls,
}) {
  return (
    <button
      id={id}
      type={type}
      className={`app-button app-button-${variant}`}
      disabled={disabled}
      onClick={onClick}
      aria-pressed={ariaPressed}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
    >
      {children}
    </button>
  )
}
