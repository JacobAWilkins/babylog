/**
 * Prevent scrolling from changing number input values
 * @param {WheelEvent} e - The wheel event
 */
export const handleNumberInputWheel = (e) => {
  e.preventDefault()
  e.stopPropagation()
  return false
}
