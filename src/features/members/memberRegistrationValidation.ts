export type FieldErrors = Record<string, string>
type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

function validateControl(control: Control, password: string): string | undefined {
  const value = control.value.trim()
  if (control.required && !value) {
    return control instanceof HTMLSelectElement ? 'Select an option.' : 'This field is required.'
  }

  switch (control.name) {
    case 'dateOfBirth':
      if (!value || control.validity.badInput) return 'Enter a valid date of birth.'
      if (value > new Date().toISOString().slice(0, 10)) return 'Birth dates cannot be in the future.'
      break
    case 'mobileNumber':
    case 'alternateMobile':
      if (value && (value.length > 20 || !/^\+?[0-9][0-9 ()-]*$/.test(value) || value.replace(/\D/g, '').length < 7)) {
        return 'Enter a valid mobile number with at least 7 digits.'
      }
      break
    case 'email':
      if (value && (control.validity.typeMismatch || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))) {
        return 'Enter a valid email address.'
      }
      break
    case 'aadhaarNumber':
      if (control.validity.patternMismatch) return 'Enter exactly 12 digits.'
      break
    case 'memberPassword':
      if (control.value && (value.length < 4 || value.length > 8)) return 'Use 4 to 8 characters.'
      break
    case 'confirmMemberPassword':
      if (control.value !== password) return 'The passwords do not match.'
      break
  }

  if (control instanceof HTMLInputElement && control.type === 'file') {
    const file = control.files?.[0]
    if (file && !file.size) return 'This file is empty. Choose another file.'
    if (file && !control.accept.split(',').includes(file.type)) {
      return control.name === 'photograph' ? 'Choose a JPG, PNG or WebP image.' : 'Choose a JPG, PNG or PDF file.'
    }
  }
  return control.validationMessage || undefined
}

export function validateRegistration(form: HTMLFormElement): FieldErrors {
  const errors: FieldErrors = {}
  const password = form.elements.namedItem('memberPassword')
  for (const field of form.elements) {
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) continue
    if (!field.name || !field.willValidate) continue
    const message = validateControl(field, password instanceof HTMLInputElement ? password.value : '')
    if (message) errors[field.name] = message
  }
  return errors
}

export function focusField(form: HTMLFormElement, name: string) {
  requestAnimationFrame(() => {
    const field = form.elements.namedItem(name)
    if (!(field instanceof HTMLElement) || !field.isConnected) return
    field.focus({ preventScroll: true })
    const wrapper = field.closest('.member-form-field, .member-document-upload') ?? field
    wrapper.scrollIntoView({ block: 'center', inline: 'nearest' })
  })
}

const serverFields: Record<string, string> = {
  first_name: 'firstName', last_name: 'lastName', father_or_husband_name: 'guardianName',
  date_of_birth: 'dateOfBirth', gender: 'gender', marital_status: 'maritalStatus',
  mobile_number: 'mobileNumber', alternate_mobile_number: 'alternateMobile', email: 'email',
  initial_password: 'memberPassword', new_password: 'memberPassword', branch_id: 'registrationBranch',
  registered_by_employee_id: 'registeredByEmployeeId', present_address: 'presentAddress',
  identity_proof_number: 'aadhaarNumber', pan: 'panNumber', photograph_reference: 'photograph',
  id_proof_reference: 'idProof',
}

export function registrationErrorField(message: string): string | undefined {
  const name = message.match(/\bbody\/([a-z_]+)/i)?.[1]
  if (name && Object.hasOwn(serverFields, name)) return serverFields[name]
  if (/birth date|date of birth/i.test(message)) return 'dateOfBirth'
  if (/registration agent/i.test(message)) return 'registeredByEmployeeId'
  if (/active branch not found/i.test(message)) return 'registrationBranch'
  if (/alternate mobile/i.test(message)) return 'alternateMobile'
  if (/mobile number/i.test(message)) return 'mobileNumber'
  if (/\bemail\b/i.test(message)) return 'email'
}
