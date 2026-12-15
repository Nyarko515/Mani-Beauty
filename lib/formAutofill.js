// Some phones and password managers fill in boxes (email, phone, name)
// without telling the page. The box then shows the text, but the form still
// thinks it is empty and says "Email address is required".
// Call this before validating to copy what each box really shows into the form.
export function syncAutofilledFields(form, setValue) {
  if (!form?.elements) return
  for (const field of Array.from(form.elements)) {
    const skip = !field.name || field.type === 'file' || field.type === 'submit' || field.type === 'button'
    if (skip || typeof field.value !== 'string') continue
    setValue(field.name, field.value)
  }
}
